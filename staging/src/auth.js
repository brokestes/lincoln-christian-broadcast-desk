import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scryptP = promisify(scrypt);
const N = 32768, R = 8, P = 1, KEYLEN = 64;

export async function hashPassword(pw) {
  const salt = randomBytes(16);
  const key = await scryptP(pw, salt, KEYLEN, { N, r: R, p: P, maxmem: 128 * N * R * 2 });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`;
}
export async function verifyPassword(pw, stored) {
  // Always do the work so timing doesn't reveal whether an account has a password.
  const dummy = 'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(KEYLEN).toString('base64');
  const parts = (stored || dummy).split('$');
  const [, n, r, p, salt, key] = parts;
  const expect = Buffer.from(key, 'base64');
  const got = await scryptP(pw, Buffer.from(salt, 'base64'), expect.length,
    { N: +n, r: +r, p: +p, maxmem: 128 * +n * +r * 2 });
  return !!stored && timingSafeEqual(got, expect);
}
export function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 14) return 'Password must be at least 14 characters.';
  if (pw.length > 200) return 'Password too long.';
  return null;
}
export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');
export function safeEqual(a, b) {
  const x = createHash('sha256').update(String(a)).digest();
  const y = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(x, y);
}
export function allowedEmails() {
  return (process.env.AUTHORIZED_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean).slice(0, 2);
}
