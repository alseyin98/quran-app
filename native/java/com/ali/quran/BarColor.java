package com.ali.quran;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;
import android.view.View;
import androidx.annotation.NonNull;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* With a browser part older than 140, the page does not reach behind the phone's top and bottom bars: Capacitor keeps
   that space free with padding and paints it white or black after the phone's own theme. This paints it in the colours
   of the app's own bars, or of the page while those are hidden. It draws over the free space and leaves the window's
   background alone: a new background makes Android drop the padding, and the page slides under the clock. */
@CapacitorPlugin(name = "BarColor")
public class BarColor extends Plugin {

    private Integer top, bottom;
    private Drawable strips;

    @PluginMethod
    public void set(PluginCall call) {
        final int over, under;
        try {
            over = Color.parseColor(call.getString("top", ""));
            under = Color.parseColor(call.getString("bottom", ""));
        } catch (IllegalArgumentException e) {
            call.reject("not a colour");
            return;
        }
        getBridge().executeOnMainThread(() -> {
            top = over;
            bottom = under;
            paint();
            call.resolve();
        });
    }

    private void paint() {
        if (strips == null) {
            View view = getActivity().getWindow().getDecorView();
            strips = new Strips(view);
            strips.setBounds(0, 0, 20000, 20000);
            view.getOverlay().add(strips);
            // the free space changes when the phone turns or the keyboard opens
            getBridge().getWebView().addOnLayoutChangeListener((v, a, b, c, d, e, f, g, h) -> strips.invalidateSelf());
        }
        strips.invalidateSelf();
    }

    private class Strips extends Drawable {

        private final View view;
        private final Paint paint = new Paint();

        Strips(View view) {
            this.view = view;
        }

        @Override
        public void draw(@NonNull Canvas canvas) {
            int w = view.getWidth(), h = view.getHeight(), edge = view.getPaddingTop();
            paint.setColor(bottom);
            canvas.drawRect(0, edge, view.getPaddingLeft(), h, paint);
            canvas.drawRect(w - view.getPaddingRight(), edge, w, h, paint);
            canvas.drawRect(0, h - view.getPaddingBottom(), w, h, paint);
            paint.setColor(top);
            canvas.drawRect(0, 0, w, edge, paint);
        }

        @Override
        public void setAlpha(int alpha) {}

        @Override
        public void setColorFilter(ColorFilter filter) {}

        @Override
        public int getOpacity() {
            return PixelFormat.TRANSLUCENT;
        }
    }
}
