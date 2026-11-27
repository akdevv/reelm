/**
 * Password hashing on Web Crypto, because that is what a Worker has.
 *
 * PBKDF2-SHA256 rather than bcrypt or argon2: those would need a WASM build and its CPU
 * bill on every login, where PBKDF2 runs natively. 100,000 iterations is the ceiling the
 * Workers runtime allows, so it is also the floor worth using. The count travels inside
 * the stored string, so raising it later only needs `needsRehash` to say yes — old
 * hashes keep verifying and are upgraded at the next sign-in.
 */

const ALGORITHM = "pbkdf2-sha256";
export const ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;

/** Long enough to stop the obvious, short enough to stop nobody's real password. */
export const MIN_LENGTH = 8;
/** PBKDF2 hashes whatever it is handed. A megabyte "password" is a CPU attack, not a login. */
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

/** Compares every byte whatever the first difference, so timing says nothing. */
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

export const needsRehash = (stored: string) => stored.split("$")[1] !== String(ITERATIONS);

/**
 * Spends what a real check would, for an address with no account. Without it a login
 * that answers fast for unknown emails tells anyone which ones are registered.
 */
let dummy: Promise<string> | undefined;
export async function burnTime(password: string) {
  // Made on first use: a Worker may not ask for random bytes at global scope.
  dummy ??= hashPassword("reelm-timing-equaliser");
  await verifyPassword(password, await dummy);
}

/** Null when it is fine, otherwise the sentence to show. */
export function passwordProblem(password: unknown) {
  if (typeof password !== "string") return "Enter a password.";
  if (password.length < MIN_LENGTH) return `Use at least ${MIN_LENGTH} characters.`;
  if (password.length > MAX_LENGTH) return `Keep it under ${MAX_LENGTH} characters.`;
  return null;
}

/** Trimmed and lowercased, or null when it is not an address at all. */
export function normaliseEmail(email: unknown) {
  if (typeof email !== "string") return null;
  const value = email.trim().toLowerCase();
  // Deliberately loose. The only real test of an address is mail arriving at it.
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}
