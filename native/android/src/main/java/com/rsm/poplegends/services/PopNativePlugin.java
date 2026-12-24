package com.rsm.poplegends.services;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Saves progress with Google Play Games and sells the full game. */
@CapacitorPlugin(name = "PopNative")
public class PopNativePlugin extends Plugin {

    private CloudSaves cloud;
    private FullGame store;

    @Override
    public void load() {
        cloud = new CloudSaves(getActivity());
        store = new FullGame(getActivity(), () -> notifyListeners("purchaseChanged", new com.getcapacitor.JSObject(), true));
    }

    @Override
    protected void handleOnDestroy() {
        if (store != null) store.close();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void account(PluginCall call) {
        cloud.account(call);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        cloud.signIn(call);
    }

    @PluginMethod
    public void load(PluginCall call) {
        cloud.load(call);
    }

    @PluginMethod
    public void save(PluginCall call) {
        cloud.save(call);
    }

    @PluginMethod
    public void product(PluginCall call) {
        store.product(call);
    }

    @PluginMethod
    public void owned(PluginCall call) {
        store.owned(call);
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        store.purchase(call);
    }

    @PluginMethod
    public void restore(PluginCall call) {
        store.owned(call);
    }
}
