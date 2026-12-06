// Testes de haptic() (public/js/platform.js): vibração curta quando o aparelho suporta,
// silêncio sem navigator/vibrate e nunca lança erro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { haptic } from '../public/js/platform.js';

const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

function setNavigator(value) {
  Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true });
}

function restore() {
  if (original) Object.defineProperty(globalThis, 'navigator', original);
  else delete globalThis.navigator;
}

test('haptic chama navigator.vibrate com 15 ms por padrão', () => {
  const calls = [];
  setNavigator({ vibrate: (ms) => { calls.push(ms); return true; } });
  try {
    haptic();
    assert.deepEqual(calls, [15]);
  } finally {
    restore();
  }
});

test('haptic repassa a duração pedida', () => {
  const calls = [];
  setNavigator({ vibrate: (ms) => { calls.push(ms); return true; } });
  try {
    haptic(40);
    assert.deepEqual(calls, [40]);
  } finally {
    restore();
  }
});

test('haptic preserva o this de navigator ao chamar vibrate', () => {
  let self = null;
  const nav = { vibrate() { self = this; return true; } };
  setNavigator(nav);
  try {
    haptic();
    assert.equal(self, nav);
  } finally {
    restore();
  }
});

test('haptic é silencioso sem navigator', () => {
  setNavigator(undefined);
  try {
    assert.doesNotThrow(() => haptic());
  } finally {
    restore();
  }
});

test('haptic é silencioso quando navigator não tem vibrate', () => {
  setNavigator({});
  try {
    assert.doesNotThrow(() => haptic());
  } finally {
    restore();
  }
});

test('haptic nunca lança, mesmo se vibrate falhar', () => {
  setNavigator({ vibrate() { throw new Error('bloqueado'); } });
  try {
    assert.doesNotThrow(() => haptic());
  } finally {
    restore();
  }
});

test('haptic nunca lança se o acesso a navigator falhar', () => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    get() { throw new Error('sem acesso'); },
  });
  try {
    assert.doesNotThrow(() => haptic());
  } finally {
    restore();
  }
});
