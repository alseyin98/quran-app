package com.ali.quran;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

/* Capacitor's own MainActivity, plus the BarColor plugin. */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BarColor.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
