import type { IncomingMessage, ServerResponse } from 'node:http';
import { getTtsGeminiClient } from './gemini-client.ts';

type ApiRes = ServerResponse & {
  status?: (code: number) => ApiRes;
  json?: (payload: unknown) => void;
};

type ApiReq = IncomingMessage & {
  body?: unknown;
  method?: string;
};

const audioCache = new Map<string, string>();
const MAX_CACHE_ITEMS = 24;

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
    if (totalBytes > 64_000) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export async function handleTts(req: ApiReq, res: ApiRes): Promise<void> {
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

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > 350) {
    sendJson(res, 400, { ok: false, error: 'Invalid text for speech' });
    return;
  }

  const cached = audioCache.get(text);
  if (cached) {
    sendJson(res, 200, {
      ok: true,
      configured: true,
      audioBase64: cached,
      mimeType: 'audio/wav',
    });
    return;
  }

  const ttsAi = getTtsGeminiClient();
  if (!ttsAi) {
    sendJson(res, 200, {
      ok: false,
      configured: false,
      error: 'TTS is not configured',
    });
    return;
  }

  try {
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: {
                style: 'Warm, clear, friendly Urdu and English voice assistant',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || '';

    if (!base64Audio) {
      sendJson(res, 502, {
        ok: false,
        configured: true,
        error: 'Empty speech output',
      });
      return;
    }

    if (audioCache.size >= MAX_CACHE_ITEMS) {
      const oldest = audioCache.keys().next().value;
      if (oldest !== undefined) audioCache.delete(oldest);
    }
    audioCache.set(text, base64Audio);

    sendJson(res, 200, {
      ok: true,
      configured: true,
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
    });
  } catch (err) {
    console.error('Gemini TTS error:', err);
    sendJson(res, 502, {
      ok: false,
      configured: true,
      error: 'Could not generate speech audio.',
    });
  }
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  await handleTts(req, res);
}
