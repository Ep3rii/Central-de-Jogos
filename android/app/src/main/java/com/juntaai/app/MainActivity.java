package com.juntaai.app;

import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.webkit.WebView;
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
        registerPlugin(ThemeBridge.class);
        super.onCreate(savedInstanceState);
        // Transparent bars; icons follow the system mode until the page reports its theme (ThemeBridge).
        EdgeToEdge.enable(this, SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT), SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT));
        requestLocalNetworkIfNeeded();
    }

    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean started = false;

    @Override
    public void onStart() {
        super.onStart();
        started = true;
        // Room created while the app was already in the background (Android refuses to start a
        // foreground service then): start it now that the app is visible again.
        if (LocalServerPlugin.isHosting() && !HostService.isForeground()) HostService.refresh(getApplicationContext());
    }

    /**
     * The room runs in this WebView's JavaScript. When the Activity stops (HOME, screen off) Android
     * marks the window GONE and Chromium treats the page as hidden: timers are throttled and, after
     * about a minute, frozen — the Bingo auto-draw and the SSE heartbeats stop. Capacitor itself
     * does not pause the WebView (no webView.onPause()/pauseTimers()). While hosting, tell the WebView
     * its window is still visible (only the WebView; the real window stays hidden and nothing is
     * drawn), so the room keeps running in the background next to the foreground service.
     */
    @Override
    public void onStop() {
        super.onStop();
        started = false;
        if (LocalServerPlugin.isHosting()) {
            // The GONE dispatch happens in the view traversal right after onStop: override it after.
            handler.postDelayed(this::keepWebViewRunning, 300);
            handler.postDelayed(this::keepWebViewRunning, 1500);
        }
    }

    private void keepWebViewRunning() {
        if (started || !LocalServerPlugin.isHosting() || getBridge() == null) return;
        WebView wv = getBridge().getWebView();
        if (wv == null) return;
        wv.dispatchWindowVisibilityChanged(View.VISIBLE);
        wv.onResume();
        wv.resumeTimers();
    }

    /** Room opened with the Activity already stopped (app sent to the background mid-creation). */
    void onHostingStarted() {
        handler.post(() -> {
            if (started) return;
            handler.postDelayed(this::keepWebViewRunning, 300);
        });
    }

    /** Room closed while in the background: let the WebView see its real (hidden) window again. */
    void onHostingStopped() {
        handler.post(() -> {
            if (started || getBridge() == null) return;
            WebView wv = getBridge().getWebView();
            if (wv != null) wv.dispatchWindowVisibilityChanged(View.GONE);
        });
    }

    private void requestLocalNetworkIfNeeded() {
        if (Build.VERSION.SDK_INT < API_LOCAL_NETWORK) return;
        if (ContextCompat.checkSelfPermission(this, LOCAL_NETWORK_PERMISSION) == PackageManager.PERMISSION_GRANTED) return;
        ActivityCompat.requestPermissions(this, new String[] { LOCAL_NETWORK_PERMISSION }, REQUEST_LOCAL_NETWORK);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
        if (LocalServerPlugin.isNotificationsRequest(requestCode)) {
            // The room's foreground service started before the answer: show its notification now.
            if (granted) HostService.refresh(getApplicationContext());
            return;
        }
        if (requestCode != REQUEST_LOCAL_NETWORK) return;
        // Lets the open page (central) retry the room search right away.
        if (granted && getBridge() != null) getBridge().triggerWindowJSEvent("localnetworkgranted");
    }
}
