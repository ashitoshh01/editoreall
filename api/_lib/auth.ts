import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { getAdminAuth } from './firebaseAdmin.js';

export const SESSION_COOKIE_NAME = 'editoreall_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export interface AdminSession {
  email: string;
  uid: string;
  authMode: 'session' | 'firebase';
}

function sha256(val: string): Buffer {
  return crypto.createHash('sha256').update(val, 'utf8').digest();
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

function getSessionSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;
  const pwd = process.env.ADMIN_PASSWORD?.trim();
  if (!pwd) return null;
  return crypto.createHash('sha256').update(`editoreall-session:${pwd}`).digest('hex');
}

export function getConfiguredAdminCredentials(): {
  email: string;
  password: string;
} | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) return null;
  return { email, password };
}

export function createSignedSessionToken(email: string): string {
  const secret = getSessionSecret();
  if (!secret) throw new Error('ADMIN_SESSION_SECRET or ADMIN_PASSWORD is not configured.');
  const payload = Buffer.from(
    JSON.stringify({
      email,
      exp: Date.now() + SESSION_TTL_SECONDS * 1000,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySignedSessionToken(token: string): AdminSession | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!timingSafeEqualStr(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.email || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return {
      email: parsed.email,
      uid: `admin:${parsed.email}`,
      authMode: 'session',
    };
  } catch {
    return null;
  }
}

export function parseCookie(req: IncomingMessage, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  const parts = header.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function setSessionCookie(req: IncomingMessage, res: ServerResponse, token: string): void {
  const isHttps =
    req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isHttps) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(req: IncomingMessage, res: ServerResponse): void {
  const isHttps =
    req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (isHttps) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export async function verifyAdminRequest(req: IncomingMessage): Promise<AdminSession | null> {
  // 1. Check signed HttpOnly admin session cookie
  const cookieToken = parseCookie(req, SESSION_COOKIE_NAME);
  if (cookieToken) {
    const session = verifySignedSessionToken(cookieToken);
    if (session) return session;
  }

  // 2. Check optional Firebase Auth Bearer ID token
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const idToken = authHeader.slice(7).trim();
    const adminAuth = getAdminAuth();
    if (adminAuth && idToken) {
      try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
        const tokenEmail = (decoded.email || '').toLowerCase();
        if (decoded.admin === true || (configuredEmail && tokenEmail === configuredEmail)) {
          return {
            email: tokenEmail || decoded.uid,
            uid: decoded.uid,
            authMode: 'firebase',
          };
        }
      } catch {
        return null;
      }
    }
  }

  return null;
}
