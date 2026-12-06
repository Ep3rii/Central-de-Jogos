#!/usr/bin/env node
// JuntaAí — cria a chave de assinatura fixa do app (uma vez só, pelo dono do projeto).
//
// Com a mesma chave em todas as versões, o Android instala cada APK novo por cima do anterior
// (atualização, sem desinstalar e sem perder o nome salvo). O que este script faz:
//   1. cria ~/.juntaai/juntaai-app.jks (RSA 4096, validade ~27 anos) com uma senha aleatória;
//   2. grava caminho e senha em ~/.gradle/gradle.properties (builds locais assinam com ela);
//   3. com `gh` disponível, grava os 3 segredos da CI no GitHub (JUNTAAI_KEYSTORE_BASE64,
//      JUNTAAI_KEYSTORE_PASSWORD, JUNTAAI_KEY_PASSWORD; o alias "juntaai" não é segredo);
//   4. grava a impressão digital PÚBLICA do certificado em android/signing-cert.sha256 — a CI confere
//      que todo APK da `main` sai assinado com ela. Esse arquivo pode (e deve) ir para o repositório.
//
// A chave e a senha NUNCA vão para o repositório. Faça backup de ~/.juntaai/juntaai-app.jks e da
// senha (está em ~/.gradle/gradle.properties) num lugar seguro: sem elas, nenhuma versão futura
// atualiza o app instalado — todos teriam de desinstalar de novo.
//
// Uso: node scripts/criar-chave-assinatura.mjs [--repo dono/repo] [--sem-github] [--substituir-chave]
//   --substituir-chave: só se a chave antiga foi PERDIDA de vez (todos terão de desinstalar).

import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const noGithub = args.includes('--sem-github');
const replaceKey = args.includes('--substituir-chave');
const repoIdx = args.indexOf('--repo');
const repo = repoIdx >= 0 ? args[repoIdx + 1] : 'Ep3rii/JuntaAi';
const ALIAS = 'juntaai';

const keyDir = join(homedir(), '.juntaai');
const keystore = join(keyDir, 'juntaai-app.jks');
const gradleProps = join(homedir(), '.gradle', 'gradle.properties');
const fingerprintFile = join(ROOT, 'android', 'signing-cert.sha256');

function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

/**
 * O Gradle lê gradle.properties como ISO-8859-1 (java.util.Properties): caracteres fora do ASCII
 * (ex.: "é" em C:/Users/José) viram lixo e o caminho da chave deixa de existir. Escapa como \uXXXX.
 */
export function propSafe(value) {
  return String(value).replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

/** Desfaz propSafe (para conferir o que foi gravado). */
export function propUnescape(value) {
  return String(value).replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

// Só executa quando rodado direto (os testes importam propSafe/propUnescape).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

function main() {
  if (!replaceKey && existsSync(fingerprintFile)) {
    fail(
      'android/signing-cert.sha256 já existe: o app já tem chave fixa. Restaure o backup de juntaai-app.jks e a senha ' +
        '(README, "Assinatura do APK") em vez de criar outra. Use --substituir-chave só se a chave foi perdida de vez ' +
        '(todos terão de desinstalar).'
    );
  }
  if (!replaceKey && !noGithub) {
    try {
      const list = execFileSync('gh', ['secret', 'list', '-R', repo], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      if (/^JUNTAAI_KEYSTORE_BASE64\b/m.test(list)) {
        fail(`O repositório ${repo} já tem o segredo JUNTAAI_KEYSTORE_BASE64: já existe uma chave. Restaure o backup em vez de criar outra.`);
      }
    } catch {
      /* sem gh: fica só a conferência do arquivo de impressão digital */
    }
  }
  if (existsSync(keystore)) {
    fail(`A chave já existe em ${keystore}. Não crie outra: uma chave nova obrigaria todos a desinstalar o app.`);
  }
  if (existsSync(gradleProps) && /^JUNTAAI_KEYSTORE=/m.test(readFileSync(gradleProps, 'utf8'))) {
    fail(`${gradleProps} já tem JUNTAAI_KEYSTORE. Confira a chave existente antes de criar outra.`);
  }

  // keytool vem com o JDK (o mesmo usado para compilar o APK).
  try {
    execFileSync('keytool', ['-help'], { stdio: 'ignore' });
  } catch {
    fail('keytool não encontrado. Instale o JDK 21 (o mesmo do build Android) e coloque-o no PATH.');
  }

  const password = randomBytes(24).toString('base64url');
  const env = { ...process.env, JUNTAAI_PW: password };

  mkdirSync(keyDir, { recursive: true });
  execFileSync(
    'keytool',
    [
      '-genkeypair',
      '-storetype', 'PKCS12',
      '-keystore', keystore,
      '-alias', ALIAS,
      '-keyalg', 'RSA',
      '-keysize', '4096',
      '-validity', '10000',
      '-dname', 'CN=JuntaAi, O=JuntaAi, C=BR',
      '-storepass:env', 'JUNTAAI_PW',
      '-keypass:env', 'JUNTAAI_PW',
    ],
    { env, stdio: ['ignore', 'ignore', 'inherit'] }
  );
  console.log(`✔ Chave criada: ${keystore}`);

  // Builds locais: ~/.gradle/gradle.properties (fora do repositório), gravado logo após criar a chave
  // para a senha nunca se perder. Barras normais funcionam no Windows; não-ASCII escapado (propSafe).
  mkdirSync(dirname(gradleProps), { recursive: true });
  const ksPath = keystore.replace(/\\/g, '/');
  const before = existsSync(gradleProps) ? readFileSync(gradleProps, 'latin1') : '';
  appendFileSync(
    gradleProps,
    [
      before && !before.endsWith('\n') ? '' : null,
      '',
      '# Assinatura fixa do JuntaAi (atualizacoes sem desinstalar). Faca backup do .jks e desta senha.',
      `JUNTAAI_KEYSTORE=${propSafe(ksPath)}`,
      `JUNTAAI_KEYSTORE_PASSWORD=${password}`,
      `JUNTAAI_KEY_ALIAS=${ALIAS}`,
      `JUNTAAI_KEY_PASSWORD=${password}`,
      '',
    ]
      .filter((l) => l !== null)
      .join('\n'),
    'latin1'
  );
  const written = readFileSync(gradleProps, 'latin1').match(/^JUNTAAI_KEYSTORE=(.*)$/m)?.[1]?.trim();
  if (!written || !existsSync(propUnescape(written))) {
    fail(`Conferência falhou: o caminho gravado em ${gradleProps} não aponta para a chave. Corrija à mão (README).`);
  }
  console.log(`✔ Senha gravada em ${gradleProps} (builds locais assinam com a chave fixa).`);

  // Impressão digital do certificado (SHA-256 do DER), no mesmo formato do `apksigner verify --print-certs`.
  let pem;
  try {
    pem = execFileSync('keytool', ['-exportcert', '-rfc', '-keystore', keystore, '-alias', ALIAS, '-storepass:env', 'JUNTAAI_PW'], {
    env,
    encoding: 'utf8',
  });
  } catch (err) {
    rmSync(keystore, { force: true });
    fail(`Não foi possível ler o certificado (${err.message}). A chave foi apagada; remova as linhas JUNTAAI_* de ${gradleProps} e rode de novo.`);
  }
  const der = Buffer.from(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64');
  const fingerprint = createHash('sha256').update(der).digest('hex');
  writeFileSync(fingerprintFile, `${fingerprint}\n`);
  console.log(`✔ Impressão digital pública: ${fingerprint}`);
  console.log(`  gravada em android/signing-cert.sha256 (faça commit deste arquivo).`);

  // CI: segredos do GitHub, enviados pela entrada padrão (a senha não aparece na linha de comando).
  const missing = [];
  if (noGithub) {
    missing.push('JUNTAAI_KEYSTORE_BASE64', 'JUNTAAI_KEYSTORE_PASSWORD', 'JUNTAAI_KEY_PASSWORD');
    console.log('• --sem-github: grave os 3 segredos da CI à mão (README, "Assinatura do APK").');
  } else {
    const secrets = {
      JUNTAAI_KEYSTORE_BASE64: readFileSync(keystore).toString('base64'),
      JUNTAAI_KEYSTORE_PASSWORD: password,
      JUNTAAI_KEY_PASSWORD: password,
    };
    for (const [name, value] of Object.entries(secrets)) {
      try {
        execFileSync('gh', ['secret', 'set', name, '-R', repo], { input: value, stdio: ['pipe', 'ignore', 'inherit'] });
        console.log(`✔ Segredo ${name} gravado em ${repo}.`);
      } catch {
        missing.push(name);
      }
    }
    if (missing.length) {
      console.error(`\n⚠ Não foi possível gravar com \`gh\` (instalado e logado?): ${missing.join(', ')}.`);
      console.error('  A chave e o gradle.properties estão prontos; grave os que faltam à mão (README, "Assinatura do APK").');
      process.exitCode = 1;
    }
  }

  console.log(`
  Próximos passos:
    1. FAÇA BACKUP agora de ${keystore} e da senha (em ${gradleProps}).
       Sem eles, nenhuma versão futura atualiza o app — todos teriam de desinstalar.
    2. ${missing.length ? `ANTES do commit, grave os segredos que faltam (${missing.join(', ')}): sem eles a CI da main falha.\n  3. ` : ''}git add android/signing-cert.sha256 && git commit && git push
       A CI passa a exigir que todo APK da main saia assinado com esta chave.
    •  Quem tem uma versão até a 3.2.0-teste (chave temporária da CI) desinstala UMA última vez;
       daí em diante, cada APK novo instala por cima.
  `);
}
