import { getSetting, setSetting } from '../models/settings.js';

function bufToHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBuf(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

async function derive(pin, saltHex) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveBits']
  );
  const salt = hexToBuf(saltHex);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return bufToHex(bits);
}

export async function isPinEnabled() {
  return !!(await getSetting('pinEnabled', false));
}

export async function setPin(pin) {
  const saltBuf = crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bufToHex(saltBuf);
  const hash = await derive(pin, saltHex);
  await setSetting('pinSalt', saltHex);
  await setSetting('pinHash', hash);
  await setSetting('pinEnabled', true);
}

export async function verifyPin(pin) {
  const salt = await getSetting('pinSalt', null);
  const expected = await getSetting('pinHash', null);
  if (!salt || !expected) return false;
  const actual = await derive(pin, salt);
  return actual === expected;
}

export async function disablePin() {
  await setSetting('pinEnabled', false);
  await setSetting('pinHash', null);
  await setSetting('pinSalt', null);
}
