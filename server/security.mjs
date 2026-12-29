import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const secretFilePath = path.join(rootDir, 'database', '.session-secret');

let cachedSecret = null;

export function getSessionSecret() {
  if (process.env.LINKRMG_SESSION_SECRET && process.env.LINKRMG_SESSION_SECRET.length >= 16) {
    return process.env.LINKRMG_SESSION_SECRET;
  }
  if (cachedSecret) return cachedSecret;

  try {
    if (fs.existsSync(secretFilePath)) {
      const existing = fs.readFileSync(secretFilePath, 'utf8').trim();
      if (existing.length >= 32) {
        cachedSecret = existing;
        return cachedSecret;
      }
    }
    fs.mkdirSync(path.dirname(secretFilePath), { recursive: true });
    const generated = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(secretFilePath, generated, { mode: 0o600 });
    cachedSecret = generated;
    return cachedSecret;
  } catch {
    cachedSecret = crypto.randomBytes(32).toString('hex');
    return cachedSecret;
  }
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function hashSha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function signToken(payload, ttlSeconds = 60 * 60 * 12) {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + ttlSeconds,
    jti: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number') return null;
    if (Math.floor(Date.now() / 1000) > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createSignedFileToken({ fileId, userId, download = false }, ttlSeconds = 300) {
  return signToken(
    {
      purpose: 'private_file',
      fileId,
      userId,
      download: Boolean(download),
    },
    ttlSeconds
  );
}

export function verifySignedFileToken(token) {
  const payload = verifyToken(token);
  if (!payload || payload.purpose !== 'private_file' || !payload.fileId || !payload.userId) {
    return null;
  }
  return payload;
}

// RFC 4648 Base32 & RFC 6238 TOTP (6-digit, 30s interval)
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

function base32Decode(str) {
  const cleaned = String(str || '')
    .toUpperCase()
    .replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateMfaSecret(email) {
  const secret = base32Encode(crypto.randomBytes(20));
  const issuer = encodeURIComponent('LinkRMG');
  const label = encodeURIComponent(`LinkRMG:${email}`);
  const otpauthUri = `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
  return { secret, otpauthUri };
}

function hotp(keyBuffer, counter) {
  const buf = Buffer.alloc(8);
  let tmp = BigInt(counter);
  for (let i = 7; i >= 0; i -= 1) {
    buf[i] = Number(tmp & 0xffn);
    tmp >>= 8n;
  }
  const hmac = crypto.createHmac('sha1', keyBuffer).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

export function generateCurrentTotpCode(secretBase32, timestampMs = Date.now()) {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / 30);
  return hotp(key, counter);
}

export function verifyTotpCode(secretBase32, inputCode, windowSteps = 1) {
  const normalized = String(inputCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalized)) return false;
  const key = base32Decode(secretBase32);
  if (!key.length) return false;

  const currentCounter = Math.floor(Date.now() / 1000 / 30);
  const inputBuf = Buffer.from(normalized);
  for (let offset = -windowSteps; offset <= windowSteps; offset += 1) {
    const candidate = hotp(key, currentCounter + offset);
    const candBuf = Buffer.from(candidate);
    if (candBuf.length === inputBuf.length && crypto.timingSafeEqual(candBuf, inputBuf)) {
      return true;
    }
  }
  return false;
}

export function generateBackupCodes(count = 8) {
  const plainCodes = [];
  const hashedCodes = [];
  for (let i = 0; i < count; i += 1) {
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plainCodes.push(formatted);
    hashedCodes.push(hashSha256(formatted.replace('-', '')));
  }
  return { plainCodes, hashedCodes };
}

export function verifyAndConsumeBackupCode(inputCode, hashedCodes = []) {
  const normalized = String(inputCode || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (normalized.length < 8) return { valid: false, remainingHashes: hashedCodes };
  const digest = hashSha256(normalized);
  const idx = hashedCodes.findIndex((h) => {
    const a = Buffer.from(h);
    const b = Buffer.from(digest);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
  if (idx === -1) return { valid: false, remainingHashes: hashedCodes };
  const remainingHashes = hashedCodes.filter((_, i) => i !== idx);
  return { valid: true, remainingHashes };
}

// Sliding-window in-memory rate limiter
const rateBuckets = new Map();

export function checkRateLimit(key, maxAttempts = 20, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const entries = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (entries.length >= maxAttempts) {
    const oldest = entries[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(key, entries);
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  entries.push(now);
  rateBuckets.set(key, entries);
  return { allowed: true, remaining: Math.max(0, maxAttempts - entries.length), retryAfterSec: 0 };
}

export function resetRateLimits() {
  rateBuckets.clear();
}
