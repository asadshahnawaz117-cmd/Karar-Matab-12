import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

type ApiRes = ServerResponse & {
  status?: (code: number) => ApiRes;
  json?: (payload: unknown) => void;
};

type ApiReq = IncomingMessage & {
  body?: unknown;
  method?: string;
  headers: IncomingMessage['headers'];
};

export interface CustomerSessionUser {
  uid: string;
  email: string;
  displayName: string;
}

const COOKIE_NAME = 'karar_customer_session';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RUNTIME_RANDOM_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSigningKey(): string {
  const explicit =
    (process.env.CUSTOMER_SESSION_SECRET || '').trim() ||
    (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  const adminPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (adminPass) {
    return crypto
      .createHmac('sha256', 'karar-matab-customer-session-v1')
      .update(adminPass)
      .digest('hex');
  }
  return RUNTIME_RANDOM_SECRET;
}

function sendJson(res: ApiRes, statusCode: number, data: unknown): void {
  res.setHeader('Cache-Control', 'no-store');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const statusRes = res.status(statusCode);
    if (typeof statusRes.json === 'function') {
      statusRes.json(data);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: ApiReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 32_000) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function isSameOriginOrXhr(req: ApiReq): boolean {
  const requestedWith = req.headers['x-requested-with'];
  if (typeof requestedWith === 'string' && requestedWith === 'KararMatabApp') {
    return true;
  }
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  const host =
    (typeof req.headers['x-forwarded-host'] === 'string' &&
      req.headers['x-forwarded-host'].split(',')[0]?.trim()) ||
    (typeof req.headers.host === 'string' ? req.headers.host : '');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function isHttpsRequest(req: ApiReq): boolean {
  const proto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0]?.trim().toLowerCase()
      : '';
  if (proto === 'https') return true;
  const host = typeof req.headers.host === 'string' ? req.headers.host : '';
  return Boolean(host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1'));
}

function parseCookies(req: ApiReq): Record<string, string> {
  const raw = typeof req.headers.cookie === 'string' ? req.headers.cookie : '';
  const result: Record<string, string> = {};
  if (!raw) return result;
  for (const part of raw.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function buildCookieHeader(req: ApiReq, value: string, maxAgeSec: number): string {
  const base = `${COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly`;
  if (isHttpsRequest(req)) {
    return `${base}; Secure; SameSite=None; Partitioned`;
  }
  return `${base}; SameSite=Lax`;
}

function deriveUid(email: string): string {
  const digest = crypto.createHash('sha256').update(email.toLowerCase()).digest('hex');
  return `cust_${digest.slice(0, 20)}`;
}

function mintCustomerToken(user: CustomerSessionUser): string {
  const payload = JSON.stringify({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    exp: Date.now() + TOKEN_TTL_MS,
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyCustomerToken(token: string): CustomerSessionUser | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { uid?: unknown; email?: unknown; displayName?: unknown; exp?: unknown };
    if (
      typeof parsed.uid !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return {
      uid: parsed.uid,
      email: parsed.email,
      displayName: parsed.displayName,
    };
  } catch {
    return null;
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

export async function handleCustomerAuth(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method === 'GET') {
    const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length).trim() : '';
    const cookies = parseCookies(req);
    const cookieToken = cookies[COOKIE_NAME] || '';
    const user = verifyCustomerToken(bearer || cookieToken);
    sendJson(res, 200, {
      ok: true,
      authenticated: Boolean(user),
      user,
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  if (!isSameOriginOrXhr(req)) {
    sendJson(res, 403, { ok: false, error: 'Forbidden request origin' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Invalid request payload' });
    return;
  }

  const action = typeof body.action === 'string' ? body.action.trim() : 'login';
  if (action === 'logout') {
    res.setHeader('Set-Cookie', buildCookieHeader(req, '', 0));
    sendJson(res, 200, { ok: true, user: null });
    return;
  }

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!isValidEmail(rawEmail)) {
    sendJson(res, 400, {
      ok: false,
      error: 'Sahih email address darj karein (maslan: example@gmail.com).',
    });
    return;
  }

  const rawName = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  if (!rawName) {
    sendJson(res, 400, {
      ok: false,
      error: 'Apna naam darj karein (maslan: Asad Shahnawaz).',
    });
    return;
  }

  const user: CustomerSessionUser = {
    uid: deriveUid(rawEmail),
    email: rawEmail,
    displayName: rawName,
  };
  const token = mintCustomerToken(user);
  res.setHeader('Set-Cookie', buildCookieHeader(req, token, Math.floor(TOKEN_TTL_MS / 1000)));
  sendJson(res, 200, {
    ok: true,
    user,
    token,
  });
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  await handleCustomerAuth(req, res);
}
