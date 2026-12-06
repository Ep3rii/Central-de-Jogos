// Versão e assinatura do app: o Android só aceita um APK como ATUALIZAÇÃO (sem desinstalar) se o
// applicationId for o mesmo, o versionCode for maior e a assinatura for a mesma.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { VERSION } from '../public/core/api.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const gradle = read('android/app/build.gradle');
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const cap = JSON.parse(read('capacitor.config.json'));

test('versão igual em package.json, package-lock.json, api.js e build.gradle', () => {
  const versionName = gradle.match(/versionName\s+"([^"]+)"/)?.[1];
  assert.equal(pkg.version, VERSION);
  assert.equal(lock.version, VERSION);
  assert.equal(lock.packages?.['']?.version, VERSION);
  assert.equal(versionName, VERSION);
});

test('versionCode é inteiro positivo e acompanha a versão (cresce a cada versão publicada)', () => {
  const code = Number(gradle.match(/versionCode\s+(\d+)/)?.[1]);
  assert.ok(Number.isInteger(code) && code > 0, `versionCode inválido: ${code}`);
  // 3.2.0 foi o versionCode 13; qualquer versão acima dela precisa de um código maior.
  const [maj, min, pat] = VERSION.split('.').map(Number);
  if (maj > 3 || (maj === 3 && (min > 2 || (min === 2 && pat > 0)))) assert.ok(code > 13, `versionCode ${code} não passa de 13`);
});

test('identidade estável do app: applicationId, namespace e appId do Capacitor = com.juntaai.app', () => {
  assert.match(gradle, /applicationId\s+"com\.juntaai\.app"/);
  assert.match(gradle, /namespace\s*=\s*"com\.juntaai\.app"/);
  assert.equal(cap.appId, 'com.juntaai.app');
  // Origem da WebView: mudar esquema/host apagaria os dados locais (nome salvo) numa atualização.
  assert.equal(cap.server?.androidScheme, 'http');
  assert.equal(cap.server?.hostname, 'localhost');
});

test('assinatura fixa: build.gradle usa a chave JUNTAAI_* nos dois tipos de build, sem segredo no repositório', () => {
  assert.match(gradle, /JUNTAAI_KEYSTORE/);
  assert.match(gradle, /debug\s*\{[^}]*signingConfig signingConfigs\.juntaai/s);
  assert.match(gradle, /release\s*\{[^}]*signingConfig signingConfigs\.juntaai/s);
  assert.doesNotMatch(gradle, /storePassword\s+['"]/, 'senha literal no build.gradle');
  assert.doesNotMatch(gradle, /keyPassword\s+['"]/, 'senha literal no build.gradle');
});

test('impressão digital pública do certificado (se já criada) é um SHA-256 em hexadecimal', () => {
  const file = new URL('../android/signing-cert.sha256', import.meta.url);
  if (!existsSync(file)) return; // criada por scripts/criar-chave-assinatura.mjs
  assert.match(readFileSync(file, 'utf8').trim(), /^[0-9a-f]{64}$/);
});

test('script da chave: caminho com acento vai para gradle.properties escapado (Gradle lê ISO-8859-1)', async () => {
  const { propSafe, propUnescape } = await import('../scripts/criar-chave-assinatura.mjs');
  const path = 'C:/Users/José/.juntaai/juntaai-app.jks';
  const safe = propSafe(path);
  assert.equal(safe, 'C:/Users/Jos\\u00e9/.juntaai/juntaai-app.jks');
  assert.match(safe, /^[\x00-\x7f]*$/);
  assert.equal(propUnescape(safe), path);
  assert.equal(propSafe('C:/Users/Ana/x.jks'), 'C:/Users/Ana/x.jks');
});

test('CI: alias não é segredo e a conferência do certificado falha em push sem a impressão digital', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.doesNotMatch(ci, /secrets\.JUNTAAI_KEY_ALIAS/);
  assert.match(ci, /secrets\.JUNTAAI_KEYSTORE_BASE64/);
  assert.match(ci, /signing-cert\.sha256 ausente/);
});
