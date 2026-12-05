package com.centraldejogos.app;

import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /**
     * Android 17 (API 37) "local network protection": apps targeting it need this runtime permission
     * for any TCP/UDP traffic on the LAN (WebView fetch/navigation to other phones, NSD, the room
     * server). Without it, requests to 192.168.x.x / 10.x hang forever.
     */
    static final String LOCAL_NETWORK_PERMISSION = "android.permission.ACCESS_LOCAL_NETWORK";
    static final int API_LOCAL_NETWORK = 37;
    private static final int REQUEST_LOCAL_NETWORK = 4201;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Custom plugins must be registered before the bridge is created in super.onCreate.
        registerPlugin(LocalServerPlugin.class);
        super.onCreate(savedInstanceState);
        // Dark UI: light status/navigation bar icons over a transparent bar.
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        requestLocalNetworkIfNeeded();
    }

    private void requestLocalNetworkIfNeeded() {
        if (Build.VERSION.SDK_INT < API_LOCAL_NETWORK) return;
        if (ContextCompat.checkSelfPermission(this, LOCAL_NETWORK_PERMISSION) == PackageManager.PERMISSION_GRANTED) return;
        ActivityCompat.requestPermissions(this, new String[] { LOCAL_NETWORK_PERMISSION }, REQUEST_LOCAL_NETWORK);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQUEST_LOCAL_NETWORK) return;
        boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
        // Lets the open page (central) retry the room search right away.
        if (granted && getBridge() != null) getBridge().triggerWindowJSEvent("localnetworkgranted");
    }
}
