import type { IncomingMessage, ServerResponse } from 'node:http';
import { Type } from '@google/genai';
import { getGeminiClient } from './gemini-client.ts';
import { verifyAdminBearerToken } from './admin-auth.ts';

type ApiRes = ServerResponse & {
  status?: (code: number) => ApiRes;
  json?: (payload: unknown) => void;
};

type ApiReq = IncomingMessage & {
  body?: unknown;
  method?: string;
  headers: IncomingMessage['headers'];
};

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const VALID_CATEGORIES = [
  'Piles & Gut Care',
  'Joint & Pain Relief',
  "Men's Vitality",
  'Immunity & Stamina',
  'Pure Raw Herbs',
  'Herbal Oils',
];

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
    if (totalBytes > 4_000_000) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export async function handleAnalyzeProductImage(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  if (!verifyAdminBearerToken(req)) {
    sendJson(res, 401, {
      ok: false,
      error: 'Admin session expired or unauthorized. Dobara password darj karein.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Invalid request payload' });
    return;
  }

  const rawData = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
  const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

  if (!ALLOWED_IMAGE_MIMES.has(normalizedMime)) {
    sendJson(res, 400, {
      ok: false,
      error: 'Unsupported image format. Please use JPG, PNG, or WebP.',
    });
    return;
  }

  const cleanBase64 = rawData.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  if (!cleanBase64 || cleanBase64.length > 3_500_000 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    sendJson(res, 400, {
      ok: false,
      error: 'Invalid or oversized image data.',
    });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    sendJson(res, 200, {
      ok: false,
      configured: false,
      error: 'Automatic image label recognition is not configured on this server yet.',
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: normalizedMime,
              data: cleanBase64,
            },
          },
          {
            text:
              'Look carefully at this herbal product, medicine bottle, jar, packet, or raw herb photo. ' +
              'Extract the exact product or herb name shown on the label or visually recognizable in the photo, ' +
              'pick the best matching category from the allowed list, read any weight/pack size visible, ' +
              'and write one short clear description.',
          },
        ],
      },
      config: {
        systemInstruction:
          'You identify Unani herbal remedies, oils, syrups, powders, capsules, and medicinal herbs from photos. ' +
          `Always choose category strictly from: ${VALID_CATEGORIES.join(', ')}. Keep name concise and accurate.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: {
              type: Type.STRING,
              description: 'Concise herbal product or medicine name read from the label or image.',
            },
            category: {
              type: Type.STRING,
              description: `One of: ${VALID_CATEGORIES.join(', ')}`,
            },
            weight: {
              type: Type.STRING,
              description: 'Visible pack size or weight such as 100g, 60 Capsules, 120ml, or Standard Pack.',
            },
            description: {
              type: Type.STRING,
              description: 'Short 1-sentence traditional herbal product description.',
            },
          },
          required: ['name', 'category', 'weight', 'description'],
        },
      },
    });

    const jsonStr = (response.text || '{}').trim();
    const parsed = JSON.parse(jsonStr) as {
      name?: string;
      category?: string;
      weight?: string;
      description?: string;
    };

    const safeCategory = VALID_CATEGORIES.includes(parsed.category || '')
      ? (parsed.category as string)
      : 'Pure Raw Herbs';

    sendJson(res, 200, {
      ok: true,
      configured: true,
      result: {
        name: (parsed.name || '').trim().slice(0, 80),
        category: safeCategory,
        weight: (parsed.weight || 'Standard Pack').trim().slice(0, 40),
        description: (parsed.description || '').trim().slice(0, 220),
      },
    });
  } catch (err) {
    console.error('Gemini product image analysis error:', err);
    sendJson(res, 502, {
      ok: false,
      configured: true,
      error: 'Could not read the product image right now. Please enter the product name manually.',
    });
  }
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  await handleAnalyzeProductImage(req, res);
}
