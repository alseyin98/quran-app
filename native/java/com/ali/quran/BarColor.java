package com.ali.quran;

import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;
import android.view.View;
import androidx.annotation.NonNull;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* With a browser part older than 140, the page does not reach behind the phone's top and bottom bars, and Capacitor
   paints that space white or black after the phone's own theme. This paints it in the colours of the app's own bars, or of the page while those are hidden. */
@CapacitorPlugin(name = "BarColor")
public class BarColor extends Plugin {

    private Integer top, bottom;

    @PluginMethod
    public void set(PluginCall call) {
        try {
            top = Color.parseColor(call.getString("top", ""));
            bottom = Color.parseColor(call.getString("bottom", ""));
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
        if (top == null || bottom == null) return;
        View view = getActivity().getWindow().getDecorView();
        final Paint paint = new Paint();
        final int over = top, under = bottom;
        view.setBackground(new Drawable() {
            @Override
            public void draw(@NonNull Canvas canvas) {
                WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(view);
                int edge = insets == null ? 0 : insets.getInsets(WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout()).top;
                canvas.drawColor(under);
                paint.setColor(over);
                canvas.drawRect(0, 0, getBounds().right, edge, paint);
            }

            @Override
            public void setAlpha(int alpha) {}

            @Override
            public void setColorFilter(ColorFilter filter) {}

            @Override
            public int getOpacity() {
                return PixelFormat.OPAQUE;
            }
        });
    }
}
