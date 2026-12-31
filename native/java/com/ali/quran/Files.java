package com.ali.quran;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/* Saves the backup where Ali chooses, through the phone's own "save as" screen. Needs no permission. */
@CapacitorPlugin(name = "Files")
public class Files extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, call.getString("name", "quran-backup.json"));
        try {
            startActivityForResult(call, intent, "chosen");
        } catch (Exception e) {
            call.reject("no save screen on this phone");
        }
    }

    @ActivityCallback
    private void chosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject answer = new JSObject();
        Uri uri = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (uri != null) {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                out.write(call.getString("text", "").getBytes(StandardCharsets.UTF_8));
            } catch (Exception e) {
                call.reject("not saved");
                return;
            }
        }
        answer.put("saved", uri != null);
        call.resolve(answer);
    }
}
