package com.centraldejogos.app;

import android.app.Activity;
import android.content.Context;
import android.content.res.AssetManager;
import android.net.Uri;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.webkit.WebView;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.JSArray;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Pattern;

/**
 * Native LAN server for the JuntaAí host (formerly "Central de Jogos").
 *
 * Implements specs/002-app-android/contracts/native-bridge.md: a minimal HTTP/1.1 server whose
 * /api/* requests are forwarded to JavaScript ("request" event) and answered via respond /
 * openStream / streamWrite / streamClose; everything else is served from the APK's public/ assets.
 * Also announces / discovers rooms with NSD (_centraljogos._tcp).
 */
@CapacitorPlugin(name = "LocalServer")
public class LocalServerPlugin extends Plugin {

    private static final String TAG = "LocalServer";
    private static final String SERVICE_TYPE = "_centraljogos._tcp";
    private static final int MAX_HEADER_BYTES = 16 * 1024;
    private static final int MAX_BODY_BYTES = 16 * 1024;
    private static final int READ_TIMEOUT_MS = 30_000;
    private static final long JS_TIMEOUT_MS = 15_000;
    private static final int MAX_THREADS = 128;
    private static final Pattern IPV4 = Pattern.compile("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$");

    // ---------------------------------------------------------------- server state

    private final Object serverLock = new Object();
    private volatile ServerSocket serverSocket;
    private volatile ThreadPoolExecutor pool;
    private Thread acceptThread;
    private final ConcurrentHashMap<String, Pending> pending = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Stream> streams = new ConcurrentHashMap<>();
    private final Map<Socket, Boolean> openSockets = new ConcurrentHashMap<>();
    private final AtomicLong idCounter = new AtomicLong();

    private WifiManager.WifiLock wifiLock;
    private PowerManager.WakeLock wakeLock;

    /** True while a room server is open (read by MainActivity to keep the WebView running). */
    private static volatile boolean hosting = false;
    private static final int REQUEST_NOTIFICATIONS = 4202;
    private static final String NOTIFICATIONS_PERMISSION = "android.permission.POST_NOTIFICATIONS";
    private static boolean notificationsAsked = false;
    /** How long JS gets to close the room after "closeRequested" before the server is stopped natively. */
    private static final long CLOSE_FALLBACK_MS = 5_000;
    private final HostService.CloseListener closeListener = this::onCloseRequested;

    // ---------------------------------------------------------------- NSD state

    private NsdManager nsdManager;
    private NsdManager.RegistrationListener registrationListener;
    private NsdManager.DiscoveryListener discoveryListener;
    private WifiManager.MulticastLock multicastLock;
    private final Object nsdLock = new Object();
    private final ArrayDeque<NsdServiceInfo> resolveQueue = new ArrayDeque<>();
    private boolean resolving = false;
    private int discoveryGeneration = 0;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public void load() {
        nsdManager = (NsdManager) getContext().getApplicationContext().getSystemService(Context.NSD_SERVICE);
        HostService.setCloseListener(closeListener);
    }

    static boolean isHosting() {
        return hosting;
    }

    // =================================================================== navigation

    /**
     * Keeps LAN rooms (http://<IPv4>:<port>/...) and the app's own origin (http://localhost/) inside
     * the app WebView instead of handing them to the system browser. Done here rather than with
     * server.allowNavigation because an IPv4 wildcard there ends up as an invalid
     * WebMessageListener origin rule, which makes Capacitor fall back to exposing the bridge to
     * every origin.
     */
    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (url == null) return null;
        String scheme = url.getScheme();
        String host = url.getHost();
        if (scheme == null || host == null) return null;
        scheme = scheme.toLowerCase(Locale.US);
        if (!scheme.equals("http") && !scheme.equals("https")) return null;
        if (host.equalsIgnoreCase("localhost") || isIpv4Literal(host)) {
            return false; // load inside the WebView
        }
        return null;
    }

    /** Android 17+ (API 37) needs ACCESS_LOCAL_NETWORK at runtime for LAN traffic (see MainActivity). */
    private boolean hasLocalNetworkPermission() {
        if (Build.VERSION.SDK_INT < MainActivity.API_LOCAL_NETWORK) return true;
        return androidx.core.content.ContextCompat.checkSelfPermission(getContext(), MainActivity.LOCAL_NETWORK_PERMISSION) ==
            android.content.pm.PackageManager.PERMISSION_GRANTED;
    }

    static boolean isIpv4Literal(String host) {
        java.util.regex.Matcher m = IPV4.matcher(host);
        if (!m.matches()) return false;
        for (int i = 1; i <= 4; i++) {
            if (Integer.parseInt(m.group(i)) > 255) return false;
        }
        return true;
    }

    // =================================================================== plugin methods

    @PluginMethod
    public void start(PluginCall call) {
        int basePort = call.getInt("port", 8080);
        String serviceName = call.getString("serviceName", "JuntaAí");
        if (serviceName == null || serviceName.trim().isEmpty()) serviceName = "JuntaAí";
        if (basePort < 1 || basePort > 65535) {
            call.reject("Porta inválida.");
            return;
        }

        // Restart keeps the foreground service (and its notification) instead of stopping it.
        stopServerInternal(false);

        ServerSocket ss = null;
        IOException lastError = null;
        for (int p = basePort; p <= Math.min(basePort + 9, 65535); p++) {
            try {
                ServerSocket candidate = new ServerSocket();
                candidate.setReuseAddress(true);
                try {
                    candidate.bind(new InetSocketAddress(InetAddress.getByName("0.0.0.0"), p), 64);
                } catch (IOException e) {
                    try {
                        candidate.close();
                    } catch (IOException ignored) {}
                    throw e;
                }
                ss = candidate;
                break;
            } catch (IOException e) {
                lastError = e;
            }
        }
        if (ss == null) {
            stopHostingExtras();
            call.reject("Não foi possível abrir o servidor (portas " + basePort + "–" + (basePort + 9) + " ocupadas).", lastError);
            return;
        }

        final int port = ss.getLocalPort();
        synchronized (serverLock) {
            serverSocket = ss;
            pool = new ThreadPoolExecutor(
                0,
                MAX_THREADS,
                60L,
                TimeUnit.SECONDS,
                new SynchronousQueue<>(),
                r -> {
                    Thread t = new Thread(r, "LocalServer-conn");
                    t.setDaemon(true);
                    return t;
                },
                (r, executor) -> {
                    // Roda na thread de accept: responde 503 direto, sem esperar o cliente (não trava o accept).
                    if (r instanceof ConnectionTask) {
                        Socket s = ((ConnectionTask) r).socket;
                        openSockets.remove(s);
                        try {
                            byte[] body = jsonError("Servidor ocupado.").getBytes(StandardCharsets.UTF_8);
                            String head = "HTTP/1.1 503 Service Unavailable\r\n"
                                + "Content-Type: application/json; charset=utf-8\r\n"
                                + "Content-Length: " + body.length + "\r\n"
                                + "Connection: close\r\n\r\n";
                            OutputStream o = s.getOutputStream();
                            o.write(head.getBytes(StandardCharsets.US_ASCII));
                            o.write(body);
                            o.flush();
                        } catch (IOException ignored) {}
                        closeQuietly(s);
                    }
                }
            );
            final ServerSocket acceptOn = ss;
            final ThreadPoolExecutor acceptPool = pool;
            acceptThread = new Thread(() -> acceptLoop(acceptOn, acceptPool), "LocalServer-accept");
            acceptThread.setDaemon(true);
            acceptThread.start();
        }

        acquireWifiLock();
        acquireWakeLock();
        setKeepScreenOn(true);
        registerService(serviceName, port);
        startHostingExtras(serviceName);

        JSObject ret = new JSObject();
        ret.put("port", port);
        ret.put("addresses", toJsArray(collectAddresses()));
        // Android 17+: sem a permissão, o anúncio NSD e as conexões de outros aparelhos falham.
        ret.put("needsLocalNetwork", !hasLocalNetworkPermission());
        call.resolve(ret);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopServerInternal();
        call.resolve();
    }

    @PluginMethod
    public void getAddresses(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("addresses", toJsArray(collectAddresses()));
        call.resolve(ret);
    }

    @PluginMethod
    public void respond(PluginCall call) {
        String id = call.getString("id");
        if (id == null) {
            call.reject("id obrigatório.");
            return;
        }
        Pending p = pending.remove(id);
        if (p == null) {
            call.reject("Requisição desconhecida ou expirada.");
            return;
        }
        int status = call.getInt("status", 200);
        if (status < 100 || status > 999) status = 500;
        Map<String, String> headers = new LinkedHashMap<>();
        JSObject h = call.getObject("headers", null);
        if (h != null) {
            Iterator<String> keys = h.keys();
            while (keys.hasNext()) {
                String k = keys.next();
                Object v = h.opt(k);
                if (v != null && v != org.json.JSONObject.NULL) headers.put(k, String.valueOf(v));
            }
        }
        String body = call.getString("body", "");
        if (body == null) body = "";
        p.response = new Response(status, headers, body.getBytes(StandardCharsets.UTF_8));
        p.latch.countDown();
        call.resolve();
    }

    @PluginMethod
    public void openStream(PluginCall call) {
        String id = call.getString("id");
        if (id == null) {
            call.reject("id obrigatório.");
            return;
        }
        Pending p = pending.remove(id);
        if (p == null) {
            call.reject("Requisição desconhecida ou expirada.");
            return;
        }
        Stream s;
        try {
            s = new Stream(id, p.socket, p.socket.getOutputStream());
        } catch (IOException e) {
            p.response = null;
            p.latch.countDown();
            call.reject("Conexão encerrada.", e);
            return;
        }
        streams.put(id, s);
        // Headers are queued first on the stream's writer so later streamWrite calls follow them.
        s.write(
            ("HTTP/1.1 200 OK\r\n" +
                "Content-Type: text/event-stream; charset=utf-8\r\n" +
                "Cache-Control: no-store\r\n" +
                "Connection: keep-alive\r\n" +
                "X-Accel-Buffering: no\r\n" +
                "\r\n").getBytes(StandardCharsets.ISO_8859_1),
            null
        );
        p.stream = s;
        p.latch.countDown();
        call.resolve();
    }

    @PluginMethod
    public void streamWrite(PluginCall call) {
        String id = call.getString("id");
        String data = call.getString("data", "");
        Stream s = id == null ? null : streams.get(id);
        if (s == null || s.closed.get()) {
            call.reject("Fluxo fechado.");
            return;
        }
        s.write((data == null ? "" : data).getBytes(StandardCharsets.UTF_8), call);
    }

    @PluginMethod
    public void streamClose(PluginCall call) {
        String id = call.getString("id");
        Stream s = id == null ? null : streams.get(id);
        if (s != null) s.close();
        call.resolve();
    }

    @PluginMethod
    public void startDiscovery(PluginCall call) {
        if (nsdManager == null) {
            call.reject("NSD indisponível neste aparelho.");
            return;
        }
        if (!hasLocalNetworkPermission()) {
            call.reject("permita o acesso à rede local nas configurações do app.");
            return;
        }
        stopDiscoveryInternal();
        acquireMulticastLock();
        final int generation;
        synchronized (nsdLock) {
            generation = ++discoveryGeneration;
            resolveQueue.clear();
            resolving = false;
        }
        NsdManager.DiscoveryListener listener = new NsdManager.DiscoveryListener() {
            @Override
            public void onStartDiscoveryFailed(String serviceType, int errorCode) {
                Logger.warn(TAG, "Falha ao iniciar descoberta: " + errorCode);
                synchronized (nsdLock) {
                    // Callback atrasado de uma busca antiga: não mexe na busca atual nem no lock dela.
                    if (generation != discoveryGeneration) return;
                    if (discoveryListener == this) discoveryListener = null;
                }
                releaseMulticastLock();
                JSObject data = new JSObject();
                data.put("errorCode", errorCode);
                notifyListeners("discoveryFailed", data);
            }

            @Override
            public void onStopDiscoveryFailed(String serviceType, int errorCode) {
                Logger.warn(TAG, "Falha ao parar descoberta: " + errorCode);
            }

            @Override
            public void onDiscoveryStarted(String serviceType) {}

            @Override
            public void onDiscoveryStopped(String serviceType) {}

            @Override
            public void onServiceFound(NsdServiceInfo info) {
                synchronized (nsdLock) {
                    if (generation != discoveryGeneration) return;
                    resolveQueue.add(info);
                }
                resolveNext(generation);
            }

            @Override
            public void onServiceLost(NsdServiceInfo info) {
                synchronized (nsdLock) {
                    if (generation != discoveryGeneration) return;
                    // Drop queued resolves for this name.
                    resolveQueue.removeIf(q -> q.getServiceName() != null && q.getServiceName().equals(info.getServiceName()));
                }
                JSObject ev = new JSObject();
                ev.put("name", info.getServiceName());
                notifyListeners("serviceLost", ev);
            }
        };
        synchronized (nsdLock) {
            discoveryListener = listener;
        }
        try {
            nsdManager.discoverServices(SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, listener);
        } catch (RuntimeException e) {
            synchronized (nsdLock) {
                discoveryListener = null;
            }
            releaseMulticastLock();
            call.reject("Não foi possível iniciar a busca de salas.", e);
            return;
        }
        call.resolve();
    }

    @PluginMethod
    public void stopDiscovery(PluginCall call) {
        stopDiscoveryInternal();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        HostService.clearCloseListener(closeListener);
        stopServerInternal();
        stopDiscoveryInternal();
        super.handleOnDestroy();
    }

    // =================================================================== background hosting

    /**
     * Keeps the room alive with the app in the background: foreground service + notification,
     * notification permission (Android 13+, asked once; the service works without it) and a WebView
     * renderer priority that is not waived when the WebView is hidden.
     */
    private void startHostingExtras(String serviceName) {
        hosting = true;
        HostService.start(getContext(), serviceName);
        setRendererKeepAlive(true);
        requestNotificationsIfNeeded();
        Activity activity = getActivity();
        if (activity instanceof MainActivity) ((MainActivity) activity).onHostingStarted();
    }

    private void stopHostingExtras() {
        boolean was = hosting;
        hosting = false;
        HostService.stop(getContext());
        setRendererKeepAlive(false);
        Activity activity = getActivity();
        if (was && activity instanceof MainActivity) ((MainActivity) activity).onHostingStopped();
    }

    private void requestNotificationsIfNeeded() {
        if (Build.VERSION.SDK_INT < 33 || notificationsAsked) return;
        Activity activity = getActivity();
        if (activity == null) return;
        if (androidx.core.content.ContextCompat.checkSelfPermission(activity, NOTIFICATIONS_PERMISSION) ==
            android.content.pm.PackageManager.PERMISSION_GRANTED) return;
        notificationsAsked = true;
        activity.runOnUiThread(() ->
            androidx.core.app.ActivityCompat.requestPermissions(activity, new String[] { NOTIFICATIONS_PERMISSION }, REQUEST_NOTIFICATIONS)
        );
    }

    static boolean isNotificationsRequest(int requestCode) {
        return requestCode == REQUEST_NOTIFICATIONS;
    }

    /** Default WebView policy waives the renderer's priority while hidden; keep it important while hosting. */
    private void setRendererKeepAlive(boolean keep) {
        if (getBridge() == null) return;
        final WebView wv = getBridge().getWebView();
        if (wv == null) return;
        mainHandler.post(() -> {
            try {
                wv.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, !keep);
            } catch (RuntimeException ignored) {}
        });
    }

    /** "Fechar sala" in the notification (main thread). */
    private void onCloseRequested() {
        final ServerSocket current = serverSocket;
        if (current == null) {
            stopHostingExtras();
            return;
        }
        if (hasListeners("closeRequested")) {
            // JS closes the room (warns the players) and then calls stop().
            notifyListeners("closeRequested", new JSObject());
            mainHandler.postDelayed(() -> {
                if (serverSocket == current) new Thread(this::stopServerInternal, "LocalServer-stop").start();
            }, CLOSE_FALLBACK_MS);
        } else {
            new Thread(this::stopServerInternal, "LocalServer-stop").start();
        }
    }

    // =================================================================== HTTP server

    private void acceptLoop(ServerSocket ss, ThreadPoolExecutor executor) {
        while (!ss.isClosed()) {
            Socket socket;
            try {
                socket = ss.accept();
            } catch (IOException e) {
                if (!ss.isClosed()) Logger.warn(TAG, "accept falhou: " + e.getMessage());
                break;
            }
            openSockets.put(socket, Boolean.TRUE);
            try {
                executor.execute(new ConnectionTask(socket));
            } catch (RuntimeException e) {
                // Executor shut down (server stopping) — the rejection handler covers saturation.
                openSockets.remove(socket);
                closeQuietly(socket);
            }
        }
    }

    private final class ConnectionTask implements Runnable {

        final Socket socket;

        ConnectionTask(Socket socket) {
            this.socket = socket;
        }

        @Override
        public void run() {
            try {
                handleConnection(socket);
            } catch (Throwable t) {
                Logger.warn(TAG, "Erro na conexão: " + t.getMessage());
                closeQuietly(socket);
            } finally {
                // handleConnection only returns once a stream (if any) has been closed.
                openSockets.remove(socket);
                closeQuietly(socket);
            }
        }
    }

    private static final class HttpError extends Exception {

        final int status;

        HttpError(int status, String message) {
            super(message);
            this.status = status;
        }
    }

    private void handleConnection(Socket socket) throws IOException {
        socket.setSoTimeout(READ_TIMEOUT_MS);
        socket.setTcpNoDelay(true);
        InputStream in = socket.getInputStream();
        OutputStream out = socket.getOutputStream();

        String method;
        String target;
        Map<String, String> headers = new LinkedHashMap<>();
        byte[] body;
        try {
            byte[] head = readHead(in);
            if (head == null) return; // client closed before sending anything
            String headStr = new String(head, StandardCharsets.ISO_8859_1);
            String[] lines = headStr.split("\r?\n");
            if (lines.length == 0) throw new HttpError(400, "Requisição inválida.");
            String[] parts = lines[0].trim().split(" +");
            if (parts.length != 3 || !parts[2].startsWith("HTTP/1.")) throw new HttpError(400, "Requisição inválida.");
            method = parts[0].toUpperCase(Locale.US);
            target = parts[1];
            for (int i = 1; i < lines.length; i++) {
                String line = lines[i];
                if (line.isEmpty()) continue;
                int colon = line.indexOf(':');
                if (colon <= 0) throw new HttpError(400, "Cabeçalho inválido.");
                String name = line.substring(0, colon).trim().toLowerCase(Locale.US);
                // Header bytes are latin-1 on the wire; reinterpret as UTF-8 for non-ASCII values.
                String value = new String(line.substring(colon + 1).trim().getBytes(StandardCharsets.ISO_8859_1), StandardCharsets.UTF_8);
                String prev = headers.get(name);
                headers.put(name, prev == null ? value : prev + ", " + value);
            }
            if (headers.containsKey("transfer-encoding")) throw new HttpError(411, "Envie o corpo com Content-Length.");
            int length = 0;
            String cl = headers.get("content-length");
            if (cl != null) {
                try {
                    long l = Long.parseLong(cl.trim());
                    if (l < 0) throw new HttpError(400, "Content-Length inválido.");
                    if (l > MAX_BODY_BYTES) throw new HttpError(413, "Corpo grande demais.");
                    length = (int) l;
                } catch (NumberFormatException e) {
                    throw new HttpError(400, "Content-Length inválido.");
                }
            }
            body = readFully(in, length);
        } catch (HttpError e) {
            sendSimple(socket, out, e.status, e.getMessage(), false);
            return;
        } catch (java.net.SocketTimeoutException e) {
            sendSimple(socket, out, 408, "Tempo de leitura esgotado.", false);
            return;
        }

        // Split target into path and query (accept absolute-form too).
        if (target.startsWith("http://") || target.startsWith("https://")) {
            int slash = target.indexOf('/', target.indexOf("//") + 2);
            target = slash < 0 ? "/" : target.substring(slash);
        }
        int hash = target.indexOf('#');
        if (hash >= 0) target = target.substring(0, hash);
        String rawPath = target;
        String query = "";
        int q = target.indexOf('?');
        if (q >= 0) {
            rawPath = target.substring(0, q);
            query = target.substring(q + 1);
        }
        if (!rawPath.startsWith("/")) {
            sendSimple(socket, out, 400, "Requisição inválida.", false);
            return;
        }
        String path = percentDecode(rawPath);
        if (path == null) {
            sendSimple(socket, out, 400, "Caminho inválido.", false);
            return;
        }

        if (path.equals("/api") || path.startsWith("/api/")) {
            handleApi(socket, out, method, path, query, headers, body);
        } else {
            serveAsset(socket, out, method, path);
        }
    }

    private void handleApi(
        Socket socket,
        OutputStream out,
        String method,
        String path,
        String query,
        Map<String, String> headers,
        byte[] body
    ) throws IOException {
        boolean head = method.equals("HEAD");
        if (!hasListeners("request")) {
            sendSimple(socket, out, 503, "A sala não está pronta.", head);
            return;
        }
        String id = "r" + idCounter.incrementAndGet() + "-" + Long.toString(System.nanoTime() & 0xffffff, 36);
        Pending p = new Pending(socket);
        pending.put(id, p);

        JSObject ev = new JSObject();
        ev.put("id", id);
        ev.put("method", method);
        ev.put("path", path);
        ev.put("query", query);
        JSObject h = new JSObject();
        for (Map.Entry<String, String> e : headers.entrySet()) h.put(e.getKey(), e.getValue());
        ev.put("headers", h);
        ev.put("body", new String(body, StandardCharsets.UTF_8));
        InetAddress remote = socket.getInetAddress();
        String remoteAddress = remote == null ? "" : remote.getHostAddress();
        ev.put("remoteAddress", remoteAddress == null ? "" : remoteAddress);
        notifyListeners("request", ev);

        boolean answered;
        try {
            answered = p.latch.await(JS_TIMEOUT_MS, TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            answered = false;
        }
        if (!answered) {
            if (pending.remove(id) != null) {
                sendJson(socket, out, 504, "{\"ok\":false,\"error\":\"Tempo esgotado.\"}", head);
                return;
            }
            // JS claimed it in the meantime; wait for the hand-off to finish.
            try {
                p.latch.await(5, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }

        Stream s = p.stream;
        if (s != null) {
            // Long-lived SSE connection: this thread now only watches for the client going away.
            try {
                socket.setSoTimeout(0);
                InputStream in = socket.getInputStream();
                byte[] buf = new byte[512];
                while (!s.closed.get()) {
                    if (in.read(buf) < 0) break;
                }
            } catch (IOException ignored) {
                // disconnect
            } finally {
                s.close();
            }
            return;
        }

        Response r = p.response;
        if (r == null) {
            // stop() or a failed hand-off: just drop the connection.
            return;
        }
        writeResponse(socket, out, r.status, r.headers, r.body, head);
    }

    // ---------------------------------------------------------------- assets

    private void serveAsset(Socket socket, OutputStream out, String method, String path) throws IOException {
        boolean head = method.equals("HEAD");
        if (!method.equals("GET") && !head) {
            Map<String, String> h = new LinkedHashMap<>();
            h.put("Allow", "GET, HEAD");
            h.put("Content-Type", "application/json; charset=utf-8");
            writeResponse(socket, out, 405, h, jsonError("Método não permitido.").getBytes(StandardCharsets.UTF_8), false);
            return;
        }
        String rel;
        if (path.equals("/")) {
            rel = "play.html";
        } else if (path.equals("/host") || path.equals("/host/")) {
            rel = "host.html";
        } else if (path.equals("/central") || path.equals("/central/")) {
            rel = "index.html";
        } else {
            rel = path.substring(1);
            if (rel.endsWith("/")) rel = rel + "index.html";
        }
        if (!isSafeAssetPath(rel)) {
            sendSimple(socket, out, 404, "Não encontrado.", head);
            return;
        }
        byte[] data;
        AssetManager am = getContext().getAssets();
        try (InputStream is = am.open("public/" + rel, AssetManager.ACCESS_STREAMING)) {
            data = readAll(is);
        } catch (FileNotFoundException e) {
            sendSimple(socket, out, 404, "Não encontrado.", head);
            return;
        } catch (IOException e) {
            sendSimple(socket, out, 404, "Não encontrado.", head);
            return;
        }
        Map<String, String> h = new LinkedHashMap<>();
        h.put("Content-Type", mimeFor(rel));
        h.put("Cache-Control", "no-cache");
        h.put("X-Content-Type-Options", "nosniff");
        writeResponse(socket, out, 200, h, data, head);
    }

    static boolean isSafeAssetPath(String rel) {
        if (rel == null || rel.isEmpty()) return false;
        if (rel.startsWith("/") || rel.indexOf('\\') >= 0 || rel.indexOf('\0') >= 0) return false;
        for (String seg : rel.split("/", -1)) {
            if (seg.isEmpty() || seg.equals(".") || seg.equals("..")) return false;
        }
        return true;
    }

    static String mimeFor(String name) {
        String n = name.toLowerCase(Locale.US);
        int dot = n.lastIndexOf('.');
        String ext = dot < 0 ? "" : n.substring(dot + 1);
        switch (ext) {
            case "html":
            case "htm":
                return "text/html; charset=utf-8";
            case "js":
            case "mjs":
                return "text/javascript; charset=utf-8";
            case "css":
                return "text/css; charset=utf-8";
            case "svg":
                return "image/svg+xml";
            case "json":
                return "application/json; charset=utf-8";
            case "webmanifest":
                return "application/manifest+json; charset=utf-8";
            case "png":
                return "image/png";
            case "woff2":
                return "font/woff2";
            case "jpg":
            case "jpeg":
                return "image/jpeg";
            case "ico":
                return "image/x-icon";
            case "txt":
                return "text/plain; charset=utf-8";
            default:
                return "application/octet-stream";
        }
    }

    // ---------------------------------------------------------------- HTTP helpers

    /** Reads up to the blank line ending the header block. Returns null on immediate EOF. */
    private static byte[] readHead(InputStream in) throws IOException, HttpError {
        final int cr = 13;
        final int lf = 10;
        ByteArrayOutputStream buf = new ByteArrayOutputStream(512);
        int b1 = -1, b2 = -1, b3 = -1; // previous three bytes
        while (true) {
            int b = in.read();
            if (b < 0) {
                if (buf.size() == 0) return null;
                throw new HttpError(400, "Requisição incompleta.");
            }
            // Skip leading empty lines (RFC 9112 section 2.2).
            if (buf.size() == 0 && (b == cr || b == lf)) continue;
            if (buf.size() >= MAX_HEADER_BYTES) throw new HttpError(431, "Cabeçalhos grandes demais.");
            buf.write(b);
            boolean crlfcrlf = b == lf && b1 == cr && b2 == lf && b3 == cr;
            boolean lflf = b == lf && b1 == lf;
            if (crlfcrlf || lflf) break;
            b3 = b2;
            b2 = b1;
            b1 = b;
        }
        byte[] all = buf.toByteArray();
        int end = all.length;
        while (end > 0 && (all[end - 1] == lf || all[end - 1] == cr)) end--;
        byte[] head = new byte[end];
        System.arraycopy(all, 0, head, 0, end);
        return head;
    }

    private static byte[] readFully(InputStream in, int length) throws IOException, HttpError {
        byte[] data = new byte[length];
        int off = 0;
        while (off < length) {
            int n = in.read(data, off, length - off);
            if (n < 0) throw new HttpError(400, "Corpo incompleto.");
            off += n;
        }
        return data;
    }

    private static byte[] readAll(InputStream is) throws IOException {
        ByteArrayOutputStream bo = new ByteArrayOutputStream(8192);
        byte[] buf = new byte[8192];
        int n;
        while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
        return bo.toByteArray();
    }

    /** Percent-decodes a URL path as UTF-8 ('+' is kept literally). Returns null if malformed. */
    static String percentDecode(String s) {
        if (s.indexOf('%') < 0) return s;
        ByteArrayOutputStream bo = new ByteArrayOutputStream(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '%') {
                if (i + 2 >= s.length()) return null;
                int hi = Character.digit(s.charAt(i + 1), 16);
                int lo = Character.digit(s.charAt(i + 2), 16);
                if (hi < 0 || lo < 0) return null;
                bo.write((hi << 4) | lo);
                i += 2;
            } else {
                byte[] b = String.valueOf(c).getBytes(StandardCharsets.UTF_8);
                bo.write(b, 0, b.length);
            }
        }
        String out = new String(bo.toByteArray(), StandardCharsets.UTF_8);
        if (out.indexOf('\0') >= 0) return null;
        return out;
    }

    private static String jsonError(String message) {
        return "{\"ok\":false,\"error\":" + org.json.JSONObject.quote(message) + "}";
    }

    private void sendSimple(Socket socket, OutputStream out, int status, String message, boolean head) throws IOException {
        sendJson(socket, out, status, jsonError(message), head);
    }

    private void sendJson(Socket socket, OutputStream out, int status, String json, boolean head) throws IOException {
        Map<String, String> h = new LinkedHashMap<>();
        h.put("Content-Type", "application/json; charset=utf-8");
        h.put("Cache-Control", "no-store");
        writeResponse(socket, out, status, h, json.getBytes(StandardCharsets.UTF_8), head);
    }

    /** Writes a complete non-stream response with Content-Length and Connection: close, then closes. */
    private void writeResponse(Socket socket, OutputStream out, int status, Map<String, String> headers, byte[] body, boolean head)
        throws IOException {
        StringBuilder sb = new StringBuilder(256);
        sb.append("HTTP/1.1 ").append(status).append(' ').append(reason(status)).append("\r\n");
        if (headers != null) {
            for (Map.Entry<String, String> e : headers.entrySet()) {
                String k = sanitizeHeader(e.getKey());
                String lk = k.toLowerCase(Locale.US);
                if (k.isEmpty() || lk.equals("content-length") || lk.equals("connection") || lk.equals("transfer-encoding")) continue;
                sb.append(k).append(": ").append(sanitizeHeader(e.getValue())).append("\r\n");
            }
        }
        sb.append("Content-Length: ").append(body.length).append("\r\n");
        sb.append("Connection: close\r\n\r\n");
        // Header values may contain UTF-8 (e.g. Content-Disposition); encode as UTF-8 bytes.
        out.write(sb.toString().getBytes(StandardCharsets.UTF_8));
        if (!head && body.length > 0) out.write(body);
        out.flush();
        try {
            socket.shutdownOutput();
        } catch (IOException ignored) {}
        // Drain briefly so unread request bytes don't turn the close into a RST that eats the response.
        try {
            socket.setSoTimeout(1000);
            InputStream in = socket.getInputStream();
            byte[] buf = new byte[1024];
            int total = 0;
            int n;
            while (total < 64 * 1024 && (n = in.read(buf)) >= 0) total += n;
        } catch (IOException ignored) {}
        closeQuietly(socket);
    }

    private static String sanitizeHeader(String s) {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c != '\r' && c != '\n' && c != '\0') sb.append(c);
        }
        return sb.toString().trim();
    }

    private static String reason(int status) {
        switch (status) {
            case 200:
                return "OK";
            case 201:
                return "Created";
            case 204:
                return "No Content";
            case 301:
                return "Moved Permanently";
            case 302:
                return "Found";
            case 304:
                return "Not Modified";
            case 400:
                return "Bad Request";
            case 401:
                return "Unauthorized";
            case 403:
                return "Forbidden";
            case 404:
                return "Not Found";
            case 405:
                return "Method Not Allowed";
            case 408:
                return "Request Timeout";
            case 409:
                return "Conflict";
            case 410:
                return "Gone";
            case 411:
                return "Length Required";
            case 413:
                return "Payload Too Large";
            case 415:
                return "Unsupported Media Type";
            case 422:
                return "Unprocessable Content";
            case 429:
                return "Too Many Requests";
            case 431:
                return "Request Header Fields Too Large";
            case 500:
                return "Internal Server Error";
            case 501:
                return "Not Implemented";
            case 503:
                return "Service Unavailable";
            case 504:
                return "Gateway Timeout";
            default:
                return "Status";
        }
    }

    private static void closeQuietly(Socket s) {
        if (s == null) return;
        try {
            s.close();
        } catch (IOException ignored) {}
    }

    // ---------------------------------------------------------------- pending / streams

    private static final class Response {

        final int status;
        final Map<String, String> headers;
        final byte[] body;

        Response(int status, Map<String, String> headers, byte[] body) {
            this.status = status;
            this.headers = headers;
            this.body = body;
        }
    }

    private static final class Pending {

        final Socket socket;
        final CountDownLatch latch = new CountDownLatch(1);
        volatile Response response;
        volatile Stream stream;

        Pending(Socket socket) {
            this.socket = socket;
        }
    }

    private final class Stream {

        final String id;
        final Socket socket;
        final OutputStream out;
        final AtomicBoolean closed = new AtomicBoolean(false);
        // Single writer per stream keeps writes ordered and off the plugin call thread.
        final ExecutorService writer;

        Stream(String id, Socket socket, OutputStream out) {
            this.id = id;
            this.socket = socket;
            this.out = out;
            this.writer = Executors.newSingleThreadExecutor(r -> {
                Thread t = new Thread(r, "LocalServer-stream");
                t.setDaemon(true);
                return t;
            });
        }

        void write(byte[] data, PluginCall call) {
            try {
                writer.execute(() -> {
                    if (closed.get()) {
                        if (call != null) call.reject("Fluxo fechado.");
                        return;
                    }
                    try {
                        out.write(data);
                        out.flush();
                        if (call != null) call.resolve();
                    } catch (IOException e) {
                        close();
                        if (call != null) call.reject("Fluxo fechado.");
                    }
                });
            } catch (RuntimeException e) {
                if (call != null) call.reject("Fluxo fechado.");
            }
        }

        /** Closes the connection; emits "streamClosed" exactly once. */
        void close() {
            if (!closed.compareAndSet(false, true)) return;
            streams.remove(id, this);
            openSockets.remove(socket);
            closeQuietly(socket);
            writer.shutdown();
            JSObject ev = new JSObject();
            ev.put("id", id);
            notifyListeners("streamClosed", ev);
        }
    }

    // ---------------------------------------------------------------- stop

    private void stopServerInternal() {
        stopServerInternal(true);
    }

    private void stopServerInternal(boolean stopExtras) {
        ServerSocket ss;
        ThreadPoolExecutor p;
        synchronized (serverLock) {
            ss = serverSocket;
            p = pool;
            serverSocket = null;
            pool = null;
            acceptThread = null;
        }
        if (ss != null) {
            try {
                ss.close();
            } catch (IOException ignored) {}
        }
        // Release requests still waiting on JS.
        for (String id : new ArrayList<>(pending.keySet())) {
            Pending pd = pending.remove(id);
            if (pd != null) {
                pd.response = null;
                closeQuietly(pd.socket);
                pd.latch.countDown();
            }
        }
        for (Stream s : new ArrayList<>(streams.values())) s.close();
        for (Socket s : new ArrayList<>(openSockets.keySet())) closeQuietly(s);
        openSockets.clear();
        if (p != null) p.shutdownNow();
        unregisterService();
        releaseWifiLock();
        releaseWakeLock();
        setKeepScreenOn(false);
        if (stopExtras) stopHostingExtras();
    }

    // =================================================================== NSD

    /** Rótulo DNS-SD tem no máximo 63 bytes UTF-8: corta sem partir caracteres (ex.: emojis). */
    static String nsdSafeName(String name) {
        final int max = 63;
        StringBuilder out = new StringBuilder();
        int bytes = 0;
        for (int i = 0; i < name.length(); ) {
            int cp = name.codePointAt(i);
            int len = new String(Character.toChars(cp)).getBytes(StandardCharsets.UTF_8).length;
            if (bytes + len > max) break;
            out.appendCodePoint(cp);
            bytes += len;
            i += Character.charCount(cp);
        }
        String r = out.toString().trim();
        return r.isEmpty() ? "JuntaAí" : r;
    }

    private void registerService(String serviceName, int port) {
        if (nsdManager == null) return;
        unregisterService();
        NsdServiceInfo info = new NsdServiceInfo();
        info.setServiceName(nsdSafeName(serviceName));
        info.setServiceType(SERVICE_TYPE);
        info.setPort(port);
        NsdManager.RegistrationListener listener = new NsdManager.RegistrationListener() {
            @Override
            public void onRegistrationFailed(NsdServiceInfo serviceInfo, int errorCode) {
                Logger.warn(TAG, "Falha ao anunciar sala: " + errorCode);
                synchronized (nsdLock) {
                    if (registrationListener == this) registrationListener = null;
                }
            }

            @Override
            public void onUnregistrationFailed(NsdServiceInfo serviceInfo, int errorCode) {
                Logger.warn(TAG, "Falha ao remover anúncio: " + errorCode);
            }

            @Override
            public void onServiceRegistered(NsdServiceInfo serviceInfo) {
                Logger.debug(TAG, "Sala anunciada como " + serviceInfo.getServiceName());
            }

            @Override
            public void onServiceUnregistered(NsdServiceInfo serviceInfo) {}
        };
        synchronized (nsdLock) {
            registrationListener = listener;
        }
        try {
            nsdManager.registerService(info, NsdManager.PROTOCOL_DNS_SD, listener);
        } catch (RuntimeException e) {
            Logger.warn(TAG, "registerService falhou: " + e.getMessage());
            synchronized (nsdLock) {
                registrationListener = null;
            }
        }
    }

    private void unregisterService() {
        NsdManager.RegistrationListener l;
        synchronized (nsdLock) {
            l = registrationListener;
            registrationListener = null;
        }
        if (l != null && nsdManager != null) {
            try {
                nsdManager.unregisterService(l);
            } catch (RuntimeException ignored) {}
        }
    }

    private void stopDiscoveryInternal() {
        NsdManager.DiscoveryListener l;
        synchronized (nsdLock) {
            l = discoveryListener;
            discoveryListener = null;
            discoveryGeneration++;
            resolveQueue.clear();
            resolving = false;
        }
        if (l != null && nsdManager != null) {
            try {
                nsdManager.stopServiceDiscovery(l);
            } catch (RuntimeException ignored) {}
        }
        releaseMulticastLock();
    }

    /** Resolves discovered services one at a time (pre-API 34 NsdManager allows only one resolve). */
    @SuppressWarnings("deprecation")
    private void resolveNext(final int generation) {
        final NsdServiceInfo next;
        synchronized (nsdLock) {
            if (generation != discoveryGeneration || resolving || resolveQueue.isEmpty()) return;
            next = resolveQueue.poll();
            resolving = true;
        }
        NsdManager.ResolveListener rl = new NsdManager.ResolveListener() {
            @Override
            public void onResolveFailed(NsdServiceInfo serviceInfo, int errorCode) {
                boolean retry = errorCode == NsdManager.FAILURE_ALREADY_ACTIVE;
                synchronized (nsdLock) {
                    resolving = false;
                    if (retry && generation == discoveryGeneration) resolveQueue.add(next);
                }
                if (retry) {
                    mainHandler.postDelayed(() -> resolveNext(generation), 300);
                } else {
                    Logger.warn(TAG, "Falha ao resolver " + serviceInfo.getServiceName() + ": " + errorCode);
                    resolveNext(generation);
                }
            }

            @Override
            public void onServiceResolved(NsdServiceInfo serviceInfo) {
                synchronized (nsdLock) {
                    resolving = false;
                }
                if (generation == discoveryGeneration) {
                    String host = pickIpv4(serviceInfo);
                    if (host != null) {
                        JSObject ev = new JSObject();
                        ev.put("name", serviceInfo.getServiceName());
                        ev.put("host", host);
                        ev.put("port", serviceInfo.getPort());
                        notifyListeners("serviceFound", ev);
                    }
                }
                resolveNext(generation);
            }
        };
        try {
            nsdManager.resolveService(next, rl);
        } catch (RuntimeException e) {
            synchronized (nsdLock) {
                resolving = false;
            }
            Logger.warn(TAG, "resolveService falhou: " + e.getMessage());
            mainHandler.postDelayed(() -> resolveNext(generation), 300);
        }
    }

    @SuppressWarnings("deprecation")
    private static String pickIpv4(NsdServiceInfo info) {
        if (Build.VERSION.SDK_INT >= 34) {
            List<InetAddress> addrs = info.getHostAddresses();
            if (addrs != null) {
                for (InetAddress a : addrs) {
                    if (a instanceof Inet4Address) return a.getHostAddress();
                }
            }
        }
        InetAddress h = info.getHost();
        if (h instanceof Inet4Address) return h.getHostAddress();
        return null;
    }

    // =================================================================== locks / screen

    @SuppressWarnings("deprecation")
    private synchronized void acquireWifiLock() {
        try {
            if (wifiLock == null) {
                WifiManager wm = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                if (wm == null) return;
                int mode = Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
                wifiLock = wm.createWifiLock(mode, "CentralDeJogos:server");
                wifiLock.setReferenceCounted(false);
            }
            if (!wifiLock.isHeld()) wifiLock.acquire();
        } catch (RuntimeException e) {
            Logger.warn(TAG, "WifiLock indisponível: " + e.getMessage());
        }
    }

    private synchronized void releaseWifiLock() {
        try {
            if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
        } catch (RuntimeException ignored) {}
    }

    private synchronized void acquireWakeLock() {
        try {
            if (wakeLock == null) {
                PowerManager pm = (PowerManager) getContext().getApplicationContext().getSystemService(Context.POWER_SERVICE);
                if (pm == null) return;
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "CentralDeJogos:host");
                wakeLock.setReferenceCounted(false);
            }
            if (!wakeLock.isHeld()) wakeLock.acquire();
        } catch (RuntimeException e) {
            Logger.warn(TAG, "WakeLock indisponível: " + e.getMessage());
        }
    }

    private synchronized void releaseWakeLock() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        } catch (RuntimeException ignored) {}
    }

    private synchronized void acquireMulticastLock() {
        try {
            if (multicastLock == null) {
                WifiManager wm = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                if (wm == null) return;
                multicastLock = wm.createMulticastLock("CentralDeJogos:discovery");
                multicastLock.setReferenceCounted(false);
            }
            if (!multicastLock.isHeld()) multicastLock.acquire();
        } catch (RuntimeException e) {
            Logger.warn(TAG, "MulticastLock indisponível: " + e.getMessage());
        }
    }

    private synchronized void releaseMulticastLock() {
        try {
            if (multicastLock != null && multicastLock.isHeld()) multicastLock.release();
        } catch (RuntimeException ignored) {}
    }

    private void setKeepScreenOn(boolean on) {
        Activity activity = getActivity();
        if (activity == null) return;
        activity.runOnUiThread(() -> {
            if (activity.getWindow() == null) return;
            if (on) activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
    }

    // =================================================================== addresses

    static List<String> collectAddresses() {
        List<String[]> found = new ArrayList<>(); // {address, interfaceName}
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                try {
                    if (!ni.isUp() || ni.isLoopback()) continue;
                } catch (SocketException e) {
                    continue;
                }
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && !a.isLoopbackAddress() && !a.isLinkLocalAddress() && !a.isAnyLocalAddress()) {
                        String host = a.getHostAddress();
                        if (host != null) found.add(new String[] { host, ni.getName() == null ? "" : ni.getName() });
                    }
                }
            }
        } catch (SocketException | RuntimeException e) {
            Logger.warn(TAG, "Falha ao listar interfaces: " + e.getMessage());
        }
        Collections.sort(found, (x, y) -> Integer.compare(addressScore(x[0], x[1]), addressScore(y[0], y[1])));
        List<String> out = new ArrayList<>();
        for (String[] f : found) if (!out.contains(f[0])) out.add(f[0]);
        return out;
    }

    private static int addressScore(String addr, String iface) {
        String n = iface.toLowerCase(Locale.US);
        int ifaceRank;
        if (n.startsWith("wlan")) ifaceRank = 0;
        else if (n.startsWith("ap")) ifaceRank = 1;
        else if (n.startsWith("swlan")) ifaceRank = 2;
        else ifaceRank = 3;
        int addrRank;
        if (addr.startsWith("192.168.")) addrRank = 0;
        else if (addr.startsWith("10.")) addrRank = 1;
        else if (isPrivate172(addr)) addrRank = 2;
        else addrRank = 3;
        return ifaceRank * 10 + addrRank;
    }

    private static boolean isPrivate172(String addr) {
        if (!addr.startsWith("172.")) return false;
        String[] p = addr.split("\\.");
        if (p.length < 2) return false;
        try {
            int second = Integer.parseInt(p[1]);
            return second >= 16 && second <= 31;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    private static JSArray toJsArray(List<String> items) {
        JSArray arr = new JSArray();
        for (String s : items) arr.put(s);
        return arr;
    }
}
