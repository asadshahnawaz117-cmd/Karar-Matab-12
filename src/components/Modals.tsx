import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  ShoppingBag,
  Calendar,
  Clock,
  MessageCircle,
  Copy,
  Check,
  Leaf,
  Bell,
  BookOpen,
  Star,
  Mail,
  Send,
  Download,
  ExternalLink,
  Sparkles,
  TicketPercent,
  Heart,
  GitCompareArrows,
  Truck,
  CreditCard,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  ProductItem,
  BasketPreset,
  UpcomingProduct,
  BLOG_ARTICLES,
} from '../data/catalog';
import { OrderRecord, saveGuestOrderRecord } from '../lib/db';
import {
  OWNER_NOTIFICATION_EMAIL,
  EmailDispatchStatus,
  OrderEmailPayload,
  buildOwnerGmailMailtoUrl,
  generateOrderReceiptPng,
  sendOrderEmailToOwner,
} from '../lib/email';
import { AnimatedCheckmark, EASE_PRO, SPRING_BOUNCY } from './MotionPrimitives';
import { FrostRevealImage } from './FrostRevealImage';
import {
  CurrencyCode,
  DEFAULT_COUPONS,
  InventoryEntry,
  PAYMENT_METHODS,
  PRODUCT_VARIATIONS,
  PaymentMethodId,
  ProductReview,
  ProductVariation,
  SavedAddress,
  WooCoupon,
  computeVariationPrice,
  formatMoney,
  getProductInventory,
  getSeededReviewsForProduct,
  validateAndApplyCoupon,
} from '../lib/woocommerce';

export interface CartEntry {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  meta?: string;
}

/* ---------------- 1. CART & COD CHECKOUT DRAWER ---------------- */
interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartEntry[];
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOpenWhatsApp: () => void;
  isSignedIn?: boolean;
  userEmail?: string | null;
  savedOrders?: OrderRecord[];
  onSignIn?: () => void;
  onPlaceOrder?: (payload: {
    customerName: string;
    customerEmail?: string;
    phone: string;
    city: string;
    address: string;
    itemsSummary: string;
    itemsCount: number;
    totalAmount: number;
  }) => Promise<string | null>;
  // WooCommerce enhancements (optional with clean defaults)
  allProducts?: ProductItem[];
  onQuickAddProduct?: (product: ProductItem, qty?: number) => void;
  coupons?: WooCoupon[];
  pendingCouponCode?: string | null;
  onClearPendingCoupon?: () => void;
  freeDeliveryThreshold?: number;
  savedAddresses?: SavedAddress[];
  currency?: CurrencyCode;
  onDecrementStock?: (cartItems: CartEntry[]) => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenWhatsApp,
  isSignedIn = false,
  userEmail = null,
  savedOrders = [],
  onSignIn,
  onPlaceOrder,
  allProducts = [],
  onQuickAddProduct,
  coupons = DEFAULT_COUPONS,
  pendingCouponCode = null,
  onClearPendingCoupon,
  freeDeliveryThreshold = 2000,
  savedAddresses = [],
  currency = 'PKR',
  onDecrementStock,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [customer, setCustomer] = useState({
    name: '',
    email: userEmail || '',
    phone: '',
    city: '',
    address: '',
    orderNotes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('cod');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [emailStatus, setEmailStatus] = useState<EmailDispatchStatus>('sending');
  const [receiptImageUrl, setReceiptImageUrl] = useState('');
  const [confirmedPayload, setConfirmedPayload] = useState<OrderEmailPayload | null>(null);

  React.useEffect(() => {
    if (userEmail && !customer.email) {
      setCustomer((prev) => ({ ...prev, email: userEmail }));
    }
  }, [userEmail]);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Apply coupon forwarded from My Account modal
  React.useEffect(() => {
    if (open && pendingCouponCode) {
      setCouponInput(pendingCouponCode);
      const res = validateAndApplyCoupon(pendingCouponCode, subtotal, coupons);
      if (res.valid) {
        setAppliedCouponCode(pendingCouponCode.toUpperCase());
        setCouponFeedback({ ok: true, msg: res.message });
      } else {
        setCouponFeedback({ ok: false, msg: res.message });
      }
      onClearPendingCoupon?.();
    }
  }, [open, pendingCouponCode, subtotal, coupons, onClearPendingCoupon]);

  const couponEval = React.useMemo(() => {
    if (!appliedCouponCode) return { valid: false, discountAmount: 0, freeShipping: false, message: '' };
    return validateAndApplyCoupon(appliedCouponCode, subtotal, coupons);
  }, [appliedCouponCode, subtotal, coupons]);

  const discountAmount = couponEval.valid ? couponEval.discountAmount : 0;
  const threshold = Math.max(500, freeDeliveryThreshold || 2000);
  const effectiveSubtotal = Math.max(0, subtotal - discountAmount);
  const deliveryFee =
    subtotal === 0 || subtotal >= threshold || couponEval.freeShipping ? 0 : 200;
  const total = effectiveSubtotal + deliveryFee;
  const freeShipPct = Math.min(100, Math.round((subtotal / threshold) * 100));

  const crossSellProducts = React.useMemo(() => {
    if (!allProducts.length) return [];
    const inCartIds = new Set(items.map((i) => i.id.split('__')[0]));
    return allProducts.filter((p) => !inCartIds.has(p.id)).slice(0, 3);
  }, [allProducts, items]);

  const handleApplyCoupon = (raw?: string) => {
    const codeToTry = (raw ?? couponInput).trim().toUpperCase();
    const res = validateAndApplyCoupon(codeToTry, subtotal, coupons);
    if (res.valid) {
      setAppliedCouponCode(codeToTry);
      setCouponInput(codeToTry);
      setCouponFeedback({ ok: true, msg: res.message });
    } else {
      setCouponFeedback({ ok: false, msg: res.message });
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setCouponInput('');
    setCouponFeedback(null);
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const baseSummary = items.map((i) => `${i.name}${i.meta ? ` (${i.meta})` : ''} x${i.quantity}`).join(', ');
      const payLabel = PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.shortLabel || 'COD';
      const metaBits = [
        `Pay: ${payLabel}`,
        couponEval.valid && appliedCouponCode ? `Coupon: ${appliedCouponCode} (-Rs.${discountAmount})` : '',
        customer.orderNotes.trim() ? `Note: ${customer.orderNotes.trim()}` : '',
      ].filter(Boolean);
      const itemsSummary = `${baseSummary}${metaBits.length ? ` | ${metaBits.join(' | ')}` : ''}`.slice(0, 1180);
      const itemsCount = items.reduce((s, i) => s + i.quantity, 0);
      const cleanEmail = customer.email.trim();
      let finalOrderId = `KM-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

      if (onPlaceOrder) {
        try {
          const persistedId = await onPlaceOrder({
            customerName: customer.name.trim(),
            customerEmail: cleanEmail || undefined,
            phone: customer.phone.trim(),
            city: customer.city.trim(),
            address: customer.address.trim(),
            itemsSummary,
            itemsCount,
            totalAmount: total,
          });
          if (persistedId) {
            finalOrderId = persistedId;
          }
        } catch (orderErr) {
          console.warn('Cloud order save fallback to local order record:', orderErr);
          finalOrderId = saveGuestOrderRecord({
            customerName: customer.name.trim(),
            customerEmail: cleanEmail || undefined,
            phone: customer.phone.trim(),
            city: customer.city.trim(),
            address: customer.address.trim(),
            itemsSummary,
            itemsCount,
            totalAmount: total,
          });
        }
      }

      onDecrementStock?.(items);

      const payload: OrderEmailPayload = {
        orderId: finalOrderId,
        customerName: customer.name.trim(),
        customerEmail: cleanEmail || undefined,
        phone: customer.phone.trim(),
        city: customer.city.trim(),
        address: customer.address.trim(),
        itemsSummary,
        itemsCount,
        subtotal,
        deliveryFee,
        totalAmount: total,
        createdAtIso: new Date().toISOString(),
        items: items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          price: i.price,
        })),
      };

      const pngUrl = generateOrderReceiptPng(payload);
      setReceiptImageUrl(pngUrl);
      setConfirmedPayload(payload);
      setEmailStatus('sending');
      setStep('confirmed');
      onClearCart();
      setAppliedCouponCode(null);
      setCouponInput('');
      setCouponFeedback(null);

      void sendOrderEmailToOwner(payload, pngUrl)
        .then((res) => {
          setEmailStatus(res.status);
        })
        .catch(() => {
          setEmailStatus('fallback_ready');
        });
    } catch (err) {
      console.warn('Order confirmation fallback:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('cart');
    onClose();
  };

  const mailtoUrl = confirmedPayload ? buildOwnerGmailMailtoUrl(confirmedPayload) : '#';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Cart"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
          >
            <div className="px-5 py-4 bg-[#064E2B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#E5C143]" />
                <h2 className="text-base font-bold">
                  {step === 'cart' && `Your Herbal Cart (${items.reduce((s, i) => s + i.quantity, 0)})`}
                  {step === 'checkout' && 'Cash on Delivery Checkout'}
                  {step === 'confirmed' && 'Order Confirmed & Receipt Sent'}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Close cart"
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {step === 'confirmed' && confirmedPayload ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: EASE_PRO }}
                  className="py-2 text-center space-y-4"
                >
                  {/* Animated Email Dispatch Pipeline */}
                  <div className="p-3.5 rounded-2xl bg-[#064E2B] text-white shadow-md overflow-hidden relative">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <div className="flex items-center gap-1.5 bg-white/15 px-2.5 py-1.5 rounded-lg shrink-0">
                        <AnimatedCheckmark className="w-4 h-4 text-[#E5C143]" />
                        <span>#{confirmedPayload.orderId}</span>
                      </div>

                      {/* Animated Flying Envelope Beam */}
                      <div className="flex-1 relative h-6 flex items-center justify-center px-1">
                        <div className="w-full h-[2px] bg-white/20 rounded-full overflow-hidden relative">
                          <motion.div
                            initial={{ x: '-100%' }}
                            animate={{ x: emailStatus === 'sending' ? ['-100%', '100%'] : '0%' }}
                            transition={
                              emailStatus === 'sending'
                                ? { repeat: Infinity, duration: 1.1, ease: 'linear' }
                                : { duration: 0.45, ease: EASE_PRO }
                            }
                            className="h-full w-full bg-[#E5C143]"
                          />
                        </div>
                        <motion.div
                          initial={{ x: -24, scale: 0.8 }}
                          animate={
                            emailStatus === 'sending'
                              ? { x: [-20, 20], scale: [0.95, 1.08, 0.95] }
                              : { x: 0, scale: 1 }
                          }
                          transition={
                            emailStatus === 'sending'
                              ? { repeat: Infinity, duration: 1.1, ease: 'easeInOut' }
                              : { type: 'spring', stiffness: 360, damping: 24 }
                          }
                          className="absolute bg-[#E5C143] text-[#064E2B] p-1 rounded-full shadow-sm"
                        >
                          <Send className="w-3 h-3" />
                        </motion.div>
                      </div>

                      <div className="flex items-center gap-1.5 bg-white/15 px-2.5 py-1.5 rounded-lg max-w-[155px] truncate">
                        <Mail className="w-3.5 h-3.5 text-[#E5C143] shrink-0" />
                        <span className="truncate">{OWNER_NOTIFICATION_EMAIL}</span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-100">
                      <Sparkles className="w-3.5 h-3.5 text-[#E5C143]" />
                      <span>
                        {emailStatus === 'sending' && 'Dispatching order alert & digital receipt to email...'}
                        {emailStatus === 'sent' && `Email alert delivered to ${OWNER_NOTIFICATION_EMAIL}!`}
                        {emailStatus === 'needs_activation' && '1-time inbox verification sent — check Gmail to activate!'}
                        {emailStatus === 'fallback_ready' && 'Order saved — tap Gmail button below if offline!'}
                      </span>
                    </div>
                  </div>

                  {/* Animated Emerging Digital Receipt Card */}
                  <div className="relative pt-1">
                    <div
                      aria-hidden="true"
                      className="mx-3 h-3 rounded-full bg-[#04361D] shadow-inner border border-[#064E2B]/40"
                    />
                    <motion.div
                      initial={{ y: -26, opacity: 0, scaleY: 0.88 }}
                      animate={{ y: 0, opacity: 1, scaleY: 1 }}
                      transition={{ duration: 0.62, delay: 0.12, ease: EASE_PRO }}
                      style={{ transformOrigin: 'top center' }}
                      className="-mt-1.5 mx-1 rounded-b-2xl border border-t-0 border-[#E5CE8B] bg-[#FAF4DF] p-2.5 shadow-lg relative overflow-hidden"
                    >
                      {receiptImageUrl ? (
                        <img
                          src={receiptImageUrl}
                          alt={`Order Receipt #${confirmedPayload.orderId}`}
                          className="w-full rounded-xl border border-stone-200 shadow-xs bg-white"
                        />
                      ) : null}

                      {/* Stamped Verified Seal */}
                      <motion.div
                        initial={{ scale: 1.8, opacity: 0, rotate: -18 }}
                        animate={{ scale: 1, opacity: 1, rotate: -7 }}
                        transition={{
                          delay: 0.48,
                          type: 'spring',
                          stiffness: 320,
                          damping: 20,
                        }}
                        className="absolute top-5 right-5 px-2.5 py-1 rounded-md border-2 border-[#16A34A] bg-white/95 text-[#064E2B] text-[10px] font-black uppercase tracking-wider shadow-md pointer-events-none"
                      >
                        Receipt Dispatched
                      </motion.div>
                    </motion.div>
                  </div>

                  {/* Activation / Fallback Guidance Banner */}
                  {emailStatus === 'needs_activation' && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-left text-xs text-amber-950 space-y-1">
                      <p className="font-bold text-amber-900">
                        Gmail Inbox / Spam Check Karein (1-Time Activation)
                      </p>
                      <p className="leading-relaxed">
                        <span className="font-semibold">{OWNER_NOTIFICATION_EMAIL}</span> par FormSubmit ki verification email bheji gayi hai (Spam/Promotions bhi check karein). Ek dafa &ldquo;Activate Form&rdquo; dabane ke baad har naya order foran Gmail mein aayega!
                      </p>
                    </div>
                  )}

                  {emailStatus === 'fallback_ready' && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-left text-xs text-amber-950 space-y-1">
                      <p className="font-bold text-amber-900">Direct Gmail Backup Ready</p>
                      <p className="leading-relaxed">
                        Aap ka order save ho chuka hai. Agar email browser block kar raha ho toh neeche &ldquo;Send via Gmail App&rdquo; par click karke foran bhej dein.
                      </p>
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-left text-xs text-emerald-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-[#064E2B]">
                      <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                      <span>Karar Matab Acceptance Notice</span>
                    </div>
                    <p className="text-stone-700 leading-normal">
                      &ldquo;Aap ka order accept kar liya gaya hai! Qarare arq aur majoon tayyar ho rahe hain. Agar koi mazeed cheez ya hakeem ki guidance ki zaroorat ho toh batayega.&rdquo;
                    </p>
                  </div>

                  {/* Action Buttons: Download Receipt Image & Gmail Backup */}
                  <div className="grid grid-cols-2 gap-2">
                    {receiptImageUrl && (
                      <a
                        href={receiptImageUrl}
                        download={`Karar-Matab-Receipt-${confirmedPayload.orderId}.png`}
                        className="anim-button-cycle py-2.5 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save Receipt PNG</span>
                      </a>
                    )}
                    <a
                      href={mailtoUrl}
                      className="anim-button-cycle py-2.5 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Send via Gmail</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={resetAndClose}
                    className="anim-button-cycle w-full py-3 rounded-xl border font-bold text-sm shadow-md transition-all cursor-pointer"
                  >
                    Continue Browsing Remedies
                  </motion.button>
                </motion.div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#FAF4DF] text-[#064E2B] flex items-center justify-center">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-stone-900">Your herbal basket is empty</h3>
              <p className="text-sm text-stone-500 max-w-xs mx-auto">
                Add bestselling formulations, Today&apos;s Deals, or build a custom 3-item herbal basket to save 30%.
              </p>
              <button
                type="button"
                onClick={resetAndClose}
                className="anim-button-cycle inline-flex px-5 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer"
              >
                Browse Herbal Store
              </button>

              {isSignedIn && savedOrders.length > 0 && (
                <div className="pt-6 text-left border-t border-stone-200 space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#064E2B]">
                    Your Recent Orders
                  </p>
                  {savedOrders.slice(0, 3).map((ord) => (
                    <div
                      key={ord.orderId}
                      className="p-3 rounded-xl border border-stone-200 bg-stone-50 text-xs space-y-1"
                    >
                      <div className="flex justify-between font-bold text-stone-900">
                        <span>#{ord.orderId}</span>
                        <span className="text-[#064E2B] tabular-nums">
                          Rs. {ord.totalAmount.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-stone-600 line-clamp-2">{ord.itemsSummary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-3.5">
              {/* WooCommerce Free Shipping Progress Bar */}
              <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF4DF] border border-[#E5CE8B] text-xs text-stone-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Truck className="w-3.5 h-3.5 text-[#064E2B]" />
                    {deliveryFee === 0 ? (
                      <span className="text-[#064E2B] font-bold">
                        Free Nationwide Delivery unlocked!
                      </span>
                    ) : (
                      <span>
                        Add{' '}
                        <strong className="text-[#064E2B] tabular-nums">
                          {formatMoney(Math.max(0, threshold - subtotal), currency)}
                        </strong>{' '}
                        for <strong className="text-[#064E2B]">Free Delivery</strong>
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] font-bold text-[#064E2B] tabular-nums">
                    {deliveryFee === 0 ? '100%' : `${freeShipPct}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/90 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${deliveryFee === 0 ? 100 : freeShipPct}%` }}
                    transition={{ duration: 0.45, ease: EASE_PRO }}
                    className="h-full rounded-full bg-gradient-to-r from-[#064E2B] via-[#0A6338] to-[#E5C143]"
                  />
                </div>
              </div>
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 24, transition: { duration: 0.16 } }}
                    transition={{ duration: 0.2, ease: EASE_PRO }}
                    className="flex gap-3 p-3 rounded-xl border border-stone-200 bg-white items-center"
                  >
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-contain rounded-lg bg-stone-50 border border-stone-100 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-stone-900 truncate">{item.name}</h4>
                    {item.meta && <p className="text-xs text-stone-500 truncate mt-0.5">{item.meta}</p>}
                    <p className="text-sm font-bold text-[#064E2B] mt-1 tabular-nums">
                      Rs. {(item.price * item.quantity).toLocaleString()}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="inline-flex items-center border border-stone-300 rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="p-1 text-stone-600 hover:bg-stone-100"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="p-1 text-stone-600 hover:bg-stone-100"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 text-stone-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* WooCommerce Coupon Code Box */}
              <div className="pt-2 space-y-2 border-t border-stone-200">
                <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
                  <TicketPercent className="w-4 h-4 text-[#064E2B]" />
                  <span>Have a Promo Coupon?</span>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. HIKMAT10)"
                    className="flex-1 h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs font-mono uppercase focus:outline-none focus:border-[#064E2B]"
                  />
                  {appliedCouponCode ? (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="px-3 h-9 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon()}
                      className="px-3.5 h-9 rounded-lg bg-[#064E2B] hover:bg-[#054424] text-white text-xs font-bold cursor-pointer"
                    >
                      Apply
                    </button>
                  )}
                </div>
                {couponFeedback && (
                  <p
                    className={`text-[11px] font-semibold ${
                      couponFeedback.ok ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {couponFeedback.msg}
                  </p>
                )}
                {!appliedCouponCode && coupons.filter((c) => c.active).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {coupons
                      .filter((c) => c.active)
                      .slice(0, 3)
                      .map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => handleApplyCoupon(c.code)}
                          className="px-2 py-0.5 rounded-full border border-dashed border-[#064E2B]/40 bg-[#FAF4DF]/60 text-[10px] font-mono font-bold text-[#064E2B] hover:bg-[#DCEEE1] cursor-pointer"
                        >
                          {c.code}
                        </button>
                      ))}
                  </div>
                )}
              </div>

              {/* WooCommerce Cross-Sells inside Cart */}
              {crossSellProducts.length > 0 && onQuickAddProduct && (
                <div className="pt-3 border-t border-stone-200 space-y-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#064E2B]">
                    Frequently Bought Together
                  </p>
                  <div className="space-y-2">
                    {crossSellProducts.map((cp) => (
                      <div
                        key={cp.id}
                        className="flex items-center gap-2.5 p-2 rounded-xl border border-stone-200 bg-stone-50"
                      >
                        <img
                          src={cp.image}
                          alt={cp.name}
                          className="w-10 h-10 object-contain rounded-lg bg-white p-0.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-stone-900 truncate">{cp.name}</p>
                          <p className="text-[11px] font-extrabold text-[#064E2B] tabular-nums">
                            {formatMoney(cp.price, currency)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickAddProduct(cp, 1)}
                          className="px-2.5 py-1 rounded-lg bg-[#064E2B] text-white text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form id="cod-checkout-form" onSubmit={handleConfirmOrder} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#DCEEE1]/50 border border-[#C5DFCD] text-xs text-[#064E2B] font-medium space-y-2">
                <p>Select your preferred payment method &amp; confirm delivery details.</p>
                {!isSignedIn && onSignIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="text-xs font-bold underline underline-offset-2 text-[#064E2B] cursor-pointer"
                  >
                    Sign in to save order history
                  </button>
                )}
              </div>

              {/* Saved Addresses Quick Fill */}
              {savedAddresses.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-stone-700">Quick-fill Saved Address:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() =>
                          setCustomer((prev) => ({
                            ...prev,
                            name: addr.fullName,
                            phone: addr.phone,
                            city: addr.city,
                            address: addr.address,
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg border border-[#064E2B]/30 bg-[#FAF4DF] text-[11px] font-bold text-[#064E2B] cursor-pointer"
                      >
                        {addr.label}: {addr.city}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  placeholder="e.g. Tariq Mahmood"
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Your Email <span className="text-stone-400 font-normal">(Receipt &amp; Acceptance Alert)</span>
                </label>
                <input
                  type="email"
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  placeholder="name@example.com"
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Mobile / WhatsApp Number</label>
                <input
                  required
                  type="tel"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  placeholder="03XX-XXXXXXX"
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">City</label>
                <input
                  required
                  type="text"
                  value={customer.city}
                  onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                  placeholder="Lahore, Karachi, Islamabad..."
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Complete Delivery Address</label>
                <textarea
                  required
                  rows={2}
                  value={customer.address}
                  onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                  placeholder="House, street, sector/block, landmark..."
                  className="w-full p-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
                />
              </div>

              {/* WooCommerce Order Notes */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Order Notes <span className="text-stone-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={customer.orderNotes}
                  onChange={(e) => setCustomer({ ...customer, orderNotes: e.target.value })}
                  placeholder="e.g. Call before delivery, preferred time..."
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 text-xs focus:outline-none focus:border-[#064E2B]"
                />
              </div>

              {/* WooCommerce Payment Methods */}
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
                  <CreditCard className="w-3.5 h-3.5 text-[#064E2B]" />
                  <span>Payment Method</span>
                </p>
                <div className="space-y-1.5">
                  {PAYMENT_METHODS.map((pm) => {
                    const selected = paymentMethod === pm.id;
                    return (
                      <label
                        key={pm.id}
                        className={`block p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#064E2B] bg-[#DCEEE1]/45'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <input
                            type="radio"
                            name="woo_payment_method"
                            checked={selected}
                            onChange={() => setPaymentMethod(pm.id)}
                            className="mt-0.5 accent-[#064E2B]"
                          />
                          <div>
                            <p className="font-bold text-stone-900">{pm.label}</p>
                            <p className="text-[11px] text-stone-600">{pm.subtitle}</p>
                            {selected && pm.id !== 'cod' && (
                              <p className="text-[10px] text-[#064E2B] font-semibold mt-1">
                                {pm.instructions}
                              </p>
                            )}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </form>
          )}
        </div>

        {items.length > 0 && step !== 'confirmed' && (
          <div className="p-5 border-t border-stone-200 bg-stone-50 space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">{formatMoney(subtotal, currency)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold text-xs">
                  <span>Coupon ({appliedCouponCode})</span>
                  <span className="tabular-nums">− {formatMoney(discountAmount, currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Delivery</span>
                <span className="tabular-nums font-medium">
                  {deliveryFee === 0 ? 'FREE' : formatMoney(deliveryFee, currency)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-stone-900 pt-1.5 border-t border-stone-200">
                <span>Total ({PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.shortLabel || 'COD'})</span>
                <span className="text-[#064E2B] tabular-nums">{formatMoney(total, currency)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <div className="grid grid-cols-1 gap-2.5">
                <div className="p-3 rounded-xl bg-[#FAF4DF] border border-[#E5CE8B] text-xs text-stone-800 space-y-1">
                  <p className="font-bold text-[#064E2B]">Aap order kis zariye karna chahte hain?</p>
                  <p className="text-stone-600">Aap direct WhatsApp par order bhej sakte hain ya Email / Cash on Delivery checkout chun sakte hain.</p>
                </div>
                <button
                  type="button"
                  onClick={onOpenWhatsApp}
                  className="anim-button-cycle w-full py-3 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Order via WhatsApp Desk</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="anim-button-cycle w-full py-3 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
                >
                  <span>Email &amp; Cash on Delivery (COD)</span>
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="anim-button-cycle px-4 py-3 rounded-lg border font-semibold text-sm cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="cod-checkout-form"
                  disabled={submitting}
                  className="anim-button-cycle flex-1 py-3 rounded-lg border disabled:opacity-60 font-semibold text-sm transition-colors cursor-pointer"
                >
                  {submitting ? 'Confirming & Sending Email...' : `Confirm COD Order (Rs. ${total.toLocaleString()})`}
                </button>
              </div>
            )}
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- 2. CUSTOM HERBAL BASKET BUILDER MODAL ---------------- */
interface CustomBasketModalProps {
  preset: BasketPreset | null;
  allProducts: ProductItem[];
  onClose: () => void;
  onAddBasketToCart: (basketName: string, selectedItems: ProductItem[], price: number, image: string) => void;
}

export function CustomBasketModal({
  preset,
  allProducts,
  onClose,
  onAddBasketToCart,
}: CustomBasketModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    preset ? preset.defaultProductIds : []
  );

  React.useEffect(() => {
    if (preset) {
      setSelectedIds(preset.defaultProductIds);
    }
  }, [preset]);

  const requiredCount = preset?.itemCount ?? 3;

  const toggleProduct = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else if (selectedIds.length < requiredCount) {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const selectedProducts = selectedIds
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is ProductItem => Boolean(p));

  const retailSum = selectedProducts.reduce((sum, p) => sum + (p.originalPrice || p.price), 0);
  const discountedPrice =
    preset && selectedProducts.length === requiredCount ? preset.price : Math.round(retailSum * 0.7);

  return (
    <AnimatePresence>
      {preset && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Customize Herbal Basket"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={SPRING_BOUNCY}
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
        <div className="px-6 py-4 bg-[#064E2B] text-white flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">{preset.title}</h3>
            <p className="text-xs text-[#E5C143]">
              Pick any {requiredCount} herbal formulations &amp; save 30%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close basket customizer"
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF4DF] border border-[#E5CE8B]">
            <div>
              <p className="text-xs font-semibold text-stone-600">
                Selected:{' '}
                <span className="text-[#064E2B] font-bold tabular-nums">
                  {selectedIds.length} / {requiredCount} items
                </span>
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                {selectedIds.length < requiredCount
                  ? `Select ${requiredCount - selectedIds.length} more item(s) to unlock the Rs. ${preset.price.toLocaleString()} bundle price`
                  : '30% Basket Savings Unlocked!'}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-stone-400 line-through mr-2 tabular-nums">
                Rs. {retailSum.toLocaleString()}
              </span>
              <span className="text-lg font-extrabold text-[#064E2B] tabular-nums">
                Rs. {discountedPrice.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {allProducts
              .filter((p) => p.section === 'bestseller' || p.section === 'superdeal' || p.section === 'refill')
              .map((product) => {
                const isSelected = selectedIds.includes(product.id);
                const disabled = !isSelected && selectedIds.length >= requiredCount;
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleProduct(product.id)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all ${
                      isSelected
                        ? 'border-[#064E2B] bg-[#DCEEE1]/50 ring-1 ring-[#064E2B]'
                        : disabled
                        ? 'border-stone-200 bg-stone-50 opacity-50 cursor-not-allowed'
                        : 'border-stone-200 hover:border-[#064E2B]/50 bg-white cursor-pointer'
                    }`}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 object-contain rounded bg-white border border-stone-100 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-stone-900 truncate">{product.name}</p>
                      <p className="text-[11px] text-stone-500">{product.category}</p>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-[#064E2B] text-white' : 'border border-stone-300 text-stone-400'
                      }`}
                    >
                      {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="anim-button-cycle px-4 py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <motion.button
            type="button"
            disabled={selectedIds.length !== requiredCount}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              onAddBasketToCart(preset.title, selectedProducts, preset.price, preset.image);
              onClose();
            }}
            className="anim-sheen-btn px-5 py-2.5 rounded-lg bg-[#064E2B] hover:bg-[#054424] disabled:bg-stone-300 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Add Custom Basket — Rs. {preset.price.toLocaleString()}
          </motion.button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- 3. PRODUCT DETAIL MODAL ---------------- */
interface ProductDetailModalProps {
  product: ProductItem | null;
  onClose: () => void;
  onAddToCart: (product: ProductItem, qty: number) => void;
  // WooCommerce Quick View enhancements
  allProducts?: ProductItem[];
  onSelectProduct?: (product: ProductItem) => void;
  onBuyNow?: (product: ProductItem, qty: number) => void;
  wishlistIds?: string[];
  onToggleWishlist?: (productId: string) => void;
  compareIds?: string[];
  onToggleCompare?: (productId: string) => void;
  inventoryMap?: Record<string, InventoryEntry>;
  currency?: CurrencyCode;
  reviews?: ProductReview[];
  onSubmitReview?: (review: Omit<ProductReview, 'id' | 'createdAt'>) => void;
  userName?: string | null;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  allProducts = [],
  onSelectProduct,
  onBuyNow,
  wishlistIds = [],
  onToggleWishlist,
  compareIds = [],
  onToggleCompare,
  inventoryMap = {},
  currency = 'PKR',
  reviews = [],
  onSubmitReview,
  userName,
}: ProductDetailModalProps) {
  const [qty, setQty] = useState(1);
  const [variation, setVariation] = useState<ProductVariation>(PRODUCT_VARIATIONS[0]);
  const [activeTab, setActiveTab] = useState<'details' | 'shipping' | 'reviews'>('details');
  const [reviewForm, setReviewForm] = useState({
    author: userName || '',
    rating: 5,
    title: '',
    comment: '',
  });
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  React.useEffect(() => {
    setQty(1);
    setVariation(PRODUCT_VARIATIONS[0]);
    setActiveTab('details');
    setReviewSubmitted(false);
    setReviewForm({ author: userName || '', rating: 5, title: '', comment: '' });
  }, [product, userName]);

  const productReviews = React.useMemo(() => {
    if (!product) return [];
    const custom = reviews.filter((r) => r.productId === product.id);
    const seeded = getSeededReviewsForProduct(product);
    return [...custom, ...seeded];
  }, [product, reviews]);

  const relatedProducts = React.useMemo(() => {
    if (!product || !allProducts.length) return [];
    const sameCat = allProducts.filter((p) => p.id !== product.id && p.category === product.category);
    const others = allProducts.filter((p) => p.id !== product.id && p.category !== product.category);
    return [...sameCat, ...others].slice(0, 3);
  }, [product, allProducts]);

  const inv = product ? getProductInventory(product, inventoryMap) : null;
  const activePrice = product ? computeVariationPrice(product.price, variation) : 0;
  const activeSku = inv ? `${inv.sku}-${variation.skuSuffix}` : '';
  const isWish = product ? wishlistIds.includes(product.id) : false;
  const isCmp = product ? compareIds.includes(product.id) : false;

  const buildVariantProduct = (base: ProductItem): ProductItem => {
    if (variation.id === 'standard') return base;
    return {
      ...base,
      id: `${base.id}__${variation.id}`,
      name: `${base.name} (${variation.label})`,
      price: activePrice,
      originalPrice: base.price * variation.multiplier,
      weight: `${variation.multiplier}× ${base.weight}`,
    };
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !onSubmitReview || !reviewForm.author.trim() || !reviewForm.comment.trim()) return;
    onSubmitReview({
      productId: product.id,
      author: reviewForm.author.trim(),
      rating: reviewForm.rating,
      title: reviewForm.title.trim() || 'Verified Customer Review',
      comment: reviewForm.comment.trim(),
      verifiedBuyer: true,
    });
    setReviewForm({ author: userName || '', rating: 5, title: '', comment: '' });
    setReviewSubmitted(true);
  };

  return (
    <AnimatePresence>
      {product && inv && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={product.name}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={SPRING_BOUNCY}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-y-auto"
          >
            <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-5 gap-5 items-start">
              {/* Left Image Panel */}
              <div className="sm:col-span-2 space-y-3">
                <div className="bg-stone-50 rounded-xl border border-stone-200 p-4 flex items-center justify-center relative overflow-hidden">
                  {product.discountBadge && (
                    <span className="absolute top-2.5 left-2.5 z-20 px-2 py-0.5 rounded bg-[#E02424] text-white text-[11px] font-bold">
                      {product.discountBadge}
                    </span>
                  )}
                  <motion.div
                    initial={{ scale: 0.86, rotate: -4 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={SPRING_BOUNCY}
                    whileHover={{ scale: 1.07 }}
                    className="w-40 h-40"
                  >
                    <FrostRevealImage
                      src={product.image}
                      alt={product.name}
                      variant="card"
                      replayKey={product.id}
                      replayOnScroll={false}
                      delay={0.08}
                      duration={0.95}
                      className="w-full h-full flex items-center justify-center rounded-lg"
                      imgClassName="w-full h-full object-contain"
                    />
                  </motion.div>
                </div>

                {/* SKU + Stock + Wishlist/Compare */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-stone-500">SKU: {activeSku}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      inv.status === 'outofstock'
                        ? 'bg-red-100 text-red-700'
                        : inv.status === 'lowstock'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {inv.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {onToggleWishlist && (
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                        isWish
                          ? 'bg-rose-50 border-rose-300 text-rose-600'
                          : 'bg-white border-stone-200 text-stone-700 hover:border-rose-300'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isWish ? 'fill-current' : ''}`} />
                      <span>{isWish ? 'Saved' : 'Wishlist'}</span>
                    </button>
                  )}
                  {onToggleCompare && (
                    <button
                      type="button"
                      onClick={() => onToggleCompare(product.id)}
                      className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                        isCmp
                          ? 'bg-[#DCEEE1] border-[#064E2B] text-[#064E2B]'
                          : 'bg-white border-stone-200 text-stone-700 hover:border-[#064E2B]'
                      }`}
                    >
                      <GitCompareArrows className="w-3.5 h-3.5" />
                      <span>{isCmp ? 'Comparing' : 'Compare'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Right Details Panel */}
              <div className="sm:col-span-3 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#064E2B] uppercase tracking-wide">
                      {product.category} · {variation.multiplier}× {product.weight}
                    </p>
                    <h3 className="text-lg font-extrabold text-stone-900 mt-0.5 leading-snug">
                      {product.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close product details"
                    className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-stone-600">
                  <div className="flex items-center text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <span className="font-semibold text-stone-800 tabular-nums">{product.rating}</span>
                  <span>({product.reviewsCount + reviews.filter((r) => r.productId === product.id).length} reviews)</span>
                </div>

                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl font-black text-[#064E2B] tabular-nums">
                    {formatMoney(activePrice, currency)}
                  </span>
                  {variation.discountPct > 0 ? (
                    <span className="text-sm text-stone-400 line-through tabular-nums">
                      {formatMoney(product.price * variation.multiplier, currency)}
                    </span>
                  ) : product.originalPrice ? (
                    <span className="text-sm text-stone-400 line-through tabular-nums">
                      {formatMoney(product.originalPrice, currency)}
                    </span>
                  ) : null}
                  {variation.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-[#E5C143] text-[#054424] text-[10px] font-black">
                      {variation.badge}
                    </span>
                  )}
                </div>

                {/* WooCommerce Pack Size Variations */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-stone-700">Select Pack Option:</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PRODUCT_VARIATIONS.map((v) => {
                      const active = variation.id === v.id;
                      const vPrice = computeVariationPrice(product.price, v);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVariation(v)}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#064E2B] bg-[#DCEEE1]/55 ring-1 ring-[#064E2B]'
                              : 'border-stone-200 bg-white hover:border-stone-300'
                          }`}
                        >
                          <p className="text-[10px] font-extrabold text-stone-900 leading-tight">
                            {v.label}
                          </p>
                          <p className="text-[11px] font-bold text-[#064E2B] tabular-nums mt-0.5">
                            {formatMoney(vPrice, currency)}
                          </p>
                          {v.badge && (
                            <span className="inline-block mt-0.5 text-[9px] font-black text-emerald-700">
                              {v.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity + Add to Cart + Buy Now */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <div className="inline-flex items-center border border-stone-300 rounded-lg h-10">
                    <button
                      type="button"
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      className="px-2.5 h-full text-stone-600 hover:bg-stone-100 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-2.5 text-sm font-bold tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty(qty + 1)}
                      className="px-2.5 h-full text-stone-600 hover:bg-stone-100 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <motion.button
                    type="button"
                    disabled={inv.status === 'outofstock'}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.95 }}
                    transition={SPRING_BOUNCY}
                    onClick={() => {
                      onAddToCart(buildVariantProduct(product), qty);
                      onClose();
                    }}
                    className="anim-sheen-btn flex-1 min-w-[120px] h-10 rounded-lg bg-[#064E2B] hover:bg-[#054424] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    {inv.status === 'outofstock' ? 'Out of Stock' : 'Add to Cart'}
                  </motion.button>
                  {onBuyNow && inv.status !== 'outofstock' && (
                    <button
                      type="button"
                      onClick={() => {
                        onBuyNow(buildVariantProduct(product), qty);
                        onClose();
                      }}
                      className="h-10 px-3.5 rounded-lg bg-[#E5C143] hover:bg-[#d8b135] text-[#054424] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>Buy Now</span>
                    </button>
                  )}
                </div>

                {/* WooCommerce Product Tabs */}
                <div className="pt-2 border-t border-stone-200 space-y-2.5">
                  <div className="flex gap-1 border-b border-stone-200">
                    {(
                      [
                        { id: 'details', label: 'Botanicals' },
                        { id: 'shipping', label: 'Dosage & Shipping' },
                        { id: 'reviews', label: `Reviews (${productReviews.length})` },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id)}
                        className={`px-3 py-1.5 text-[11px] font-bold border-b-2 transition-colors cursor-pointer ${
                          activeTab === t.id
                            ? 'border-[#064E2B] text-[#064E2B]'
                            : 'border-transparent text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {activeTab === 'details' && (
                    <div className="space-y-2 text-xs text-stone-600 leading-relaxed">
                      <p>{product.description}</p>
                      <div className="p-2.5 rounded-xl bg-[#FAF4DF]/70 border border-[#E5CE8B]">
                        <p className="font-bold text-stone-800">Key Botanicals:</p>
                        <p className="text-stone-700 mt-0.5">{product.ingredients.join(' · ')}</p>
                      </div>
                    </div>
                  )}

                  {activeTab === 'shipping' && (
                    <div className="space-y-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                        <p className="font-bold text-stone-800">Recommended Dosage:</p>
                        <p className="text-stone-600 mt-0.5">{product.dosage}</p>
                      </div>
                      <div className="flex items-start gap-2 text-stone-600">
                        <Truck className="w-4 h-4 text-[#064E2B] shrink-0 mt-0.5" />
                        <p>
                          Dispatches in tamper-sealed packaging across Pakistan (2–4 business days). Free COD delivery on orders over Rs. 2,000.
                        </p>
                      </div>
                      <div className="flex items-start gap-2 text-stone-600">
                        <ShieldCheck className="w-4 h-4 text-[#064E2B] shrink-0 mt-0.5" />
                        <p>100% pure Unani botanicals — zero synthetic steroids or harsh additives.</p>
                      </div>
                    </div>
                  )}

                  {activeTab === 'reviews' && (
                    <div className="space-y-3">
                      {onSubmitReview && (
                        <form
                          onSubmit={handleReviewSubmit}
                          className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-xs"
                        >
                          <p className="font-bold text-[#064E2B]">Write a Customer Review</p>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((starVal) => (
                              <button
                                key={starVal}
                                type="button"
                                onClick={() => setReviewForm({ ...reviewForm, rating: starVal })}
                                className="cursor-pointer"
                                aria-label={`Rate ${starVal} stars`}
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    starVal <= reviewForm.rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-stone-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            <input
                              required
                              type="text"
                              placeholder="Your Name"
                              value={reviewForm.author}
                              onChange={(e) => setReviewForm({ ...reviewForm, author: e.target.value })}
                              className="h-8 px-2.5 rounded-lg border border-stone-300 bg-white text-xs"
                            />
                            <input
                              type="text"
                              placeholder="Short Headline"
                              value={reviewForm.title}
                              onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                              className="h-8 px-2.5 rounded-lg border border-stone-300 bg-white text-xs"
                            />
                          </div>
                          <textarea
                            required
                            rows={2}
                            placeholder="Share your experience with this remedy..."
                            value={reviewForm.comment}
                            onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                            className="w-full p-2 rounded-lg border border-stone-300 bg-white text-xs"
                          />
                          <div className="flex items-center justify-between">
                            {reviewSubmitted ? (
                              <span className="text-emerald-700 font-bold text-[11px]">
                                Review posted! JazakAllah.
                              </span>
                            ) : (
                              <span />
                            )}
                            <button
                              type="submit"
                              className="px-3 py-1.5 rounded-lg bg-[#064E2B] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Submit Review
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                        {productReviews.map((rev) => (
                          <div
                            key={rev.id}
                            className="p-2.5 rounded-xl border border-stone-200 bg-white text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-stone-900">{rev.author}</span>
                              <div className="flex items-center gap-0.5 text-amber-400">
                                {[...Array(rev.rating)].map((_, i) => (
                                  <Star key={i} className="w-3 h-3 fill-current" />
                                ))}
                              </div>
                            </div>
                            <p className="font-semibold text-[#064E2B] text-[11px]">{rev.title}</p>
                            <p className="text-stone-600 text-[11px]">{rev.comment}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Related / Upsell Products Row */}
            {relatedProducts.length > 0 && onSelectProduct && (
              <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-stone-200 bg-[#FAF7EE]/70">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#064E2B] mb-2.5">
                  You May Also Like
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {relatedProducts.map((rp) => (
                    <button
                      key={rp.id}
                      type="button"
                      onClick={() => onSelectProduct(rp)}
                      className="p-2 rounded-xl border border-stone-200 bg-white hover:border-[#064E2B]/40 text-left transition-colors cursor-pointer"
                    >
                      <div className="h-14 flex items-center justify-center bg-stone-50 rounded-lg mb-1.5">
                        <img
                          src={rp.image}
                          alt={rp.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <p className="text-[11px] font-bold text-stone-900 line-clamp-1">{rp.name}</p>
                      <p className="text-[11px] font-extrabold text-[#064E2B] tabular-nums">
                        {formatMoney(rp.price, currency)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- 4. BOOK YOUR REMEDY SESSION MODAL ---------------- */
interface RemedySessionModalProps {
  open: boolean;
  onClose: () => void;
}

export function RemedySessionModal({ open, onClose }: RemedySessionModalProps) {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    concern: 'Piles & Gut Care',
    slot: 'Evening (5:00 PM - 8:00 PM)',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleClose = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Book Your Remedy Session"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: EASE_PRO }}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
        <div className="px-6 py-4 bg-[#064E2B] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-[#E5C143]" />
            <h3 className="text-base font-bold">Book Your Remedy Session</h3>
          </div>
          <button type="button" onClick={handleClose} aria-label="Close consultation modal" className="p-1 hover:bg-white/10 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#DCEEE1] text-[#064E2B] flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="text-lg font-bold text-stone-900">Remedy Session Scheduled</h4>
            <p className="text-sm text-stone-600">
              Our senior Hakeem will call <span className="font-semibold text-stone-900">{form.phone}</span> during{' '}
              <span className="font-semibold text-stone-900">{form.slot}</span> regarding{' '}
              <span className="font-semibold text-[#064E2B]">{form.concern}</span>.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="anim-button-cycle w-full py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <p className="text-xs text-stone-600">
              Speak directly with a certified Unani Hakeem for a personalized Mizaj &amp; formulation plan.
            </p>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Patient Name</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter full name"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Phone / WhatsApp</label>
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="03XX-XXXXXXX"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Health Concern
                </label>
                <select
                  value={form.concern}
                  onChange={(e) => setForm({ ...form, concern: e.target.value })}
                  className="w-full h-10 px-2.5 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#064E2B]"
                >
                  <option>Piles &amp; Gut Care</option>
                  <option>Joint &amp; Pain Relief</option>
                  <option>Men&apos;s Vitality</option>
                  <option>Immunity &amp; Stamina</option>
                  <option>Skin &amp; Blood Purification</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Preferred Slot
                </label>
                <select
                  value={form.slot}
                  onChange={(e) => setForm({ ...form, slot: e.target.value })}
                  className="w-full h-10 px-2.5 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#064E2B]"
                >
                  <option>Morning (10:00 AM - 1:00 PM)</option>
                  <option>Afternoon (2:00 PM - 5:00 PM)</option>
                  <option>Evening (5:00 PM - 8:00 PM)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Symptoms or Notes (Optional)</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Briefly describe your symptoms..."
                className="w-full p-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
              />
            </div>
            <button
              type="submit"
              className="anim-button-cycle w-full py-3 rounded-lg border text-sm font-semibold transition-colors cursor-pointer"
            >
              Confirm Remedy Session
            </button>
          </form>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- 5. WHATSAPP ORDER MODAL ---------------- */
interface WhatsAppOrderModalProps {
  open: boolean;
  onClose: () => void;
  items: CartEntry[];
}

export function WhatsAppOrderModal({ open, onClose, items }: WhatsAppOrderModalProps) {
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [waName, setWaName] = useState('');
  const [waPhone, setWaPhone] = useState('');
  const [sending, setSending] = useState(false);

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const deliveryFee = subtotal >= 2000 || subtotal === 0 ? 0 : 200;
  const total = subtotal + deliveryFee;

  const orderText =
    items.length > 0
      ? `Assalam-o-Alaikum Karar Matab,\n${waName ? `Name: ${waName}\n` : ''}${waPhone ? `Phone: ${waPhone}\n` : ''}I would like to order:\n${items
          .map((i) => `- ${i.name} x${i.quantity} (Rs. ${(i.price * i.quantity).toLocaleString()})`)
          .join('\n')}\nTotal: Rs. ${total.toLocaleString()} (Cash on Delivery)`
      : `Assalam-o-Alaikum Karar Matab,\n${waName ? `Name: ${waName}\n` : ''}${waPhone ? `Phone: ${waPhone}\n` : ''}I would like to place a herbal remedy order and get guidance from your Hakeem.`;

  const whatsappDirectUrl = `https://wa.me/923004829104?text=${encodeURIComponent(orderText)}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(orderText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendWhatsAppAndEmail = async () => {
    if (sending) return;
    setSending(true);
    try {
      const itemsSummary =
        items.length > 0
          ? items.map((i) => `${i.name} x${i.quantity}`).join(', ')
          : 'WhatsApp Consultation / Herbal Order Inquiry';
      const itemsCount = items.reduce((s, i) => s + i.quantity, 0) || 1;
      const orderId = saveGuestOrderRecord({
        customerName: waName.trim() || 'WhatsApp Customer',
        phone: waPhone.trim() || 'WhatsApp Desk',
        city: 'Via WhatsApp',
        address: 'Confirmed on WhatsApp (+92 300 4829104)',
        itemsSummary,
        itemsCount,
        totalAmount: total,
      });

      const waPayload: OrderEmailPayload = {
        orderId,
        customerName: waName.trim() || 'WhatsApp Customer',
        phone: waPhone.trim() || 'Via WhatsApp Desk',
        city: 'Via WhatsApp',
        address: 'Customer requested order via WhatsApp Desk',
        itemsSummary,
        itemsCount,
        subtotal,
        deliveryFee,
        totalAmount: total,
        createdAtIso: new Date().toISOString(),
        items: items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          price: i.price,
        })),
      };
      const waReceiptPng = generateOrderReceiptPng(waPayload);
      void sendOrderEmailToOwner(waPayload, waReceiptPng);

      setSent(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Order on WhatsApp"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={SPRING_BOUNCY}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
        <div className="px-6 py-4 bg-[#16A34A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            <h3 className="text-base font-bold">Order on WhatsApp</h3>
          </div>
          <button type="button" onClick={() => { setSent(false); onClose(); }} className="p-1 hover:bg-white/10 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {sent ? (
            <div className="text-center py-3 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-[#16A34A] flex items-center justify-center">
                <AnimatedCheckmark className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-stone-900">Order Logged &amp; Email Alert Sent</h4>
              <p className="text-sm text-stone-600">
                Order notification bhej di gayi hai ({OWNER_NOTIFICATION_EMAIL}). Neeche button se direct WhatsApp chat open karein:
              </p>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="anim-button-cycle w-full py-2.5 rounded-lg border text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Open WhatsApp Chat Now</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => { setSent(false); onClose(); }}
                className="anim-button-cycle w-full py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <>
              <div className="text-xs text-stone-600">
                Official Karar Matab WhatsApp Desk: <span className="font-bold text-stone-900">+92 300 4829104</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={waName}
                  onChange={(e) => setWaName(e.target.value)}
                  placeholder="Your Name (optional)"
                  className="h-9 px-3 rounded-lg border border-stone-300 text-xs focus:outline-none focus:border-[#16A34A]"
                />
                <input
                  type="tel"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  placeholder="Phone / WhatsApp (optional)"
                  className="h-9 px-3 rounded-lg border border-stone-300 text-xs focus:outline-none focus:border-[#16A34A]"
                />
              </div>
              <pre className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-800 whitespace-pre-wrap font-sans leading-relaxed">
                {orderText}
              </pre>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="anim-button-cycle px-4 py-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy Text'}
                </button>
                <motion.button
                  type="button"
                  disabled={sending}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_BOUNCY}
                  onClick={handleSendWhatsAppAndEmail}
                  className="anim-sheen-btn flex-1 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{sending ? 'Sending...' : 'Send Order Request'}</span>
                </motion.button>
              </div>
            </>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- 6. UPCOMING FORMULATION MODAL ---------------- */
interface UpcomingModalProps {
  item: UpcomingProduct | null;
  onClose: () => void;
}

export function UpcomingModal({ item, onClose }: UpcomingModalProps) {
  const [contact, setContact] = useState('');
  const [notified, setNotified] = useState(false);

  React.useEffect(() => {
    setNotified(false);
    setContact('');
  }, [item]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={item.name}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: EASE_PRO }}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
        <div className="px-5 py-4 bg-[#064E2B] text-white flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[#E5C143] uppercase tracking-wide">
              {item.expectedRelease}
            </span>
            <h3 className="text-base font-bold">{item.name}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 hover:bg-white/10 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex gap-4 items-center">
            <FrostRevealImage
              src={item.image}
              alt={item.name}
              variant="card"
              replayKey={item.id}
              replayOnScroll={false}
              delay={0.08}
              duration={0.95}
              className="w-24 h-24 rounded-xl bg-white border border-stone-200 p-2 flex items-center justify-center shrink-0"
              imgClassName="max-h-full max-w-full object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-[#064E2B]">{item.subtitle}</p>
              <p className="text-sm text-stone-600 mt-1 leading-relaxed">{item.benefits}</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF4DF] border border-[#E5CE8B] text-xs">
            <span className="font-bold text-stone-800">Core Ingredients: </span>
            <span className="text-stone-700">{item.ingredients.join(' · ')}</span>
          </div>

          {notified ? (
            <div className="p-3.5 rounded-xl bg-[#DCEEE1] text-[#064E2B] text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>You&apos;re on the early-access list! We will notify {contact}.</span>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setNotified(true);
              }}
              className="flex gap-2"
            >
              <input
                required
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Email or WhatsApp number..."
                className="flex-1 h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B]"
              />
              <button
                type="submit"
                className="anim-button-cycle px-4 h-10 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                Notify Me
              </button>
            </form>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- 7. HIKMAT BLOG MODAL ---------------- */
export function BlogModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Karar Matab Hikmat Journal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: EASE_PRO }}
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
          >
        <div className="px-6 py-4 bg-[#064E2B] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#E5C143]" />
            <h3 className="text-base font-bold">Karar Matab Hikmat Journal</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 hover:bg-white/10 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {BLOG_ARTICLES.map((article) => (
            <article key={article.id} className="p-4 rounded-xl border border-stone-200 bg-[#FAF4DF]/40 space-y-2">
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <span className="font-semibold text-[#064E2B]">{article.category}</span>
                <span>·</span>
                <span>{article.readTime}</span>
              </div>
              <h4 className="text-base font-bold text-stone-900">{article.title}</h4>
              <p className="text-sm text-stone-600">{article.excerpt}</p>
              <ul className="space-y-1 pt-1">
                {article.points.map((pt, idx) => (
                  <li key={idx} className="text-xs text-stone-700 flex items-start gap-2">
                    <span className="text-[#064E2B] font-bold">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
