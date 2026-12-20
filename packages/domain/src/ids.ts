/**
 * Identifiants UUID v7 (triés dans le temps), générés sur l'appareil pour la saisie hors ligne (ADR-005).
 * La source d'aléa est injectée : `crypto.getRandomValues` sur le web, expo-crypto sur mobile.
 */

export type RandomFill = (bytes: Uint8Array) => Uint8Array;

const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

export function uuidv7(randomFill: RandomFill, nowMs: number = Date.now()): string {
  const b = randomFill(new Uint8Array(16));
  // 48 bits d'horodatage en millisecondes (big-endian)
  let ts = nowMs;
  for (let i = 5; i >= 0; i--) {
    b[i] = ts % 256;
    ts = Math.floor(ts / 256);
  }
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x70; // version 7
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80; // variante RFC 9562
  const h = Array.from(b, (x) => HEX[x]).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
