package com.juntaai.app;

import android.content.Context;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.Window;
import android.webkit.WebView;
import androidx.annotation.NonNull;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.ScriptHandler;
import androidx.webkit.WebMessageCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Collections;
import java.util.Set;

/**
 * Tema claro/escuro no app (feature 007, contracts/native-theme.md). Sem métodos para o JavaScript
 * do Capacitor: só ganchos do ciclo de vida.
 *
 * - Fundo da WebView e da janela = juntaai_background (creme ou marinho pelo modo do sistema).
 * - Dica do modo do sistema em toda página, antes dos scripts: window.__juntaaiSystemDark.
 * - Canal JuntaAiTheme: a página envia "light" ou "dark" a cada tema aplicado e o app ajusta a cor
 *   dos ícones das barras de status e navegação (transparentes, borda a borda).
 * - Mudança do modo do sistema com o app aberto: renova a dica, repinta o fundo e avisa a página
 *   pelo evento juntaai:systemtheme.
 *
 * Sem os recursos do androidx.webkit no WebView do aparelho, as barras seguem o modo do sistema e a
 * página usa só matchMedia.
 */
@CapacitorPlugin(name = "ThemeBridge")
public class ThemeBridge extends Plugin {

    private static final String TAG = "ThemeBridge";
    private static final String CHANNEL = "JuntaAiTheme";
    private static final String LIGHT = "light";
    private static final String DARK = "dark";

    /**
     * Regra de origem "*": a sala de outro aparelho (http://<ip>:8080) abre nesta mesma WebView, em
     * outra origem e sem a ponte do Capacitor, e também precisa ajustar as barras. Decisão de
     * segurança (research.md › Decisão 7): qualquer página carregada aqui alcança JuntaAiTheme, mas
     * o único efeito possível é trocar a cor dos ícones das barras; nenhum outro dado ou plugin é
     * exposto, e só "light" e "dark" são aceitos.
     */
    private static final Set<String> ANY_ORIGIN = Collections.singleton("*");

    private final Handler main = new Handler(Looper.getMainLooper());
    private ScriptHandler startScript;
    private boolean systemDark;
    /** Último tema recebido da página ("light"/"dark"), ou null antes da primeira mensagem. */
    private String lastTheme;

    @Override
    public void load() {
        super.load();
        // Roda antes do primeiro loadUrl (Bridge: registerAllPlugins() → loadWebView()).
        systemDark = isNight(getContext().getResources().getConfiguration());
        paintBackground();
        installStartScript();
        WebView webView = getBridge().getWebView();
        if (webView != null && WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            try {
                WebViewCompat.addWebMessageListener(webView, CHANNEL, ANY_ORIGIN, this::onThemeMessage);
            } catch (RuntimeException e) {
                Logger.warn(TAG, "addWebMessageListener falhou: " + e.getMessage());
            }
        }
    }

    private void onThemeMessage(
        @NonNull WebView view,
        @NonNull WebMessageCompat message,
        @NonNull Uri sourceOrigin,
        boolean isMainFrame,
        @NonNull JavaScriptReplyProxy replyProxy
    ) {
        String data = message.getType() == WebMessageCompat.TYPE_STRING ? message.getData() : null;
        final String theme;
        if ("light".equals(data)) theme = LIGHT;
        else if ("dark".equals(data)) theme = DARK;
        else return; // Qualquer outro valor é ignorado.
        main.post(() -> {
            lastTheme = theme;
            applyBars(theme);
        });
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        boolean dark = isNight(newConfig);
        boolean nightChanged = dark != systemDark;
        systemDark = dark;
        // Toda mudança de configuração (girar a tela, tamanho, densidade...): o SystemBars do
        // Capacitor reaplica neste mesmo evento o estilo que resolveu na abertura e repinta o fundo
        // da janela com o da Activity. Depois dele (main.post), devolve o fundo e o último tema da
        // página às barras, mesmo sem mudança do modo noturno.
        main.post(() -> {
            if (nightChanged) {
                installStartScript();
                WebView webView = getBridge().getWebView();
                if (webView != null) {
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('juntaai:systemtheme',{detail:{dark:" + dark + "}}))",
                        null
                    );
                }
            }
            paintBackground();
            if (lastTheme != null) applyBars(lastTheme);
        });
    }

    /** "light" → ícones escuros; "dark" → ícones claros, nas barras de status e de navegação. */
    private void applyBars(String theme) {
        if (getActivity() == null) return;
        Window window = getActivity().getWindow();
        if (window == null) return;
        boolean lightTheme = LIGHT.equals(theme);
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
        controller.setAppearanceLightStatusBars(lightTheme);
        controller.setAppearanceLightNavigationBars(lightTheme);
    }

    /** Troca (ou cria) o script de início com o modo atual; vale para as próximas páginas. */
    private void installStartScript() {
        WebView webView = getBridge().getWebView();
        if (webView == null || !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return;
        try {
            if (startScript != null) startScript.remove();
            startScript = WebViewCompat.addDocumentStartJavaScript(webView, "window.__juntaaiSystemDark=" + systemDark + ";", ANY_ORIGIN);
        } catch (RuntimeException e) {
            startScript = null;
            Logger.warn(TAG, "addDocumentStartJavaScript falhou: " + e.getMessage());
        }
    }

    /** Fundo da WebView e da janela = juntaai_background do modo atual (sem quadro branco). */
    private void paintBackground() {
        int color = backgroundColor(systemDark);
        WebView webView = getBridge().getWebView();
        if (webView != null) webView.setBackgroundColor(color);
        if (getActivity() != null && getActivity().getWindow() != null) {
            getActivity().getWindow().getDecorView().setBackgroundColor(color);
        }
    }

    /**
     * Resolve juntaai_background para o modo pedido. A Activity declara uiMode em configChanges (não
     * é recriada), então a cor é lida num contexto com o modo explícito.
     */
    private int backgroundColor(boolean dark) {
        Context ctx = getContext();
        Configuration conf = new Configuration(ctx.getResources().getConfiguration());
        conf.uiMode = (conf.uiMode & ~Configuration.UI_MODE_NIGHT_MASK) |
            (dark ? Configuration.UI_MODE_NIGHT_YES : Configuration.UI_MODE_NIGHT_NO);
        return ctx.createConfigurationContext(conf).getColor(R.color.juntaai_background);
    }

    private static boolean isNight(Configuration conf) {
        return (conf.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }
}
