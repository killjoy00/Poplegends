package com.rsm.poplegends.services;

import static org.junit.Assert.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.AcknowledgePurchaseResponseListener;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.ProductDetails.OneTimePurchaseOfferDetails;
import com.android.billingclient.api.ProductDetailsResponseListener;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesResponseListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsResult;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.Before;
import org.junit.Test;
import org.mockito.ArgumentCaptor;

public class FullGameTest {

    private static final String SKU = "com.rsm.poplegends.fullgame";

    private BillingClient billing;
    private AtomicInteger changedCount;
    private BillingResult launchResult;
    private FullGame store;

    @Before
    public void setUp() {
        billing = mock(BillingClient.class);
        changedCount = new AtomicInteger();
        launchResult = result(BillingResponseCode.OK, "");
        store = new FullGame(changedCount::incrementAndGet, billing, Runnable::run, (d, o) -> launchResult);
    }

    private static BillingResult result(int code, String message) {
        return BillingResult.newBuilder().setResponseCode(code).setDebugMessage(message).build();
    }

    private static PluginCall callWithId(String id) {
        PluginCall call = mock(PluginCall.class);
        when(call.getString("id", "")).thenReturn(id);
        return call;
    }

    private static QueryProductDetailsResult productResponse(String id, String price) {
        OneTimePurchaseOfferDetails offer = mock(OneTimePurchaseOfferDetails.class);
        when(offer.getFormattedPrice()).thenReturn(price);
        ProductDetails details = mock(ProductDetails.class);
        when(details.getProductId()).thenReturn(id);
        when(details.getOneTimePurchaseOfferDetailsList()).thenReturn(List.of(offer));
        QueryProductDetailsResult response = mock(QueryProductDetailsResult.class);
        when(response.getProductDetailsList()).thenReturn(List.of(details));
        return response;
    }

    private static Purchase purchase(String id, int state, boolean acknowledged, String token) {
        Purchase p = mock(Purchase.class);
        when(p.getProducts()).thenReturn(List.of(id));
        when(p.getPurchaseState()).thenReturn(state);
        when(p.isAcknowledged()).thenReturn(acknowledged);
        when(p.getPurchaseToken()).thenReturn(token);
        return p;
    }

    @Test
    public void overlappingCallsShareSingleStartConnection() throws Exception {
        when(billing.isReady()).thenReturn(false);
        PluginCall ownedCall = callWithId(SKU);
        PluginCall productCall = callWithId(SKU);

        store.owned(ownedCall);
        store.product(productCall);

        ArgumentCaptor<BillingClientStateListener> listener = ArgumentCaptor.forClass(BillingClientStateListener.class);
        verify(billing, times(1)).startConnection(listener.capture());

        doAnswer((inv) -> {
            PurchasesResponseListener cb = inv.getArgument(1);
            cb.onQueryPurchasesResponse(result(BillingResponseCode.OK, ""), List.of());
            return null;
        }).when(billing).queryPurchasesAsync(any(QueryPurchasesParams.class), any(PurchasesResponseListener.class));
        doAnswer((inv) -> {
            ProductDetailsResponseListener cb = inv.getArgument(1);
            cb.onProductDetailsResponse(result(BillingResponseCode.OK, ""), productResponse(SKU, "$4.99"));
            return null;
        }).when(billing).queryProductDetailsAsync(any(QueryProductDetailsParams.class), any(ProductDetailsResponseListener.class));

        listener.getValue().onBillingSetupFinished(result(BillingResponseCode.OK, ""));

        ArgumentCaptor<JSObject> ownedRes = ArgumentCaptor.forClass(JSObject.class);
        verify(ownedCall).resolve(ownedRes.capture());
        assertFalse(ownedRes.getValue().getBoolean("owned"));

        ArgumentCaptor<JSObject> productRes = ArgumentCaptor.forClass(JSObject.class);
        verify(productCall).resolve(productRes.capture());
        assertEquals("$4.99", productRes.getValue().getString("price"));
    }

    @Test
    public void doubleTapPurchaseRejectsSecondAndFailureClearsLock() throws Exception {
        when(billing.isReady()).thenReturn(true);
        PluginCall first = callWithId(SKU);
        PluginCall second = callWithId(SKU);

        ArgumentCaptor<ProductDetailsResponseListener> detailsCb = ArgumentCaptor.forClass(ProductDetailsResponseListener.class);
        store.purchase(first);
        verify(billing).queryProductDetailsAsync(any(QueryProductDetailsParams.class), detailsCb.capture());

        // Second purchase while first is still querying product details must be rejected as busy.
        store.purchase(second);
        verify(second).reject("Already buying", "busy");

        // First fails to find the product -> lock must be cleared so a retry works.
        QueryProductDetailsResult empty = mock(QueryProductDetailsResult.class);
        when(empty.getProductDetailsList()).thenReturn(List.of());
        detailsCb.getValue().onProductDetailsResponse(result(BillingResponseCode.OK, "missing"), empty);
        verify(first).reject("Not for sale: missing", "unavailable");

        PluginCall retry = callWithId(SKU);
        store.purchase(retry);
        verify(billing, times(2)).queryProductDetailsAsync(any(QueryProductDetailsParams.class), any());
    }

    @Test
    public void purchaseAcknowledgesWithRetryBeforeResolvingOwned() throws Exception {
        when(billing.isReady()).thenReturn(true);
        doAnswer((inv) -> {
            ProductDetailsResponseListener cb = inv.getArgument(1);
            cb.onProductDetailsResponse(result(BillingResponseCode.OK, ""), productResponse(SKU, "$4.99"));
            return null;
        }).when(billing).queryProductDetailsAsync(any(QueryProductDetailsParams.class), any(ProductDetailsResponseListener.class));

        AtomicInteger ackAttempts = new AtomicInteger();
        doAnswer((inv) -> {
            AcknowledgePurchaseResponseListener cb = inv.getArgument(1);
            int code = ackAttempts.incrementAndGet() == 1 ? BillingResponseCode.NETWORK_ERROR : BillingResponseCode.OK;
            cb.onAcknowledgePurchaseResponse(result(code, ""));
            return null;
        }).when(billing).acknowledgePurchase(any(AcknowledgePurchaseParams.class), any(AcknowledgePurchaseResponseListener.class));

        PluginCall call = callWithId(SKU);
        store.purchase(call);
        store.finished(
            result(BillingResponseCode.OK, ""),
            List.of(purchase(SKU, Purchase.PurchaseState.PURCHASED, false, "tok-1"))
        );

        assertEquals(2, ackAttempts.get());
        ArgumentCaptor<JSObject> res = ArgumentCaptor.forClass(JSObject.class);
        verify(call).resolve(res.capture());
        assertEquals("owned", res.getValue().getString("state"));
    }

    @Test
    public void handlesPendingAlreadyOwnedCanceledAndBackgroundUpdate() throws Exception {
        when(billing.isReady()).thenReturn(true);
        doAnswer((inv) -> {
            ProductDetailsResponseListener cb = inv.getArgument(1);
            cb.onProductDetailsResponse(result(BillingResponseCode.OK, ""), productResponse(SKU, "$4.99"));
            return null;
        }).when(billing).queryProductDetailsAsync(any(QueryProductDetailsParams.class), any(ProductDetailsResponseListener.class));
        doAnswer((inv) -> {
            AcknowledgePurchaseResponseListener cb = inv.getArgument(1);
            cb.onAcknowledgePurchaseResponse(result(BillingResponseCode.OK, ""));
            return null;
        }).when(billing).acknowledgePurchase(any(AcknowledgePurchaseParams.class), any(AcknowledgePurchaseResponseListener.class));

        // Pending purchase
        PluginCall pendingCall = callWithId(SKU);
        store.purchase(pendingCall);
        store.finished(
            result(BillingResponseCode.OK, ""),
            List.of(purchase(SKU, Purchase.PurchaseState.PENDING, false, "tok-pending"))
        );
        ArgumentCaptor<JSObject> pendingRes = ArgumentCaptor.forClass(JSObject.class);
        verify(pendingCall).resolve(pendingRes.capture());
        assertEquals("pending", pendingRes.getValue().getString("state"));

        // Already owned
        PluginCall ownedCall = callWithId(SKU);
        store.purchase(ownedCall);
        store.finished(result(BillingResponseCode.ITEM_ALREADY_OWNED, ""), null);
        ArgumentCaptor<JSObject> ownedRes = ArgumentCaptor.forClass(JSObject.class);
        verify(ownedCall).resolve(ownedRes.capture());
        assertEquals("owned", ownedRes.getValue().getString("state"));

        // User canceled
        PluginCall canceledCall = callWithId(SKU);
        store.purchase(canceledCall);
        store.finished(result(BillingResponseCode.USER_CANCELED, ""), null);
        ArgumentCaptor<JSObject> canceledRes = ArgumentCaptor.forClass(JSObject.class);
        verify(canceledCall).resolve(canceledRes.capture());
        assertEquals("canceled", canceledRes.getValue().getString("state"));

        // Background approval triggers acknowledgement and notifies listener
        store.finished(
            result(BillingResponseCode.OK, ""),
            List.of(purchase(SKU, Purchase.PurchaseState.PURCHASED, false, "tok-bg"))
        );
        verify(billing, times(1)).acknowledgePurchase(any(), any());
        assertEquals(1, changedCount.get());
    }
}
