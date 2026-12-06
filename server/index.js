#!/usr/bin/env node
/**
 * Inicia o host do JuntaAí (antiga Central de Jogos).
 *
 *   node server/index.js [--port 8080] [--ip 192.168.0.10] [--key ABC123]
 *
 * Variáveis de ambiente equivalentes: PORT, HOST_IP, HOST_KEY.
 */
import { createApp } from './app.js';

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

const wantedPort = Number(arg('port') || process.env.PORT || 8080);
const publicHost = arg('ip') || process.env.HOST_IP || undefined;
const hostKey = arg('key') || process.env.HOST_KEY || undefined;

const app = createApp({
  hostKey,
  publicHost,
  log: (msg) => console.log(`[${new Date().toLocaleTimeString('pt-BR')}] ${msg}`),
});

app
  .listen(wantedPort)
  .then((port) => {
    const urls = app.joinUrls();
    const line = '─'.repeat(52);
    console.log(`\n${line}\n  JUNTAAÍ — host ativo\n${line}`);
    console.log(`  Painel do host (neste aparelho):  http://localhost:${port}/host`);
    if (urls.length) {
      console.log('  Jogadores entram por:');
      for (const u of urls) console.log(`    → ${u}`);
    } else {
      console.log('  Não foi possível detectar o IP da rede.');
      console.log('  Descubra o IP (ex.: `ip addr` ou configurações de Wi‑Fi) e');
      console.log('  informe-o no painel do host ou reinicie com --ip <seu-ip>.');
    }
    console.log(`  Chave de host (para controlar de outro aparelho): ${app.hostKey}`);
    console.log(`${line}\n  Ctrl+C para encerrar.\n`);
  })
  .catch((err) => {
    console.error('Não foi possível iniciar o servidor:', err.message);
    process.exit(1);
  });

function shutdown() {
  console.log('\nEncerrando...');
  app.close().then(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
