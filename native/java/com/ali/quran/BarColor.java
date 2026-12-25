package com.ali.quran;

import android.content.res.Configuration;
import android.graphics.Color;
import android.view.View;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* With a browser part older than 140, the page does not reach behind the phone's top and bottom bars, and Capacitor
   paints that space white or black after the phone's own theme. This paints it in the page colour chosen in the app. */
@CapacitorPlugin(name = "BarColor")
public class BarColor extends Plugin {

    private Integer color;

    @PluginMethod
    public void set(PluginCall call) {
        try {
            color = Color.parseColor(call.getString("color", ""));
        } catch (IllegalArgumentException e) {
            call.reject("not a colour");
            return;
        }
        getBridge().executeOnMainThread(() -> {
            paint();
            call.resolve();
        });
    }

    // Capacitor paints again when the phone turns or changes theme: paint after it
    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        View view = getActivity().getWindow().getDecorView();
        view.post(() -> view.post(this::paint));
    }

    private void paint() {
        if (color != null) getActivity().getWindow().getDecorView().setBackgroundColor(color);
    }
}
