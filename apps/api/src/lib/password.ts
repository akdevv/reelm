/**
 * PBKDF2-SHA256 on Web Crypto: native in Workers, unlike bcrypt or argon2.
 * 100,000 iterations is the Workers maximum. The count is stored in the hash, so it can change later.
 */

const ALGORITHM = "pbkdf2-sha256";
const ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;

export const MIN_LENGTH = 8;
/** Caps the CPU spent hashing a huge "password". */
export const MAX_LENGTH = 128;

const encoder = new TextEncoder();

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0));

async function derive(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

/** Constant-time compare. */
function equal(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(password, salt, ITERATIONS);
  return `${ALGORITHM}$${ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, count, salt, hash] = stored.split("$");
  const iterations = Number(count);
  if (algorithm !== ALGORITHM || !Number.isInteger(iterations) || !salt || !hash) return false;
  try {
    return equal(await derive(password, fromBase64(salt), iterations), fromBase64(hash));
  } catch {
    return false;
  }
}
