export const OWNER_NOTIFICATION_EMAIL = 'asadshahnawaz117@gmail.com';

export interface OrderReceiptLineItem {
  name: string;
  quantity: number;
  price: number;
}

export interface OrderEmailPayload {
  orderId: string;
  customerName: string;
  customerEmail?: string;
  phone: string;
  city: string;
  address: string;
  itemsSummary: string;
  itemsCount: number;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  createdAtIso: string;
  items?: OrderReceiptLineItem[];
}

export type EmailDispatchStatus =
  | 'sending'
  | 'sent'
  | 'needs_activation'
  | 'fallback_ready';

export interface EmailDispatchResult {
  status: Exclude<EmailDispatchStatus, 'sending'>;
  providerMessage?: string;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const words = text.trim().split(/\s+/);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        const remaining = [line, ...words.slice(i + 1)].join(' ');
        const truncated =
          remaining.length > 48 ? `${remaining.slice(0, 45)}...` : remaining;
        ctx.fillText(truncated, x, currentY);
        return currentY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

/**
 * Generates a branded Karar Matab digital order receipt PNG data URL via Canvas.
 */
export function generateOrderReceiptPng(payload: OrderEmailPayload): string {
  if (typeof document === 'undefined') return '';

  const lineItems: OrderReceiptLineItem[] =
    payload.items && payload.items.length > 0
      ? payload.items
      : [
          {
            name: payload.itemsSummary,
            quantity: payload.itemsCount || 1,
            price: payload.subtotal || payload.totalAmount,
          },
        ];

  const width = 760;
  const baseHeight = 620 + Math.min(lineItems.length, 8) * 44;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = baseHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm parchment background
  ctx.fillStyle = '#FAF4DF';
  ctx.fillRect(0, 0, width, baseHeight);

  // Outer card
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#D6C79C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(24, 24, width - 48, baseHeight - 48, 18);
  ctx.fill();
  ctx.stroke();

  // Header band
  ctx.fillStyle = '#064E2B';
  ctx.beginPath();
  ctx.roundRect(24, 24, width - 48, 126, [18, 18, 0, 0]);
  ctx.fill();

  // Gold accent bar
  ctx.fillStyle = '#E5C143';
  ctx.fillRect(24, 146, width - 48, 5);

  // Brand Title
  ctx.fillStyle = '#E5C143';
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.fillText('OFFICIAL DIGITAL ORDER RECEIPT', 52, 60);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px Georgia, serif';
  ctx.fillText('Karar Matab — Pure Hikmat', 52, 98);

  ctx.fillStyle = '#DCEEE1';
  ctx.font = '500 13px Inter, system-ui, sans-serif';
  ctx.fillText('Authentic Unani Formulations · Cash on Delivery', 52, 124);

  // Order ID Pill on top right
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(width - 244, 54, 192, 62, 12);
  ctx.fill();

  ctx.fillStyle = '#E5C143';
  ctx.font = '700 11px Inter, system-ui, sans-serif';
  ctx.fillText('ORDER REFERENCE', width - 228, 76);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 16px monospace';
  ctx.fillText(`#${payload.orderId}`, width - 228, 100);

  // Customer info box
  let y = 178;
  ctx.fillStyle = '#F6F4EF';
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(48, y, width - 96, 152, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#064E2B';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.fillText('PATIENT & DELIVERY DETAILS', 68, y + 26);

  ctx.fillStyle = '#1C1917';
  ctx.font = '700 15px Inter, system-ui, sans-serif';
  ctx.fillText(payload.customerName || 'Valued Patient', 68, y + 52);

  ctx.fillStyle = '#44403C';
  ctx.font = '500 13px Inter, system-ui, sans-serif';
  ctx.fillText(`Phone / WhatsApp: ${payload.phone}`, 68, y + 76);
  if (payload.customerEmail) {
    ctx.fillText(`Email: ${payload.customerEmail}`, 390, y + 76);
  }
  ctx.fillText(`City: ${payload.city}`, 68, y + 98);
  ctx.fillText(
    `Date: ${new Date(payload.createdAtIso).toLocaleString()}`,
    390,
    y + 98
  );
  wrapCanvasText(
    ctx,
    `Address: ${payload.address}`,
    68,
    y + 122,
    width - 136,
    18,
    2
  );

  // Items header
  y += 176;
  ctx.fillStyle = '#064E2B';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.fillText('HERBAL FORMULATION', 52, y);
  ctx.fillText('QTY', width - 230, y);
  ctx.fillText('AMOUNT', width - 130, y);

  y += 10;
  ctx.strokeStyle = '#D6D3D1';
  ctx.beginPath();
  ctx.moveTo(48, y);
  ctx.lineTo(width - 48, y);
  ctx.stroke();

  y += 26;
  lineItems.slice(0, 8).forEach((item) => {
    const lineTotal =
      payload.items && payload.items.length > 0
        ? item.price * item.quantity
        : item.price;

    ctx.fillStyle = '#1C1917';
    ctx.font = '600 14px Inter, system-ui, sans-serif';
    const label =
      item.name.length > 44 ? `${item.name.slice(0, 41)}...` : item.name;
    ctx.fillText(label, 52, y);

    ctx.fillStyle = '#57534E';
    ctx.font = '600 14px Inter, system-ui, sans-serif';
    ctx.fillText(`x${item.quantity}`, width - 226, y);

    ctx.fillStyle = '#064E2B';
    ctx.font = '700 14px Inter, system-ui, sans-serif';
    ctx.fillText(`Rs. ${lineTotal.toLocaleString()}`, width - 140, y);

    y += 14;
    ctx.strokeStyle = '#F5F5F4';
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(width - 48, y);
    ctx.stroke();
    y += 26;
  });

  // Totals section
  y += 8;
  ctx.fillStyle = '#FAF4DF';
  ctx.strokeStyle = '#E5CE8B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(48, y, width - 96, 108, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#57534E';
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText('Subtotal', 68, y + 30);
  ctx.fillText(`Rs. ${payload.subtotal.toLocaleString()}`, width - 150, y + 30);

  ctx.fillText('Nationwide Delivery', 68, y + 54);
  ctx.fillText(
    payload.deliveryFee === 0 ? 'FREE' : `Rs. ${payload.deliveryFee}`,
    width - 150,
    y + 54
  );

  ctx.fillStyle = '#064E2B';
  ctx.font = '800 18px Inter, system-ui, sans-serif';
  ctx.fillText('Total Payable (COD)', 68, y + 86);
  ctx.fillText(
    `Rs. ${payload.totalAmount.toLocaleString()}`,
    width - 165,
    y + 86
  );

  // Footer note & verified badge
  const footerY = baseHeight - 62;
  ctx.fillStyle = '#064E2B';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.fillText(
    `Dispatched to Owner Email: ${OWNER_NOTIFICATION_EMAIL} · Helpline: +92 300 4829104`,
    52,
    footerY
  );

  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.roundRect(width - 210, footerY - 22, 162, 30, 8);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 11px Inter, system-ui, sans-serif';
  ctx.fillText('VERIFIED COD RECEIPT', width - 196, footerY - 3);

  return canvas.toDataURL('image/png');
}

export function buildOwnerGmailMailtoUrl(payload: OrderEmailPayload): string {
  const subject = `New Karar Matab Order #${payload.orderId} - Rs. ${payload.totalAmount.toLocaleString()} (${payload.customerName})`;
  const body = [
    `Assalam-o-Alaikum Asad Shahnawaz,`,
    ``,
    `A new order has been placed on Karar Matab — Pure Hikmat:`,
    `Order ID: #${payload.orderId}`,
    `Customer Name: ${payload.customerName}`,
    `Phone / WhatsApp: ${payload.phone}`,
    payload.customerEmail ? `Customer Email: ${payload.customerEmail}` : null,
    `City: ${payload.city}`,
    `Delivery Address: ${payload.address}`,
    ``,
    `Ordered Items:`,
    payload.itemsSummary,
    ``,
    `Subtotal: Rs. ${payload.subtotal.toLocaleString()}`,
    `Delivery: ${payload.deliveryFee === 0 ? 'FREE' : `Rs. ${payload.deliveryFee}`}`,
    `Total Payable (COD): Rs. ${payload.totalAmount.toLocaleString()}`,
    `Order Time: ${new Date(payload.createdAtIso).toLocaleString()}`,
  ]
    .filter(Boolean)
    .join('\n');

  return `mailto:${OWNER_NOTIFICATION_EMAIL}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

/**
 * Sends an order notification email to the owner's email (asadshahnawaz117@gmail.com).
 * Tries /api/send-order-email first (instant <1s Gmail SMTP / Resend + server relay),
 * then falls back cleanly to direct FormSubmit AJAX if needed.
 */
export async function sendOrderEmailToOwner(
  payload: OrderEmailPayload,
  receiptPngDataUrl?: string
): Promise<EmailDispatchResult> {
  const itemizedLines =
    payload.items && payload.items.length > 0
      ? payload.items
          .map(
            (item) =>
              `${item.name} x${item.quantity} = Rs. ${(
                item.price * item.quantity
              ).toLocaleString()}`
          )
          .join(' | ')
      : payload.itemsSummary;

  try {
    const apiRes = await fetch('/api/send-order-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        type: 'new_order',
        ...payload,
        receiptPngDataUrl,
      }),
    });

    if (apiRes.ok) {
      const apiJson = (await apiRes.json().catch(() => ({}))) as {
        status?: EmailDispatchResult['status'];
        providerMessage?: string;
      };
      if (apiJson.status === 'sent' || apiJson.status === 'needs_activation') {
        return {
          status: apiJson.status,
          providerMessage: apiJson.providerMessage,
        };
      }
    }
  } catch {
    // fallback directly below if /api route is unavailable
  }

  const plainMessage = [
    `Order ID: #${payload.orderId}`,
    `Customer: ${payload.customerName}`,
    `Phone / WhatsApp: ${payload.phone}`,
    `Email: ${payload.customerEmail || 'Not provided'}`,
    `City: ${payload.city}`,
    `Address: ${payload.address}`,
    `Items: ${itemizedLines}`,
    `Total Payable (COD): Rs. ${payload.totalAmount.toLocaleString()}`,
    `Time: ${new Date(payload.createdAtIso).toLocaleString()}`,
  ].join('\n');

  const validCustomerEmail =
    payload.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.customerEmail)
      ? payload.customerEmail
      : undefined;

  const body = {
    name: payload.customerName,
    email: validCustomerEmail || OWNER_NOTIFICATION_EMAIL,
    message: plainMessage,
    _subject: `New Karar Matab Order #${payload.orderId} - Rs. ${payload.totalAmount.toLocaleString()} (${payload.customerName})`,
    _template: 'table',
    _captcha: 'false',
    ...(validCustomerEmail ? { _replyto: validCustomerEmail } : {}),
    'Order ID': `#${payload.orderId}`,
    'Customer Name': payload.customerName,
    'Customer Phone / WhatsApp': payload.phone,
    'Customer Email': payload.customerEmail || 'Not provided',
    'City': payload.city,
    'Complete Delivery Address': payload.address,
    'Ordered Items': itemizedLines,
    'Total Items Count': String(payload.itemsCount),
    'Subtotal': `Rs. ${payload.subtotal.toLocaleString()}`,
    'Delivery Fee': payload.deliveryFee === 0 ? 'FREE' : `Rs. ${payload.deliveryFee}`,
    'Total Payable (Cash on Delivery)': `Rs. ${payload.totalAmount.toLocaleString()}`,
    'Order Timestamp': new Date(payload.createdAtIso).toLocaleString(),
  };

  try {
    const response = await fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(OWNER_NOTIFICATION_EMAIL)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      }
    );

    const json = (await response.json().catch(() => ({}))) as {
      success?: boolean | string;
      message?: string;
    };

    const msg = String(json.message || '');
    if (
      msg.toLowerCase().includes('activate') ||
      msg.toLowerCase().includes('confirm')
    ) {
      return { status: 'needs_activation', providerMessage: msg };
    }

    if (response.ok && (json.success === true || json.success === 'true')) {
      return { status: 'sent', providerMessage: msg };
    }

    return { status: 'fallback_ready', providerMessage: msg };
  } catch (err) {
    console.warn('Order email AJAX dispatch failed, fallback available:', err);
    return { status: 'fallback_ready' };
  }
}

/**
 * Notifies a customer via email when the admin accepts/confirms their order in BackendSection.
 */
export async function sendOrderAcceptedEmailToCustomer(order: {
  orderId: string;
  customerName: string;
  customerEmail?: string;
  itemsSummary: string;
  totalAmount: number;
}): Promise<EmailDispatchResult> {
  if (!order.customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.customerEmail)) {
    return { status: 'fallback_ready', providerMessage: 'No customer email' };
  }

  const acceptanceMessage =
    'Aap ka order accept kar liya gaya hai! Qarare arq aur majoon tayyar ho rahe hain. Agar koi mazeed cheez ya hakeem ki guidance ki zaroorat ho toh batayega.';

  try {
    const apiRes = await fetch('/api/send-order-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        type: 'order_accepted',
        orderId: order.orderId,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        itemsSummary: order.itemsSummary,
        itemsCount: 1,
        subtotal: order.totalAmount,
        deliveryFee: 0,
        totalAmount: order.totalAmount,
      }),
    });

    if (apiRes.ok) {
      const apiJson = (await apiRes.json().catch(() => ({}))) as {
        status?: EmailDispatchResult['status'];
        providerMessage?: string;
      };
      if (apiJson.status === 'sent' || apiJson.status === 'needs_activation') {
        return {
          status: apiJson.status,
          providerMessage: apiJson.providerMessage,
        };
      }
    }
  } catch {
    // fallback below
  }

  try {
    const response = await fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(order.customerEmail)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: 'Karar Matab — Pure Hikmat',
          email: OWNER_NOTIFICATION_EMAIL,
          message: acceptanceMessage,
          _subject: `Karar Matab Order #${order.orderId} Accepted!`,
          _template: 'table',
          _captcha: 'false',
          _replyto: OWNER_NOTIFICATION_EMAIL,
          'Order ID': `#${order.orderId}`,
          'Patient / Customer': order.customerName,
          'Status': 'Accepted & Preparing Herbal Parcel',
          'Ordered Items': order.itemsSummary,
          'Total COD': `Rs. ${order.totalAmount.toLocaleString()}`,
          'Message from Karar Matab': acceptanceMessage,
          'Clinic Helpline': '+92 300 4829104',
        }),
      }
    );

    const json = (await response.json().catch(() => ({}))) as {
      success?: boolean | string;
      message?: string;
    };
    const msg = String(json.message || '');
    if (msg.toLowerCase().includes('activate') || msg.toLowerCase().includes('confirm')) {
      return { status: 'needs_activation', providerMessage: msg };
    }
    if (response.ok && (json.success === true || json.success === 'true')) {
      return { status: 'sent', providerMessage: msg };
    }
    return { status: 'fallback_ready', providerMessage: msg };
  } catch {
    return { status: 'fallback_ready' };
  }
}
