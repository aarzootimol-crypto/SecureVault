import crypto from 'crypto';

// Password generator service (UC: Generate Password).
const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.<>?',
};

export function generatePassword({
  length = 16,
  lower = true,
  upper = true,
  digits = true,
  symbols = true,
} = {}) {
  let pool = '';
  if (lower) pool += SETS.lower;
  if (upper) pool += SETS.upper;
  if (digits) pool += SETS.digits;
  if (symbols) pool += SETS.symbols;
  if (!pool) throw new Error('At least one character set must be enabled.');

  let out = '';
  for (let i = 0; i < length; i++) {
    out += pool[crypto.randomInt(pool.length)];
  }
  return out;
}

// Simple strength scoring used by the health analyser (Business Rule: weak if
// too short or low in character variety).
export function scorePassword(pw) {
  let variety = 0;
  if (/[a-z]/.test(pw)) variety++;
  if (/[A-Z]/.test(pw)) variety++;
  if (/[0-9]/.test(pw)) variety++;
  if (/[^a-zA-Z0-9]/.test(pw)) variety++;
  const longEnough = pw.length >= 12;
  const weak = pw.length < 12 || variety < 3;
  // 0..100 rough score
  const score = Math.min(100, pw.length * 4 + variety * 10);
  return { weak, score, variety, longEnough };
}
