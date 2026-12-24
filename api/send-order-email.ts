import type { IncomingMessage, ServerResponse } from 'node:http';
import nodemailer from 'nodemailer';

const OWNER_EMAIL = 'asadshahnawaz117@gmail.com';

interface OrderItemInput {
  name?: unknown;
  quantity?: unknown;
  price?: unknown;
}

interface OrderEmailRequestBody {
  type?: unknown;
  orderId?: unknown;
  customerName?: unknown;
  customerEmail?: unknown;
  phone?: unknown;
  city?: unknown;
  address?: unknown;
  itemsSummary?: unknown;
  itemsCount?: unknown;
  subtotal?: unknown;
  deliveryFee?: unknown;
  totalAmount?: unknown;
  createdAtIso?: unknown;
  receiptPngDataUrl?: unknown;
  items?: unknown;
}

type ApiRes = ServerResponse & {
  status?: (code: number) => ApiRes;
  json?: (payload: unknown) => void;
};

type ApiReq = IncomingMessage & {
  body?: unknown;
  method?: string;
};

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function clampNum(val: unknown, min = 0, max = 5000000): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function extractPngBase64(dataUrl: unknown): string | null {
  if (typeof dataUrl !== 'string' || dataUrl.length > 2_000_000) return null;
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  return match ? match[1] : null;
}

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

async function readJsonBody(req: ApiReq): Promise<OrderEmailRequestBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body as OrderEmailRequestBody;
  }
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 2_500_000) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as OrderEmailRequestBody;
}

export async function handleSendOrderEmail(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  let body: OrderEmailRequestBody;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Invalid request body' });
    return;
  }

  const emailType = body.type === 'order_accepted' ? 'order_accepted' : 'new_order';
  const orderId = clampStr(body.orderId, 80);
  const customerName = clampStr(body.customerName, 120) || 'Valued Patient';
  const customerEmail = clampStr(body.customerEmail, 254);
  const phone = clampStr(body.phone, 30);
  const city = clampStr(body.city, 80);
  const address = clampStr(body.address, 300);
  const itemsSummary = clampStr(body.itemsSummary, 1500);
  const itemsCount = clampNum(body.itemsCount, 1, 500);
  const subtotal = clampNum(body.subtotal, 0, 5000000);
  const deliveryFee = clampNum(body.deliveryFee, 0, 50000);
  const totalAmount = clampNum(body.totalAmount, 0, 5000000);
  const createdAtRaw = clampStr(body.createdAtIso, 60);
  const displayTime = createdAtRaw ? new Date(createdAtRaw).toLocaleString() : new Date().toLocaleString();
  const pngBase64 = extractPngBase64(body.receiptPngDataUrl);

  if (!orderId || !itemsSummary) {
    sendJson(res, 400, { ok: false, error: 'Missing required order details' });
    return;
  }

  const rawItems: OrderItemInput[] = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  const formattedLines =
    rawItems.length > 0
      ? rawItems.map((it) => {
          const name = clampStr(it.name, 160) || 'Herbal Product';
          const qty = clampNum(it.quantity, 1, 99);
          const price = clampNum(it.price, 0, 500000);
          return `${name} x${qty} = Rs. ${(price * qty).toLocaleString()}`;
        })
      : [itemsSummary];

  const isAcceptedNotice = emailType === 'order_accepted';
  if (isAcceptedNotice && !isValidEmail(customerEmail)) {
    sendJson(res, 400, { ok: false, status: 'fallback_ready', error: 'Invalid customer email' });
    return;
  }

  const targetRecipient = isAcceptedNotice ? customerEmail : OWNER_EMAIL;
  const subject = isAcceptedNotice
    ? `Karar Matab Order #${orderId} Accepted!`
    : `New Karar Matab Order #${orderId} - Rs. ${totalAmount.toLocaleString()} (${customerName})`;

  const acceptanceUrdu =
    'Aap ka order accept kar liya gaya hai! Qarare arq aur majoon tayyar ho rahe hain. Agar koi mazeed cheez ya hakeem ki guidance ki zaroorat ho toh batayega.';

  const htmlBody = isAcceptedNotice
    ? `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d6c79c;border-radius:12px;overflow:hidden;background:#ffffff;">
        <div style="background:#064E2B;color:#ffffff;padding:20px 24px;">
          <div style="color:#E5C143;font-size:12px;font-weight:bold;letter-spacing:1px;">KARAR MATAB — PURE HIKMAT</div>
          <h2 style="margin:6px 0 0;font-size:20px;">Order #${escapeHtml(orderId)} Accepted</h2>
        </div>
        <div style="padding:20px 24px;color:#1c1917;font-size:14px;line-height:1.6;">
          <p>Assalam-o-Alaikum <strong>${escapeHtml(customerName)}</strong>,</p>
          <p style="background:#ecfdf5;border:1px solid #a7f3d0;padding:12px 14px;border-radius:8px;color:#064E2B;font-weight:bold;">
            ${escapeHtml(acceptanceUrdu)}
          </p>
          <p><strong>Items:</strong> ${escapeHtml(itemsSummary)}</p>
          <p><strong>Total Cash on Delivery:</strong> Rs. ${totalAmount.toLocaleString()}</p>
          <p style="color:#57534e;font-size:12px;">Helpline / WhatsApp: +92 300 4829104</p>
        </div>
      </div>
    `
    : `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #d6c79c;border-radius:12px;overflow:hidden;background:#ffffff;">
        <div style="background:#064E2B;color:#ffffff;padding:20px 24px;border-bottom:4px solid #E5C143;">
          <div style="color:#E5C143;font-size:11px;font-weight:bold;letter-spacing:1px;">INSTANT ORDER ALERT</div>
          <h2 style="margin:6px 0 0;font-size:21px;">Karar Matab Order #${escapeHtml(orderId)}</h2>
        </div>
        <div style="padding:20px 24px;color:#1c1917;font-size:14px;">
          <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
            <tr><td style="padding:6px 0;color:#57534e;width:150px;"><strong>Customer Name</strong></td><td style="padding:6px 0;">${escapeHtml(customerName)}</td></tr>
            <tr><td style="padding:6px 0;color:#57534e;"><strong>Phone / WhatsApp</strong></td><td style="padding:6px 0;">${escapeHtml(phone || 'Not provided')}</td></tr>
            <tr><td style="padding:6px 0;color:#57534e;"><strong>Customer Email</strong></td><td style="padding:6px 0;">${escapeHtml(customerEmail || 'Not provided')}</td></tr>
            <tr><td style="padding:6px 0;color:#57534e;"><strong>City</strong></td><td style="padding:6px 0;">${escapeHtml(city || 'Not provided')}</td></tr>
            <tr><td style="padding:6px 0;color:#57534e;"><strong>Delivery Address</strong></td><td style="padding:6px 0;">${escapeHtml(address || 'Not provided')}</td></tr>
            <tr><td style="padding:6px 0;color:#57534e;"><strong>Order Time</strong></td><td style="padding:6px 0;">${escapeHtml(displayTime)}</td></tr>
          </table>
          <div style="background:#FAF4DF;border:1px solid #E5CE8B;border-radius:10px;padding:14px 16px;">
            <div style="font-weight:bold;color:#064E2B;margin-bottom:8px;">Ordered Herbal Formulations (${itemsCount})</div>
            <ul style="margin:0;padding-left:18px;line-height:1.7;">
              ${formattedLines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
            </ul>
            <div style="border-top:1px solid #E5CE8B;margin-top:12px;padding-top:10px;font-size:15px;">
              <strong>Total Payable (COD): <span style="color:#064E2B;">Rs. ${totalAmount.toLocaleString()}</span></strong>
              <span style="color:#57534e;font-size:12px;"> (Delivery: ${deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee}`})</span>
            </div>
          </div>
          ${pngBase64 ? `<div style="margin-top:16px;text-align:center;"><img src="cid:karar-receipt" alt="Order Receipt" style="max-width:100%;border-radius:10px;border:1px solid #e7e5e4;" /></div>` : ''}
        </div>
      </div>
    `;

  const textBody = isAcceptedNotice
    ? `Karar Matab Order #${orderId} Accepted!\n\n${acceptanceUrdu}\nItems: ${itemsSummary}\nTotal: Rs. ${totalAmount.toLocaleString()}\nHelpline: +92 300 4829104`
    : [
        `New Karar Matab Order #${orderId}`,
        `Customer: ${customerName}`,
        `Phone: ${phone || 'Not provided'}`,
        `Email: ${customerEmail || 'Not provided'}`,
        `City: ${city}`,
        `Address: ${address}`,
        `Items: ${formattedLines.join(' | ')}`,
        `Subtotal: Rs. ${subtotal.toLocaleString()}`,
        `Delivery: ${deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee}`}`,
        `Total COD: Rs. ${totalAmount.toLocaleString()}`,
        `Time: ${displayTime}`,
      ].join('\n');

  // 1. Priority 1: Direct Gmail SMTP via Nodemailer (< 1s instant delivery with receipt PNG)
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').trim();
  const gmailUser = (process.env.GMAIL_USER || OWNER_EMAIL).trim();
  if (gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      await transporter.sendMail({
        from: `"Karar Matab Orders" <${gmailUser}>`,
        to: targetRecipient,
        replyTo: isAcceptedNotice ? OWNER_EMAIL : isValidEmail(customerEmail) ? customerEmail : undefined,
        subject,
        text: textBody,
        html: htmlBody,
        attachments: pngBase64
          ? [
              {
                filename: `Karar-Matab-Receipt-${orderId}.png`,
                content: Buffer.from(pngBase64, 'base64'),
                cid: 'karar-receipt',
              },
            ]
          : undefined,
      });

      sendJson(res, 200, {
        ok: true,
        status: 'sent',
        provider: 'gmail_smtp',
      });
      return;
    } catch (err) {
      console.error('Gmail SMTP send error:', err);
    }
  }

  // 2. Priority 2: Direct Resend API (< 1s instant delivery)
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Karar Matab Orders <onboarding@resend.dev>',
          to: [targetRecipient],
          reply_to: isAcceptedNotice ? OWNER_EMAIL : isValidEmail(customerEmail) ? customerEmail : undefined,
          subject,
          html: htmlBody,
          text: textBody,
          attachments: pngBase64
            ? [
                {
                  filename: `Karar-Matab-Receipt-${orderId}.png`,
                  content: pngBase64,
                },
              ]
            : undefined,
        }),
      });

      if (resendRes.ok) {
        sendJson(res, 200, {
          ok: true,
          status: 'sent',
          provider: 'resend',
        });
        return;
      }
    } catch (err) {
      console.error('Resend API send error:', err);
    }
  }

  // 3. Server email secrets not configured yet -> let browser run client FormSubmit relay directly
  sendJson(res, 200, {
    ok: false,
    configured: false,
    status: 'use_client_relay',
    provider: 'none',
    providerMessage: 'No server SMTP or Resend key configured; using client relay.',
  });
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  await handleSendOrderEmail(req, res);
}
