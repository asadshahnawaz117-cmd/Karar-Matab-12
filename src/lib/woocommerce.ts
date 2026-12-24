import { ProductItem } from '../data/catalog';

/* ================= CURRENCY ENGINE ================= */
export type CurrencyCode = 'PKR' | 'USD' | 'GBP' | 'AED';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  rateFromPkr: number; // 1 PKR = X currency
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  PKR: { code: 'PKR', symbol: 'Rs.', label: 'PKR (Rs.)', rateFromPkr: 1, decimals: 0 },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', rateFromPkr: 1 / 278, decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', rateFromPkr: 1 / 352, decimals: 2 },
  AED: { code: 'AED', symbol: 'AED ', label: 'AED', rateFromPkr: 1 / 75.7, decimals: 2 },
};

export function formatMoney(amountPkr: number, currency: CurrencyCode = 'PKR'): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.PKR;
  const converted = Math.max(0, Number(amountPkr || 0) * cfg.rateFromPkr);
  if (cfg.decimals === 0) {
    return `${cfg.symbol} ${Math.round(converted).toLocaleString()}`;
  }
  return `${cfg.symbol}${converted.toFixed(cfg.decimals)}`;
}

/* ================= SKU & STOCK INVENTORY ENGINE ================= */
export type StockStatus = 'instock' | 'lowstock' | 'outofstock';

export interface InventoryEntry {
  stockQty: number;
  lowThreshold: number;
  skuOverride?: string;
}

const INVENTORY_STORAGE_KEY = 'karar_woo_inventory_v1';

const CATEGORY_SKU_PREFIX: Record<ProductItem['category'], string> = {
  'Piles & Gut Care': 'PG',
  'Joint & Pain Relief': 'JP',
  "Men's Vitality": 'MV',
  'Immunity & Stamina': 'IS',
  'Pure Raw Herbs': 'RH',
  'Herbal Oils': 'HO',
};

export function deriveProductSku(product: ProductItem, override?: string): string {
  if (override && override.trim()) return override.trim().toUpperCase();
  const prefix = CATEGORY_SKU_PREFIX[product.category] || 'KM';
  const idTail = product.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-4) || '100';
  return `KM-${prefix}-${idTail}`;
}

function defaultStockQtyForProduct(product: ProductItem): number {
  let hash = 0;
  for (let i = 0; i < product.id.length; i++) {
    hash = (hash * 31 + product.id.charCodeAt(i)) % 997;
  }
  // Realistic stock distribution: mostly in stock, a few low-stock urgency items
  if (hash % 11 === 0) return 4;
  if (hash % 7 === 0) return 7;
  return 18 + (hash % 45);
}

export function loadInventoryMap(): Record<string, InventoryEntry> {
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveInventoryMap(map: Record<string, InventoryEntry>): void {
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function getProductInventory(
  product: ProductItem,
  inventoryMap: Record<string, InventoryEntry>
): { qty: number; status: StockStatus; label: string; sku: string; lowThreshold: number } {
  const entry = inventoryMap[product.id];
  const qty = entry ? Math.max(0, Math.round(entry.stockQty)) : defaultStockQtyForProduct(product);
  const lowThreshold = entry ? Math.max(1, entry.lowThreshold) : 8;
  const sku = deriveProductSku(product, entry?.skuOverride);

  if (qty <= 0) {
    return { qty: 0, status: 'outofstock', label: 'Out of Stock', sku, lowThreshold };
  }
  if (qty <= lowThreshold) {
    return { qty, status: 'lowstock', label: `Only ${qty} left`, sku, lowThreshold };
  }
  return { qty, status: 'instock', label: 'In Stock', sku, lowThreshold };
}

/* ================= PRODUCT VARIATIONS (PACK SIZES) ================= */
export interface ProductVariation {
  id: 'standard' | 'duo' | 'course';
  label: string;
  multiplier: number;
  discountPct: number;
  badge?: string;
  skuSuffix: string;
}

export const PRODUCT_VARIATIONS: ProductVariation[] = [
  {
    id: 'standard',
    label: 'Standard Pack',
    multiplier: 1,
    discountPct: 0,
    skuSuffix: '1X',
  },
  {
    id: 'duo',
    label: '2× Value Duo',
    multiplier: 2,
    discountPct: 10,
    badge: 'SAVE 10%',
    skuSuffix: '2X',
  },
  {
    id: 'course',
    label: '3× Full Course',
    multiplier: 3,
    discountPct: 18,
    badge: 'BEST VALUE',
    skuSuffix: '3X',
  },
];

export function computeVariationPrice(basePrice: number, variation: ProductVariation): number {
  const gross = basePrice * variation.multiplier;
  const discounted = gross * (1 - variation.discountPct / 100);
  return Math.max(1, Math.round(discounted));
}

/* ================= COUPONS & PROMOTIONS ENGINE ================= */
export type CouponType = 'percent' | 'fixed' | 'freeship';

export interface WooCoupon {
  code: string;
  type: CouponType;
  value: number; // percent (1-100), fixed PKR, or 0 for freeship
  minSpend: number;
  description: string;
  active: boolean;
  expiryDate?: string; // YYYY-MM-DD
  usageCount: number;
}

const COUPONS_STORAGE_KEY = 'karar_woo_coupons_v1';

export const DEFAULT_COUPONS: WooCoupon[] = [
  {
    code: 'HIKMAT10',
    type: 'percent',
    value: 10,
    minSpend: 0,
    description: '10% off your entire herbal order',
    active: true,
    expiryDate: '2028-12-31',
    usageCount: 42,
  },
  {
    code: 'KARAR15',
    type: 'percent',
    value: 15,
    minSpend: 2000,
    description: '15% off on orders Rs. 2,000+',
    active: true,
    expiryDate: '2028-12-31',
    usageCount: 28,
  },
  {
    code: 'SHIFA250',
    type: 'fixed',
    value: 250,
    minSpend: 1500,
    description: 'Flat Rs. 250 off orders Rs. 1,500+',
    active: true,
    expiryDate: '2028-12-31',
    usageCount: 19,
  },
  {
    code: 'FREESHIP',
    type: 'freeship',
    value: 0,
    minSpend: 0,
    description: 'Free nationwide COD delivery',
    active: true,
    expiryDate: '2028-12-31',
    usageCount: 65,
  },
  {
    code: 'BUNDLE20',
    type: 'percent',
    value: 20,
    minSpend: 4000,
    description: '20% off family orders Rs. 4,000+',
    active: true,
    expiryDate: '2028-12-31',
    usageCount: 11,
  },
];

export function loadCoupons(): WooCoupon[] {
  try {
    const raw = localStorage.getItem(COUPONS_STORAGE_KEY);
    if (!raw) return DEFAULT_COUPONS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_COUPONS;
  } catch {
    return DEFAULT_COUPONS;
  }
}

export function saveCoupons(coupons: WooCoupon[]): void {
  try {
    localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(coupons));
  } catch {
    // ignore storage errors
  }
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: WooCoupon;
  discountAmount: number;
  freeShipping: boolean;
  message: string;
}

export function validateAndApplyCoupon(
  rawCode: string,
  subtotal: number,
  coupons: WooCoupon[]
): CouponValidationResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, discountAmount: 0, freeShipping: false, message: 'Enter a promo code.' };
  }

  const found = coupons.find((c) => c.code.toUpperCase() === code);
  if (!found) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      message: `Coupon "${code}" not found.`,
    };
  }
  if (!found.active) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      message: `Coupon "${code}" is currently inactive.`,
    };
  }
  if (found.expiryDate) {
    const today = new Date().toISOString().slice(0, 10);
    if (found.expiryDate < today) {
      return {
        valid: false,
        discountAmount: 0,
        freeShipping: false,
        message: `Coupon "${code}" has expired.`,
      };
    }
  }
  if (subtotal < found.minSpend) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      message: `Add Rs. ${(found.minSpend - subtotal).toLocaleString()} more to unlock ${code}.`,
    };
  }

  if (found.type === 'freeship') {
    return {
      valid: true,
      coupon: found,
      discountAmount: 0,
      freeShipping: true,
      message: `${code} applied — Free Delivery unlocked!`,
    };
  }

  const discountAmount =
    found.type === 'percent'
      ? Math.round((subtotal * Math.min(100, Math.max(0, found.value))) / 100)
      : Math.min(subtotal, Math.max(0, Math.round(found.value)));

  return {
    valid: true,
    coupon: found,
    discountAmount,
    freeShipping: false,
    message: `${code} applied — You saved Rs. ${discountAmount.toLocaleString()}!`,
  };
}

/* ================= PAYMENT METHODS ================= */
export type PaymentMethodId = 'cod' | 'bank' | 'jazzcash';

export interface PaymentMethodInfo {
  id: PaymentMethodId;
  label: string;
  shortLabel: string;
  subtitle: string;
  instructions: string;
}

export const PAYMENT_METHODS: PaymentMethodInfo[] = [
  {
    id: 'cod',
    label: 'Cash on Delivery (COD)',
    shortLabel: 'COD',
    subtitle: 'Pay cash at your doorstep when your sealed parcel arrives.',
    instructions: 'Inspect your sealed parcel and pay the rider in cash.',
  },
  {
    id: 'bank',
    label: 'Direct Bank Transfer (IBFT)',
    shortLabel: 'Bank Transfer',
    subtitle: 'Meezan Bank · Karar Matab Dispensary (Verify via WhatsApp)',
    instructions:
      'Transfer total after order confirmation and share your reference screenshot on WhatsApp (+92 300 4829104).',
  },
  {
    id: 'jazzcash',
    label: 'JazzCash / EasyPaisa Wallet',
    shortLabel: 'JazzCash / EasyPaisa',
    subtitle: 'Instant mobile wallet payment with order ID reference.',
    instructions:
      'Send payment to Karar Matab order desk wallet after confirming your order and include your Order ID.',
  },
];

/* ================= CUSTOMER PRODUCT REVIEWS ================= */
export interface ProductReview {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  verifiedBuyer: boolean;
  createdAt: string;
}

const REVIEWS_STORAGE_KEY = 'karar_woo_reviews_v1';

export function loadAllReviews(): ProductReview[] {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllReviews(reviews: ProductReview[]): void {
  try {
    localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews.slice(0, 400)));
  } catch {
    // ignore storage errors
  }
}

export function getSeededReviewsForProduct(product: ProductItem): ProductReview[] {
  return [
    {
      id: `seed-${product.id}-1`,
      productId: product.id,
      author: 'Haji Muhammad Arif',
      rating: 5,
      title: 'Authentic classical Unani quality',
      comment: `Ordered ${product.name} for our home in Lahore. Packaging was sealed tightly and potency feels completely pure.`,
      verifiedBuyer: true,
      createdAt: '2026-11-18T10:15:00.000Z',
    },
    {
      id: `seed-${product.id}-2`,
      productId: product.id,
      author: 'Sana Farooq',
      rating: 5,
      title: 'Fast COD delivery & clear dosage',
      comment: `Arrived within 2 days with full usage guide. Very happy with the ${product.category.toLowerCase()} results.`,
      verifiedBuyer: true,
      createdAt: '2026-12-02T14:40:00.000Z',
    },
  ];
}

/* ================= SAVED CUSTOMER ADDRESSES ================= */
export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
  isDefault: boolean;
}

const ADDRESSES_STORAGE_KEY = 'karar_woo_addresses_v1';

export function loadSavedAddresses(): SavedAddress[] {
  try {
    const raw = localStorage.getItem(ADDRESSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedAddresses(list: SavedAddress[]): void {
  try {
    localStorage.setItem(ADDRESSES_STORAGE_KEY, JSON.stringify(list.slice(0, 12)));
  } catch {
    // ignore
  }
}

/* ================= WISHLIST, COMPARE & RECENTLY VIEWED ================= */
export const WISHLIST_STORAGE_KEY = 'karar_woo_wishlist_v1';
export const COMPARE_STORAGE_KEY = 'karar_woo_compare_v1';
export const RECENT_STORAGE_KEY = 'karar_woo_recent_v1';
export const CURRENCY_STORAGE_KEY = 'karar_woo_currency_v1';

export function loadStringList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveStringList(key: string, items: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore
  }
}

/* ================= CSV EXPORT FOR WOOCOMMERCE ADMIN ================= */
export function exportObjectsToCsv(filename: string, rows: Array<Record<string, unknown>>): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] ?? '';
          const escaped = String(val).replace(/"/g, '""');
          return `"${escaped}"`;
        })
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
