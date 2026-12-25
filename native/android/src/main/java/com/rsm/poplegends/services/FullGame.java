package com.rsm.poplegends.services;

import android.app.Activity;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingFlowParams.ProductDetailsParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.ProductDetails.OneTimePurchaseOfferDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.function.BiConsumer;
import java.util.function.BiFunction;
import java.util.function.Consumer;

/** The one-time purchase that unlocks the full game. Google Play decides who owns it. */
class FullGame {

    private record Pending(PluginCall call, Runnable work, BiConsumer<String, String> failed) {}

    private final Runnable changed;
    private final BillingClient billing;
    private final Executor ui;
    private final BiFunction<ProductDetails, OneTimePurchaseOfferDetails, BillingResult> launcher;
    private final List<Pending> waiting = new ArrayList<>();
    private boolean connecting;
    private PluginCall buying;

    FullGame(Activity activity, Runnable changed) {
        this.changed = changed;
        this.ui = activity::runOnUiThread;
        this.billing = BillingClient.newBuilder(activity.getApplicationContext())
            .setListener((result, purchases) -> ui.execute(() -> finished(result, purchases)))
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
        this.launcher = (details, offer) -> {
            ProductDetailsParams.Builder item = ProductDetailsParams.newBuilder().setProductDetails(details);
            if (offer.getOfferToken() != null) item.setOfferToken(offer.getOfferToken());
            return billing.launchBillingFlow(
                activity,
                BillingFlowParams.newBuilder().setProductDetailsParamsList(List.of(item.build())).build()
            );
        };
    }

    FullGame(
        Runnable changed,
        BillingClient billing,
        Executor ui,
        BiFunction<ProductDetails, OneTimePurchaseOfferDetails, BillingResult> launcher
    ) {
        this.changed = changed;
        this.billing = billing;
        this.ui = ui;
        this.launcher = launcher;
    }

    void close() {
        ui.execute(() -> {
            connecting = false;
            waiting.clear();
            buying = null;
            billing.endConnection();
        });
    }

    /** Runs work once Google Play is connected, queuing overlapping callers while connecting. */
    private void connected(PluginCall call, Runnable work, BiConsumer<String, String> failed) {
        ui.execute(() -> {
            if (billing.isReady()) {
                work.run();
                return;
            }
            waiting.add(new Pending(call, work, failed));
            if (connecting) return;
            connecting = true;
            billing.startConnection(
                new BillingClientStateListener() {
                    @Override
                    public void onBillingSetupFinished(BillingResult result) {
                        ui.execute(() -> {
                            if (!connecting) return;
                            connecting = false;
                            List<Pending> queued = new ArrayList<>(waiting);
                            waiting.clear();
                            if (result.getResponseCode() == BillingResponseCode.OK) {
                                for (Pending item : queued) item.work.run();
                            } else {
                                for (Pending item : queued) item.failed.accept(result.getDebugMessage(), "unavailable");
                            }
                        });
                    }

                    @Override
                    public void onBillingServiceDisconnected() {
                        ui.execute(() -> {
                            if (!connecting) return;
                            connecting = false;
                            List<Pending> queued = new ArrayList<>(waiting);
                            waiting.clear();
                            for (Pending item : queued) item.failed.accept("Google Play disconnected", "unavailable");
                        });
                    }
                }
            );
        });
    }

    private void find(
        PluginCall call,
        BiConsumer<ProductDetails, OneTimePurchaseOfferDetails> found,
        BiConsumer<String, String> failed
    ) {
        String id = call.getString("id", "");
        QueryProductDetailsParams query = QueryProductDetailsParams.newBuilder()
            .setProductList(
                List.of(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(id)
                        .setProductType(ProductType.INAPP)
                        .build()
                )
            )
            .build();
        connected(
            call,
            () ->
                billing.queryProductDetailsAsync(query, (result, response) -> {
                    List<ProductDetails> items = response != null ? response.getProductDetailsList() : List.of();
                    for (ProductDetails details : items) {
                        List<OneTimePurchaseOfferDetails> offers = details.getOneTimePurchaseOfferDetailsList();
                        OneTimePurchaseOfferDetails offer = offers == null || offers.isEmpty()
                            ? details.getOneTimePurchaseOfferDetails()
                            : offers.get(0);
                        if (details.getProductId().equals(id) && offer != null) {
                            ui.execute(() -> found.accept(details, offer));
                            return;
                        }
                    }
                    ui.execute(() -> failed.accept("Not for sale: " + result.getDebugMessage(), "unavailable"));
                }),
            failed
        );
    }

    void product(PluginCall call) {
        find(call, (details, offer) -> call.resolve(new JSObject().put("price", offer.getFormattedPrice())), call::reject);
    }

    void owned(PluginCall call) {
        String id = call.getString("id", "");
        QueryPurchasesParams query = QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build();
        connected(
            call,
            () ->
                billing.queryPurchasesAsync(query, (result, purchases) ->
                    ui.execute(() -> {
                        if (result.getResponseCode() != BillingResponseCode.OK) {
                            call.reject(result.getDebugMessage(), "unavailable");
                            return;
                        }
                        settle(id, purchases, (state) -> call.resolve(new JSObject().put("owned", "owned".equals(state))));
                    })
                ),
            call::reject
        );
    }

    void purchase(PluginCall call) {
        ui.execute(() -> {
            if (buying != null) {
                call.reject("Already buying", "busy");
                return;
            }
            buying = call;
            find(
                call,
                (details, offer) -> {
                    if (buying != call) return;
                    BillingResult result = launcher.apply(details, offer);
                    if (result.getResponseCode() != BillingResponseCode.OK) finished(result, null);
                },
                (message, code) -> {
                    if (buying == call) buying = null;
                    call.reject(message, code);
                }
            );
        });
    }

    void finished(BillingResult result, List<Purchase> purchases) {
        PluginCall call = buying;
        buying = null;
        int code = result.getResponseCode();
        if (call == null) {
            // A pending payment went through, or it was bought somewhere else.
            if (code == BillingResponseCode.OK && purchases != null) {
                settle("", purchases, (ignored) -> changed.run());
            }
            return;
        }
        if (code == BillingResponseCode.OK && purchases != null) {
            settle(call.getString("id", ""), purchases, (state) -> call.resolve(new JSObject().put("state", state)));
        } else if (code == BillingResponseCode.ITEM_ALREADY_OWNED) {
            call.resolve(new JSObject().put("state", "owned"));
        } else if (code == BillingResponseCode.USER_CANCELED) {
            call.resolve(new JSObject().put("state", "canceled"));
        } else call.reject(result.getDebugMessage(), "failed");
    }

    /** Google refunds a purchase that isn't acknowledged within three days. */
    private void settle(String id, List<Purchase> purchases, Consumer<String> done) {
        List<Purchase> toAck = new ArrayList<>();
        String state = "canceled";
        if (purchases != null) {
            for (Purchase purchase : purchases) {
                boolean paid = purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED;
                if (paid && !purchase.isAcknowledged()) toAck.add(purchase);
                if (!purchase.getProducts().contains(id)) continue;
                if (paid) state = "owned";
                else if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING && !"owned".equals(state)) {
                    state = "pending";
                }
            }
        }
        final String outcome = state;
        if (toAck.isEmpty()) {
            done.accept(outcome);
            return;
        }
        int[] remaining = { toAck.size() };
        for (Purchase purchase : toAck) {
            acknowledge(purchase, 1, () -> {
                if (--remaining[0] == 0) done.accept(outcome);
            });
        }
    }

    private void acknowledge(Purchase purchase, int retries, Runnable done) {
        billing.acknowledgePurchase(
            AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.getPurchaseToken()).build(),
            (result) ->
                ui.execute(() -> {
                    int code = result.getResponseCode();
                    if (code != BillingResponseCode.OK && retries > 0 && retryable(code)) {
                        acknowledge(purchase, retries - 1, done);
                        return;
                    }
                    done.run();
                })
        );
    }

    private static boolean retryable(int code) {
        return (
            code == BillingResponseCode.SERVICE_UNAVAILABLE ||
            code == BillingResponseCode.SERVICE_DISCONNECTED ||
            code == BillingResponseCode.NETWORK_ERROR ||
            code == BillingResponseCode.ERROR
        );
    }
}
