# Contrato: tema no app Android (3.3.0)

Complementa [native-bridge.md](../../002-app-android/contracts/native-bridge.md) (plugin
`LocalServer`), que não muda. Ao implementar, um resumo desta página entra lá (seção "ThemeBridge").
Decisões e alternativas: [research.md › Decisão 7](../research.md).

## Recursos

| Arquivo | Conteúdo |
| --- | --- |
| `res/values/colors.xml` (novo) | `juntaai_background` = `#F4F1EA` |
| `res/values-night/colors.xml` (novo) | `juntaai_background` = `#141B2D` |
| `res/values/ic_launcher_background.xml` | Só `ic_launcher_background` = `#141B2D` (ícone inalterado); `juntaai_background` sai daqui. |
| `res/values/styles.xml` › `AppTheme.NoActionBar` (`DayNight`) | `windowBackground` = `@color/juntaai_background`; sem `statusBarColor`, `navigationBarColor` e `windowLightStatusBar` fixos. |
| `res/values/styles.xml` › `AppTheme.NoActionBarLaunch` | `windowSplashScreenBackground` e `android:background` = `@color/juntaai_background` (sai `@drawable/splash`). |
| `capacitor.config.json` › `plugins.SystemBars.style` | `"DEFAULT"` (antes `"DARK"`). |

Resultado: a abertura e a janela seguem o modo do sistema (FR-018); o ícone do app não muda.

## `MainActivity`

- `registerPlugin(ThemeBridge.class)` antes de `super.onCreate` (junto do `LocalServerPlugin`).
- `EdgeToEdge.enable(this, SystemBarStyle.auto(TRANSPARENT, TRANSPARENT),
  SystemBarStyle.auto(TRANSPARENT, TRANSPARENT))`: barras transparentes, ícones pelo modo do sistema
  até a página informar o tema.

## Plugin `ThemeBridge` (`com.juntaai.app.ThemeBridge`)

Sem métodos chamáveis pelo JavaScript do Capacitor; só ganchos do ciclo de vida.

| Gancho | Efeito |
| --- | --- |
| `load()` (antes do primeiro `loadUrl`) | 1. Fundo da WebView = `juntaai_background` resolvido. 2. Se `DOCUMENT_START_SCRIPT`: injeta em toda página (regra de origem `*`) `window.__juntaaiSystemDark=<bool>;`. 3. Se `WEB_MESSAGE_LISTENER`: registra o objeto `JuntaAiTheme` (regra `*`). |
| Mensagem em `JuntaAiTheme` | `"light"` → ícones escuros nas barras de status e navegação; `"dark"` → ícones claros (`WindowInsetsControllerCompat.setAppearanceLight…`). Qualquer outra mensagem é ignorada. Executa na thread principal. Guarda o último tema recebido. |
| `handleOnConfigurationChanged` (modo noturno mudou) | 1. Troca o script de início pelo novo valor (vale para as próximas páginas). 2. Fundo da WebView. 3. `evaluateJavascript("window.dispatchEvent(new CustomEvent('juntaai:systemtheme',{detail:{dark:<bool>}}))")` na página atual. 4. Reaplica o último tema recebido (o `SystemBars` do Capacitor reaplica o estilo antigo no mesmo evento); a página, se em Automático, responde com o tema novo e as barras se ajustam. |

Sem suporte aos recursos do `androidx.webkit` no WebView do aparelho: as barras ficam no modo do
sistema e a página usa só `matchMedia` (comportamento degradado aceito; registrado no quickstart).

Segurança: o objeto `JuntaAiTheme` fica disponível em qualquer origem carregada na WebView (é assim
que a sala de outro aparelho alcança as barras). O único efeito possível é trocar a cor dos ícones das
barras do sistema; nenhum outro dado ou plugin é exposto.

## Página (JavaScript)

| Momento | Ação |
| --- | --- |
| `theme-boot.js` | Usa `window.__juntaaiSystemDark` se for booleano. |
| `initTheme()` | Envia o tema atual por `JuntaAiTheme.postMessage(theme)`, se existir. |
| Tema aplicado (manual ou Automático) | Envia de novo. |
| `juntaai:systemtheme` | Em Automático, reaplica com `detail.dark`; senão, ignora (escolha manual vale). |

## Build

`android/app/build.gradle`: `implementation "androidx.webkit:webkit:$androidxWebkitVersion"` (a
biblioteca já vai no APK pelo `capacitor-android`; a declaração só permite compilar contra ela).
`versionCode` 16 / `versionName` "3.3.0" (ou os próximos livres no release).
