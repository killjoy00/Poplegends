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
import java.util.List;
import java.util.function.BiConsumer;

/** The one-time purchase that unlocks the full game. Google Play decides who owns it. */
class FullGame {

    private final Activity activity;
    private final Runnable changed;
    private final BillingClient billing;
    private PluginCall buying;

    FullGame(Activity activity, Runnable changed) {
        this.activity = activity;
        this.changed = changed;
        billing = BillingClient.newBuilder(activity.getApplicationContext())
            .setListener((result, purchases) -> activity.runOnUiThread(() -> finished(result, purchases)))
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    void close() {
        billing.endConnection();
    }

    /** Runs work once Google Play is connected, or rejects the call. */
    private void connected(PluginCall call, Runnable work) {
        activity.runOnUiThread(() -> {
            if (billing.isReady()) {
                work.run();
                return;
            }
            boolean[] answered = { false };
            billing.startConnection(
                new BillingClientStateListener() {
                    @Override
                    public void onBillingSetupFinished(BillingResult result) {
                        activity.runOnUiThread(() -> {
                            if (answered[0]) return;
                            answered[0] = true;
                            if (result.getResponseCode() == BillingResponseCode.OK) work.run();
                            else call.reject(result.getDebugMessage(), "unavailable");
                        });
                    }

                    @Override
                    public void onBillingServiceDisconnected() {
                        activity.runOnUiThread(() -> {
                            if (answered[0]) return;
                            answered[0] = true;
                            call.reject("Google Play disconnected", "unavailable");
                        });
                    }
                }
            );
        });
    }

    private void find(PluginCall call, BiConsumer<ProductDetails, OneTimePurchaseOfferDetails> found) {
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
        connected(call, () ->
            billing.queryProductDetailsAsync(query, (result, response) -> {
                for (ProductDetails details : response.getProductDetailsList()) {
                    List<OneTimePurchaseOfferDetails> offers = details.getOneTimePurchaseOfferDetailsList();
                    OneTimePurchaseOfferDetails offer = offers == null || offers.isEmpty()
                        ? details.getOneTimePurchaseOfferDetails()
                        : offers.get(0);
                    if (details.getProductId().equals(id) && offer != null) {
                        activity.runOnUiThread(() -> found.accept(details, offer));
                        return;
                    }
                }
                call.reject("Not for sale: " + result.getDebugMessage(), "unavailable");
            })
        );
    }

    void product(PluginCall call) {
        find(call, (details, offer) -> call.resolve(new JSObject().put("price", offer.getFormattedPrice())));
    }

    void owned(PluginCall call) {
        String id = call.getString("id", "");
        QueryPurchasesParams query = QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build();
        connected(call, () ->
            billing.queryPurchasesAsync(query, (result, purchases) -> {
                if (result.getResponseCode() != BillingResponseCode.OK) {
                    call.reject(result.getDebugMessage(), "unavailable");
                    return;
                }
                call.resolve(new JSObject().put("owned", "owned".equals(state(id, purchases))));
            })
        );
    }

    void purchase(PluginCall call) {
        if (buying != null) {
            call.reject("Already buying", "busy");
            return;
        }
        find(call, (details, offer) -> {
            ProductDetailsParams.Builder item = ProductDetailsParams.newBuilder().setProductDetails(details);
            if (offer.getOfferToken() != null) item.setOfferToken(offer.getOfferToken());
            buying = call;
            BillingResult result = billing.launchBillingFlow(
                activity,
                BillingFlowParams.newBuilder().setProductDetailsParamsList(List.of(item.build())).build()
            );
            if (result.getResponseCode() != BillingResponseCode.OK) finished(result, null);
        });
    }

    private void finished(BillingResult result, List<Purchase> purchases) {
        PluginCall call = buying;
        buying = null;
        int code = result.getResponseCode();
        if (call == null) {
            // A pending payment went through, or it was bought somewhere else.
            if (code == BillingResponseCode.OK && purchases != null) {
                state("", purchases);
                changed.run();
            }
            return;
        }
        if (code == BillingResponseCode.OK && purchases != null) {
            call.resolve(new JSObject().put("state", state(call.getString("id", ""), purchases)));
        } else if (code == BillingResponseCode.ITEM_ALREADY_OWNED) {
            call.resolve(new JSObject().put("state", "owned"));
        } else if (code == BillingResponseCode.USER_CANCELED) {
            call.resolve(new JSObject().put("state", "canceled"));
        } else call.reject(result.getDebugMessage(), "failed");
    }

    /** Google refunds a purchase that isn't acknowledged within three days. */
    private String state(String id, List<Purchase> purchases) {
        String out = "canceled";
        for (Purchase purchase : purchases) {
            boolean paid = purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED;
            if (paid && !purchase.isAcknowledged()) billing.acknowledgePurchase(
                AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.getPurchaseToken()).build(),
                (ignored) -> {}
            );
            if (!purchase.getProducts().contains(id)) continue;
            if (paid) return "owned";
            if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) out = "pending";
        }
        return out;
    }
}
