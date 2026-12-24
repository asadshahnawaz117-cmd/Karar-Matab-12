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

interface ClaimedCredential {
  salt: string;
  hashHex: string;
}

let claimedCredential: ClaimedCredential | null = null;

// In-memory random fallback signing secret when env secrets are unset
const RUNTIME_RANDOM_SECRET = crypto.randomBytes(32).toString('hex');

function getEnvPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function getSessionSigningKey(): string {
  const explicitSecret = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicitSecret) return explicitSecret;
  const envPass = getEnvPassword();
  if (envPass) {
    return crypto
      .createHmac('sha256', 'karar-matab-admin-session-v1')
      .update(envPass)
      .digest('hex');
  }
  return RUNTIME_RANDOM_SECRET;
}

const TOKEN_TTL_MS = 15 * 60 * 1000;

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
    if (totalBytes > 64_000) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function mintAdminToken(): string {
  const payload = JSON.stringify({
    role: 'admin',
    exp: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
  const encodedPayload = Buffer.from(payload, 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminBearerToken(req: ApiReq): boolean {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;

  const encodedPayload = token.slice(0, dotIdx);
  const signature = token.slice(dotIdx + 1);
  if (!encodedPayload || !signature) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as { role?: unknown; exp?: unknown };
    return (
      parsed.role === 'admin' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function safeComparePassword(attempt: string, expected: string): boolean {
  const aDigest = crypto.createHash('sha256').update(attempt, 'utf8').digest();
  const bDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(aDigest, bDigest);
}

export async function handleAdminStatus(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }
  const envPass = getEnvPassword();
  const requiresSetup = !envPass && !claimedCredential;
  sendJson(res, 200, {
    ok: true,
    requiresSetup,
    usingEnvPassword: Boolean(envPass),
  });
}

export async function handleAdminSetup(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  if (getEnvPassword() || claimedCredential) {
    sendJson(res, 409, {
      ok: false,
      requiresSetup: false,
      error: 'Admin password already configured. Please unlock using your password.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Invalid request body' });
    return;
  }

  const password = typeof body.password === 'string' ? body.password.trim() : '';
  if (password.length < 6 || password.length > 128) {
    sendJson(res, 400, {
      ok: false,
      error: 'Password kam az kam 6 huroof (characters) ka hona zaroori hai.',
    });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(password, salt, 64).toString('hex');
  claimedCredential = { salt, hashHex };

  const token = mintAdminToken();
  sendJson(res, 200, { ok: true, token });
}

export async function handleAdminLogin(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Invalid request body' });
    return;
  }

  const password = typeof body.password === 'string' ? body.password.trim() : '';
  if (!password) {
    sendJson(res, 400, { ok: false, error: 'Password darj karein.' });
    return;
  }

  const envPass = getEnvPassword();
  if (envPass) {
    if (!safeComparePassword(password, envPass)) {
      sendJson(res, 401, {
        ok: false,
        error: 'Ghalat Password! Sirf authorized admin hi backend open kar sakta hai.',
      });
      return;
    }
    sendJson(res, 200, { ok: true, token: mintAdminToken() });
    return;
  }

  if (!claimedCredential) {
    sendJson(res, 409, {
      ok: false,
      requiresSetup: true,
      error: 'Pehle admin password set karein.',
    });
    return;
  }

  const attemptBuf = crypto.scryptSync(password, claimedCredential.salt, 64);
  const storedBuf = Buffer.from(claimedCredential.hashHex, 'hex');
  if (
    attemptBuf.length !== storedBuf.length ||
    !crypto.timingSafeEqual(attemptBuf, storedBuf)
  ) {
    sendJson(res, 401, {
      ok: false,
      error: 'Ghalat Password! Sirf authorized admin hi backend open kar sakta hai.',
    });
    return;
  }

  sendJson(res, 200, { ok: true, token: mintAdminToken() });
}
