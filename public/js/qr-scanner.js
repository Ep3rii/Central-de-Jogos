// Leitor de QR code em tela cheia (câmera traseira). Usa o BarcodeDetector nativo quando existe;
// senão, o decodificador jsQR (vendor/jsqr.mjs, Apache-2.0), carregado só quando necessário.
import { h, fill } from './ui.js';
import { icon } from './icons.js';

const SCAN_INTERVAL_MS = 150;
/** Lado maior do quadro analisado pelo jsQR (quadros menores = leitura mais rápida). */
const MAX_FRAME = 640;

let current = null; // { close }

/** true quando o navegador oferece câmera (exige contexto seguro: app, localhost ou https). */
export function scannerSupported() {
  return Boolean(typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
}

/** true enquanto o leitor está aberto. */
export function scannerOpen() {
  return Boolean(current);
}

/** Fecha o leitor, se aberto (ex.: botão voltar do Android). */
export function closeScanner() {
  if (current) current.close();
}

function cameraErrorMessage(err) {
  const name = err && err.name;
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'Sem permissão para usar a câmera. Permita o acesso à câmera nas configurações do app (ou do navegador) e tente de novo.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return 'Nenhuma câmera encontrada neste aparelho.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return 'A câmera está em uso por outro app. Feche-o e tente de novo.';
  }
  return 'Não foi possível abrir a câmera.';
}

/** Detector nativo de QR, se o aparelho tiver um. */
async function nativeDetector() {
  try {
    if (typeof BarcodeDetector !== 'function') return null;
    if (typeof BarcodeDetector.getSupportedFormats === 'function') {
      const formats = await BarcodeDetector.getSupportedFormats();
      if (!formats.includes('qr_code')) return null;
    }
    return new BarcodeDetector({ formats: ['qr_code'] });
  } catch {
    return null;
  }
}

/** Decodificador em JavaScript: (video) => texto | null. */
async function jsDecoder() {
  const { default: jsQR } = await import('./vendor/jsqr.mjs');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return (video) => {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;
    const scale = Math.min(1, MAX_FRAME / Math.max(vw, vh));
    const w = Math.round(vw * scale);
    const hgt = Math.round(vh * scale);
    if (canvas.width !== w || canvas.height !== hgt) {
      canvas.width = w;
      canvas.height = hgt;
    }
    ctx.drawImage(video, 0, 0, w, hgt);
    const img = ctx.getImageData(0, 0, w, hgt);
    const res = jsQR(img.data, w, hgt, { inversionAttempts: 'dontInvert' });
    return res && res.data ? res.data : null;
  };
}

/**
 * Abre o leitor em tela cheia.
 * @param {object} opts
 * @param {(text:string) => boolean} opts.accept  chamado a cada QR lido; true encerra a leitura
 * @param {string} [opts.hint]  texto de orientação
 * @param {() => void} [opts.onClose]
 * @returns {() => void}  fecha o leitor
 */
export function openScanner({ accept, hint = 'Aponte a câmera para o QR code mostrado pelo host.', onClose } = {}) {
  if (current) current.close();

  let stream = null;
  let timer = null;
  let closed = false;
  let lastRejected = '';

  // Sem imagem ainda, a WebView do Android desenha um "pôster" cinza com ícone de play (parece erro):
  // pôster transparente e vídeo oculto até a câmera transmitir.
  const video = h('video.qr-video', {
    playsinline: true,
    muted: true,
    autoplay: true,
    'aria-hidden': 'true',
    poster: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
  });
  video.style.visibility = 'hidden';
  const waiting = h(
    'div.qr-waiting',
    null,
    h('div.qr-waiting-icon', { 'aria-hidden': 'true' }, icon('camera')),
    h('p', null, 'Permita o acesso à câmera para ler o QR code da sala.'),
    h('p.muted.small', null, 'O Android vai perguntar na primeira vez.')
  );
  // Atributos (não só propriedades) para o Safari iOS tocar o vídeo sem abrir em tela cheia.
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.muted = true;
  const status = h('p.qr-status', { role: 'status', 'aria-live': 'polite' }, 'Abrindo a câmera…');
  const cancelBtn = h('button.qr-cancel', { type: 'button' }, icon('close'), 'Cancelar');
  const frame = h('div.qr-frame', { 'aria-hidden': 'true', hidden: true });
  const overlay = h(
    'div.qr-scanner',
    { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Ler QR code da sala' },
    video,
    waiting,
    frame,
    h('div.qr-bottom', null, h('p.qr-hint', null, hint), status, cancelBtn)
  );

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      close();
    }
  };
  const onVisibility = () => {
    // Não deixa a câmera ligada com o app em segundo plano.
    if (document.visibilityState !== 'visible') close();
  };

  function stopCamera() {
    clearTimeout(timer);
    timer = null;
    if (stream) for (const t of stream.getTracks()) t.stop();
    stream = null;
    video.srcObject = null;
  }

  function close() {
    if (closed) return;
    closed = true;
    stopCamera();
    overlay.remove();
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', close);
    document.body.classList.remove('qr-open');
    if (current && current.close === close) current = null;
    if (onClose) onClose();
  }

  function fail(message) {
    stopCamera();
    video.style.visibility = 'hidden';
    frame.hidden = true;
    if (!waiting.isConnected) overlay.insertBefore(waiting, overlay.firstChild);
    waiting.classList.add('failed');
    fill(waiting.querySelector('.qr-waiting-icon'), icon('ban'));
    // O texto de espera ("Permita… o Android vai perguntar") não vale mais: o erro abaixo explica.
    for (const el of waiting.querySelectorAll('p')) el.remove();
    waiting.append(h('p', null, 'Não foi possível usar a câmera.'));
    status.textContent = message;
    status.classList.add('error');
    cancelBtn.textContent = 'Voltar';
    cancelBtn.focus();
  }

  function handle(text) {
    if (closed || !text) return false;
    if (accept(text)) {
      close();
      return true;
    }
    if (text !== lastRejected) {
      lastRejected = text;
      status.textContent = 'Este QR code não é de uma sala do JuntaAí.';
    }
    return false;
  }

  async function start() {
    if (!scannerSupported()) {
      fail('Este navegador não permite usar a câmera aqui. Digite o endereço da sala.');
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch (err) {
      if (!closed) fail(cameraErrorMessage(err));
      return;
    }
    if (closed) {
      stopCamera();
      return;
    }
    video.srcObject = stream;
    const showVideo = () => {
      video.style.visibility = 'visible';
      waiting.remove();
      frame.hidden = false;
    };
    video.addEventListener('playing', showVideo, { once: true });
    try {
      await video.play();
    } catch {
      /* autoplay pode recusar o play() explícito; o atributo autoplay continua valendo */
    }
    let decode;
    const detector = await nativeDetector();
    if (detector) {
      decode = async () => {
        const codes = await detector.detect(video);
        return codes && codes.length ? codes[0].rawValue : null;
      };
    } else {
      try {
        const js = await jsDecoder();
        decode = async () => js(video);
      } catch {
        if (!closed) fail('Não foi possível carregar o leitor de QR code.');
        return;
      }
    }
    if (closed) return;
    status.textContent = 'Procurando QR code…';
    const tick = async () => {
      if (closed) return;
      let text = null;
      try {
        if (video.readyState >= 2) text = await decode();
      } catch {
        text = null;
      }
      if (handle(text)) return;
      if (!closed) timer = setTimeout(tick, SCAN_INTERVAL_MS);
    };
    tick();
  }

  cancelBtn.addEventListener('click', close);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', close);
  document.body.classList.add('qr-open');
  document.body.append(overlay);
  current = { close };
  start();
  return close;
}
