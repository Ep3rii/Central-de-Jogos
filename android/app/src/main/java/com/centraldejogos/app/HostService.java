package com.centraldejogos.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Logger;

/**
 * Foreground service that keeps the process (and the WebView that runs the room) alive while the
 * host app is in the background. It does no networking itself: the server lives in
 * {@link LocalServerPlugin} and the room logic in the WebView's JavaScript. The persistent
 * notification "Sala aberta: <nome>" reopens the app on tap and has a "Fechar sala" action that asks
 * the JS side to close the room cleanly (plugin event "closeRequested").
 */
public class HostService extends Service {

    private static final String TAG = "HostService";
    static final String CHANNEL_ID = "sala";
    static final int NOTIFICATION_ID = 4210;
    static final String ACTION_START = "com.centraldejogos.app.HOST_START";
    static final String ACTION_CLOSE = "com.centraldejogos.app.HOST_CLOSE";
    static final String EXTRA_NAME = "serviceName";

    /** Called on the main thread when the user taps "Fechar sala" (or removes the task). */
    interface CloseListener {
        void onCloseRequested();
    }

    private static volatile CloseListener closeListener;
    private static volatile String lastName = null;
    /** True while the service is actually in the foreground (startForeground succeeded). */
    private static volatile boolean foreground = false;
    /**
     * startForegroundService() was called but onStartCommand() has not run yet. Stopping the service in
     * this window (before startForeground) crashes the app on Android 9+ with
     * ForegroundServiceDidNotStartInTimeException, so stop() is deferred until onStartCommand.
     */
    private static volatile boolean startPending = false;
    private static volatile boolean stopRequested = false;

    static boolean isForeground() {
        return foreground;
    }

    static void setCloseListener(CloseListener l) {
        closeListener = l;
    }

    static void clearCloseListener(CloseListener l) {
        if (closeListener == l) closeListener = null;
    }

    /** Starts (or updates the name of) the service. Returns false if Android refused it. */
    static boolean start(Context context, String serviceName) {
        // Kept even if Android refuses now (room created with the app already in the background):
        // MainActivity.onStart retries with this name when the app comes back to the front.
        lastName = serviceName;
        Intent i = new Intent(context, HostService.class).setAction(ACTION_START).putExtra(EXTRA_NAME, serviceName);
        try {
            stopRequested = false;
            startPending = true;
            ContextCompat.startForegroundService(context, i);
            return true;
        } catch (RuntimeException e) {
            startPending = false;
            // e.g. ForegroundServiceStartNotAllowedException (app already in background on Android 12+).
            Logger.warn(TAG, "Serviço em primeiro plano indisponível: " + e.getMessage());
            return false;
        }
    }

    /** Re-posts the notification (e.g. after the notification permission was granted). */
    static void refresh(Context context) {
        // Also used by MainActivity.onStart when the first start was refused.
        String name = lastName;
        if (name != null && LocalServerPlugin.isHosting()) start(context, name);
    }

    static void stop(Context context) {
        if (startPending) {
            // onStartCommand will call startForeground() first and then stop itself.
            stopRequested = true;
            return;
        }
        try {
            context.stopService(new Intent(context, HostService.class));
        } catch (RuntimeException ignored) {}
    }

    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        if (ACTION_CLOSE.equals(action)) {
            requestClose();
            return START_NOT_STICKY;
        }
        String name = intent == null ? null : intent.getStringExtra(EXTRA_NAME);
        if (name == null || name.trim().isEmpty()) name = "Central de Jogos";
        lastName = name;
        Notification n = buildNotification(name);
        try {
            int type = Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE : 0;
            ServiceCompat.startForeground(this, NOTIFICATION_ID, n, type);
            foreground = true;
        } catch (RuntimeException e) {
            Logger.warn(TAG, "startForeground (tipado) falhou: " + e.getMessage());
            try {
                // Fallback without a type: still satisfies the startForegroundService() contract.
                startForeground(NOTIFICATION_ID, n);
                foreground = true;
            } catch (RuntimeException e2) {
                Logger.warn(TAG, "startForeground falhou: " + e2.getMessage());
            }
        }
        startPending = false;
        if (stopRequested || !foreground) {
            stopRequested = false;
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
            foreground = false;
            stopSelf();
        }
        // Without the WebView (process restarted) there is no room to keep: never restart by itself.
        return START_NOT_STICKY;
    }

    /** The app was swiped away from recents: the WebView (and the room) is gone, so close it. */
    @Override
    public void onTaskRemoved(Intent rootIntent) {
        requestClose();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        foreground = false;
        if (!LocalServerPlugin.isHosting()) lastName = null;
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    private void requestClose() {
        mainHandler.post(() -> {
            CloseListener l = closeListener;
            if (l != null) l.onCloseRequested();
            else stopSelf();
        });
    }

    private Notification buildNotification(String name) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "Sala aberta", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Mostra que a sala continua aberta com o app em segundo plano.");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        int immutable = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        Intent open = new Intent(this, MainActivity.class)
            .setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        PendingIntent openPi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | immutable);
        Intent close = new Intent(this, HostService.class).setAction(ACTION_CLOSE);
        PendingIntent closePi = PendingIntent.getService(this, 1, close, PendingIntent.FLAG_UPDATE_CURRENT | immutable);
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_launcher_monochrome)
            .setContentTitle("Sala aberta: " + name)
            .setContentText("Toque para voltar ao painel do host.")
            .setContentIntent(openPi)
            .addAction(0, "Fechar sala", closePi)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build();
    }
}
