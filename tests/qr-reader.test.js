// Leitor de QR code da central: o decodificador vendorizado (jsQR) lê os QR gerados pelo host
// (qrcode-generator) e o endereço lido vira a URL da sala; nome único das salas criadas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import qrcode from '../public/core/vendor/qrcode.mjs';
import jsQR from '../public/js/vendor/jsqr.mjs';
import { parseAddress } from '../public/js/address.js';
import { uniqueRoomName } from '../public/js/platform.js';

/** Desenha o QR em RGBA (como um quadro de câmera), com margem e `scale` px por módulo. */
function qrBitmap(text, { scale = 4, margin = 4, ecl = 'M' } = {}) {
  const qr = qrcode(0, ecl);
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  const size = (n + margin * 2) * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      for (let y = 0; y < scale; y++) {
        for (let x = 0; x < scale; x++) {
          const i = (((r + margin) * scale + y) * size + (c + margin) * scale + x) * 4;
          data[i] = data[i + 1] = data[i + 2] = 0;
        }
      }
    }
  }
  return { data, width: size, height: size };
}

test('jsQR lê o QR do convite gerado pelo host', () => {
  const url = 'http://192.168.0.10:8080/';
  const { data, width, height } = qrBitmap(url);
  const res = jsQR(data, width, height, { inversionAttempts: 'dontInvert' });
  assert.ok(res, 'QR não encontrado');
  assert.equal(res.data, url);
  const parsed = parseAddress(res.data);
  assert.deepEqual(parsed, { host: '192.168.0.10', port: 8080, base: 'http://192.168.0.10:8080/' });
});

test('jsQR lê QR com texto longo e correção alta', () => {
  const url = 'http://10.0.0.254:51234/?name=Jogador%20Muito%20Comprido&app=1';
  const { data, width, height } = qrBitmap(url, { scale: 3, ecl: 'H' });
  const res = jsQR(data, width, height, { inversionAttempts: 'dontInvert' });
  assert.ok(res);
  assert.equal(res.data, url);
  assert.equal(parseAddress(res.data).base, 'http://10.0.0.254:51234/');
});

test('jsQR devolve null em imagem sem QR', () => {
  const size = 64;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  assert.equal(jsQR(data, size, size, { inversionAttempts: 'dontInvert' }), null);
});

test('uniqueRoomName acrescenta (2), (3)… sem repetir salas da rede', () => {
  assert.equal(uniqueRoomName('Sala de Ana', []), 'Sala de Ana');
  assert.equal(uniqueRoomName('Sala de Ana', ['Sala de Bia']), 'Sala de Ana');
  assert.equal(uniqueRoomName('Sala de Ana', ['sala de ana ']), 'Sala de Ana (2)');
  assert.equal(uniqueRoomName('Sala de Ana', ['Sala de Ana', 'Sala de Ana (2)']), 'Sala de Ana (3)');
  assert.equal(uniqueRoomName('Sala de Ana', ['Sala de Ana', null, undefined, '']), 'Sala de Ana (2)');
});

test('nome da sala aceita "Sala de <apelido de 20>" com sufixo (até 40 caracteres)', async () => {
  const { Hub, MAX_ROOM_NAME } = await import('../public/core/hub.js');
  const long = `Sala de ${'A'.repeat(20)} (12)`;
  assert.equal(new Hub({ games: {}, roomName: long }).roomName, long);
  assert.equal(new Hub({ games: {}, roomName: 'x'.repeat(60) }).roomName.length, MAX_ROOM_NAME);
  assert.equal(new Hub({ games: {}, roomName: '   ' }).roomName, 'Central de Jogos');
});

test('uniqueRoomName normaliza espaços como o hub e respeita o limite de 40 com sufixo', () => {
  assert.equal(uniqueRoomName('Sala de  Ana', ['Sala de Ana']), 'Sala de Ana (2)');
  const longo = `Sala de ${'x'.repeat(40)}`;
  const nome = uniqueRoomName(longo, [longo.slice(0, 40)]);
  assert.ok(nome.length <= 40, nome);
  assert.ok(nome.endsWith(' (2)'), nome);
});
