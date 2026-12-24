import type { IncomingMessage, ServerResponse } from 'node:http';
import { getGeminiClient } from './gemini-client.ts';

type ApiRes = ServerResponse & {
  status?: (code: number) => ApiRes;
  json?: (payload: unknown) => void;
};

type ApiReq = IncomingMessage & {
  body?: unknown;
  method?: string;
};

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
]);

function sendJson(res: ApiRes, statusCode: number, data: unknown): void {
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
    if (totalBytes > 5_000_000) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export async function handleVoiceTranscribe(req: ApiReq, res: ApiRes): Promise<void> {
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

  const rawAudio = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
  const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'audio/webm';
  const baseMime = rawMime.split(';')[0].trim();

  if (!ALLOWED_AUDIO_MIMES.has(baseMime)) {
    sendJson(res, 400, { ok: false, error: 'Unsupported audio format.' });
    return;
  }

  const cleanBase64 = rawAudio.replace(/^data:audio\/[a-zA-Z0-9+;=-]+;base64,/, '');
  if (!cleanBase64 || cleanBase64.length > 4_000_000 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    sendJson(res, 400, { ok: false, error: 'Invalid or oversized audio payload.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    sendJson(res, 200, {
      ok: false,
      configured: false,
      error: 'Server audio transcription is not configured yet.',
    });
    return;
  }

  const langHint = typeof body.langHint === 'string' ? body.langHint.slice(0, 40) : 'auto';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: baseMime,
              data: cleanBase64,
            },
          },
          {
            text:
              `Transcribe the spoken speech verbatim in English, Urdu, or Roman Urdu (hint: ${langHint}). ` +
              'This is a voice command or search query for Karar Matab (an Unani herbal & medicine store). Common spoken words include "oil", "all oils", "dava", "dawa", "dawai", "medicines", "home page", "majoon", "roghan", "bawaseer", "shilajit", "ispaghol", "kalonji", "pain", or Urdu equivalents (تیل, دوا, ہوم پیج, معجون, روغن). ' +
              'Return ONLY the exact spoken words as plain text with no labels, quotes, or commentary. If silent or unclear, return empty string.',
          },
        ],
      },
    });

    const transcript = (response.text || '').trim();
    sendJson(res, 200, {
      ok: true,
      configured: true,
      transcript,
    });
  } catch (err) {
    console.error('Gemini voice transcription error:', err);
    sendJson(res, 502, {
      ok: false,
      configured: true,
      error: 'Could not transcribe audio right now.',
    });
  }
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  await handleVoiceTranscribe(req, res);
}
