package com.ali.quran;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

/* Capacitor's own MainActivity, plus the BarColor and Files plugins. */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BarColor.class);
        registerPlugin(Files.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
