import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Heart,
  Trash2,
  ShoppingCart,
  GitCompareArrows,
  Star,
  User as UserIcon,
  Package,
  MapPin,
  TicketPercent,
  LayoutDashboard,
  Plus,
  Check,
  Copy,
  RotateCcw,
  Truck,
  Clock,
  CheckCircle2,
  XCircle,
  Globe,
} from 'lucide-react';
import { ProductItem } from '../data/catalog';
import { OrderRecord } from '../lib/db';
import {
  CURRENCIES,
  CurrencyCode,
  InventoryEntry,
  SavedAddress,
  WooCoupon,
  formatMoney,
  getProductInventory,
} from '../lib/woocommerce';
import { EASE_PRO, SPRING_BOUNCY } from './MotionPrimitives';
import { FrostRevealImage } from './FrostRevealImage';

/* ================= 1. WISHLIST DRAWER ================= */
interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
  wishlistIds: string[];
  products: ProductItem[];
  inventoryMap: Record<string, InventoryEntry>;
  currency: CurrencyCode;
  onRemove: (productId: string) => void;
  onAddToCart: (product: ProductItem, qty?: number) => void;
  onMoveAllToCart: () => void;
  onSelectProduct: (product: ProductItem) => void;
}

export function WishlistDrawer({
  open,
  onClose,
  wishlistIds,
  products,
  inventoryMap,
  currency,
  onRemove,
  onAddToCart,
  onMoveAllToCart,
  onSelectProduct,
}: WishlistDrawerProps) {
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Saved Wishlist"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
          >
            <div className="px-5 py-4 bg-[#064E2B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Heart className="w-5 h-5 text-[#E5C143] fill-[#E5C143]" />
                <h2 className="text-base font-bold">
                  Saved Wishlist ({savedProducts.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close wishlist"
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {savedProducts.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#FAF4DF] border border-[#E5CE8B] flex items-center justify-center">
                    <Heart className="w-7 h-7 text-[#064E2B]/70" />
                  </div>
                  <p className="text-sm font-bold text-stone-800">
                    Your wishlist is empty
                  </p>
                  <p className="text-xs text-stone-500 max-w-xs mx-auto">
                    Tap the heart icon on any herbal remedy to save it for later or quick reorder.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedProducts.map((product) => {
                    const inv = getProductInventory(product, inventoryMap);
                    return (
                      <div
                        key={product.id}
                        className="flex gap-3 p-3 rounded-xl border border-stone-200 bg-white hover:border-[#064E2B]/35 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProduct(product);
                            onClose();
                          }}
                          className="w-20 h-20 rounded-lg bg-[#F6F6F6] p-1.5 shrink-0 cursor-pointer overflow-hidden"
                        >
                          <FrostRevealImage
                            src={product.image}
                            alt={product.name}
                            variant="card"
                            replayOnScroll={false}
                            className="w-full h-full flex items-center justify-center"
                            imgClassName="max-h-full max-w-full object-contain"
                          />
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectProduct(product);
                                onClose();
                              }}
                              className="text-left text-xs font-bold text-stone-900 hover:text-[#064E2B] line-clamp-2 cursor-pointer"
                            >
                              {product.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemove(product.id)}
                              aria-label={`Remove ${product.name} from wishlist`}
                              className="p-1 text-stone-400 hover:text-red-600 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 text-[10px]">
                            <span
                              className={`font-bold px-1.5 py-0.5 rounded ${
                                inv.status === 'outofstock'
                                  ? 'bg-red-100 text-red-700'
                                  : inv.status === 'lowstock'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {inv.label}
                            </span>
                            <span className="text-stone-400 font-mono">{inv.sku}</span>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-sm font-extrabold text-[#064E2B] tabular-nums">
                              {formatMoney(product.price, currency)}
                            </span>
                            <button
                              type="button"
                              disabled={inv.status === 'outofstock'}
                              onClick={() => onAddToCart(product, 1)}
                              className="anim-sheen-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#064E2B] hover:bg-[#054424] disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>{inv.status === 'outofstock' ? 'Out of Stock' : 'Move to Cart'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {savedProducts.length > 0 && (
              <div className="p-5 border-t border-stone-200 bg-stone-50">
                <button
                  type="button"
                  onClick={() => {
                    onMoveAllToCart();
                    onClose();
                  }}
                  className="anim-button-cycle w-full py-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Move All Available to Cart</span>
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ================= 2. COMPARE FLOATING TRAY ================= */
interface CompareFloatingBarProps {
  compareIds: string[];
  products: ProductItem[];
  onOpenCompare: () => void;
  onClearCompare: () => void;
}

export function CompareFloatingBar({
  compareIds,
  products,
  onOpenCompare,
  onClearCompare,
}: CompareFloatingBarProps) {
  const items = products.filter((p) => compareIds.includes(p.id));
  if (items.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={SPRING_BOUNCY}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] bg-[#064E2B] text-white border border-[#E5C143]/70 rounded-2xl shadow-2xl px-3.5 py-2.5 flex items-center gap-3"
      >
        <div className="flex items-center -space-x-2 shrink-0">
          {items.map((p) => (
            <img
              key={p.id}
              src={p.image}
              alt={p.name}
              className="w-9 h-9 rounded-full object-contain bg-white border-2 border-[#E5C143] p-0.5"
            />
          ))}
        </div>
        <div className="hidden sm:block text-xs leading-tight">
          <p className="font-bold text-[#E5C143]">Compare ({items.length}/3)</p>
          <p className="text-[10px] text-white/80 truncate max-w-[160px]">
            {items.map((i) => i.name).join(', ')}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCompare}
          className="anim-sheen-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E5C143] hover:bg-[#d8b135] text-[#054424] text-xs font-extrabold cursor-pointer shrink-0"
        >
          <GitCompareArrows className="w-3.5 h-3.5" />
          <span>Compare Now</span>
        </button>
        <button
          type="button"
          onClick={onClearCompare}
          aria-label="Clear comparison list"
          className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}

/* ================= 3. COMPARE PRODUCTS MODAL ================= */
interface CompareModalProps {
  open: boolean;
  onClose: () => void;
  compareIds: string[];
  products: ProductItem[];
  inventoryMap: Record<string, InventoryEntry>;
  currency: CurrencyCode;
  onRemove: (productId: string) => void;
  onAddToCart: (product: ProductItem, qty?: number) => void;
}

export function CompareModal({
  open,
  onClose,
  compareIds,
  products,
  inventoryMap,
  currency,
  onRemove,
  onAddToCart,
}: CompareModalProps) {
  const items = products.filter((p) => compareIds.includes(p.id));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Compare Herbal Products"
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={SPRING_BOUNCY}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-5 py-4 bg-[#064E2B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitCompareArrows className="w-5 h-5 text-[#E5C143]" />
                <h2 className="text-base font-bold">
                  Product Comparison ({items.length}/3)
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comparison"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5">
              {items.length === 0 ? (
                <p className="text-center text-sm text-stone-600 py-12">
                  Select up to 3 herbal remedies using the compare button on product cards.
                </p>
              ) : (
                <table className="w-full min-w-[540px] border-collapse text-xs">
                  <thead>
                    <tr>
                      <th className="text-left p-3 w-36 bg-stone-50 border border-stone-200 font-bold text-stone-600">
                        Specification
                      </th>
                      {items.map((p) => (
                        <th
                          key={p.id}
                          className="p-3 border border-stone-200 bg-white align-top"
                        >
                          <div className="flex justify-end mb-1">
                            <button
                              type="button"
                              onClick={() => onRemove(p.id)}
                              className="text-stone-400 hover:text-red-600 cursor-pointer"
                              aria-label={`Remove ${p.name}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="w-24 h-24 mx-auto rounded-lg bg-[#F6F6F6] p-2 mb-2">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <p className="font-bold text-stone-900 text-xs leading-snug">
                            {p.name}
                          </p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-3 font-bold bg-stone-50 border border-stone-200 text-stone-700">
                        Price
                      </td>
                      {items.map((p) => (
                        <td key={p.id} className="p-3 border border-stone-200 text-center">
                          <span className="text-sm font-extrabold text-[#064E2B] tabular-nums">
                            {formatMoney(p.price, currency)}
                          </span>
                          {p.originalPrice && (
                            <span className="block text-[11px] text-stone-400 line-through tabular-nums">
                              {formatMoney(p.originalPrice, currency)}
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3 font-bold bg-stone-50 border border-stone-200 text-stone-700">
                        SKU &amp; Stock
                      </td>
                      {items.map((p) => {
                        const inv = getProductInventory(p, inventoryMap);
                        return (
                          <td key={p.id} className="p-3 border border-stone-200 text-center space-y-1">
                            <p className="font-mono text-[10px] text-stone-500">{inv.sku}</p>
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                inv.status === 'outofstock'
                                  ? 'bg-red-100 text-red-700'
                                  : inv.status === 'lowstock'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {inv.label}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="p-3 font-bold bg-stone-50 border border-stone-200 text-stone-700">
                        Rating
                      </td>
                      {items.map((p) => (
                        <td key={p.id} className="p-3 border border-stone-200 text-center">
                          <div className="inline-flex items-center gap-1 font-bold text-stone-800">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{p.rating}</span>
                            <span className="text-stone-400 font-normal">
                              ({p.reviewsCount})
                            </span>
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3 font-bold bg-stone-50 border border-stone-200 text-stone-700">
                        Category / Pack
                      </td>
                      {items.map((p) => (
                        <td key={p.id} className="p-3 border border-stone-200 text-center">
                          <p className="font-semibold text-stone-800">{p.category}</p>
                          <p className="text-stone-500">{p.weight}</p>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3 font-bold bg-stone-50 border border-stone-200 text-stone-700">
                        Key Botanicals
                      </td>
                      {items.map((p) => (
                        <td key={p.id} className="p-3 border border-stone-200 text-stone-700 leading-relaxed">
                          {p.ingredients.join(' · ')}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3 font-bold bg-stone-50 border border-stone-200 text-stone-700">
                        Dosage
                      </td>
                      {items.map((p) => (
                        <td key={p.id} className="p-3 border border-stone-200 text-stone-600">
                          {p.dosage}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3 font-bold bg-stone-50 border border-stone-200 text-stone-700">
                        Action
                      </td>
                      {items.map((p) => {
                        const inv = getProductInventory(p, inventoryMap);
                        return (
                          <td key={p.id} className="p-3 border border-stone-200 text-center">
                            <button
                              type="button"
                              disabled={inv.status === 'outofstock'}
                              onClick={() => onAddToCart(p, 1)}
                              className="anim-sheen-btn w-full py-2 rounded-lg bg-[#064E2B] hover:bg-[#054424] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                            >
                              {inv.status === 'outofstock' ? 'Out of Stock' : 'Add to Cart'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ================= 4. WOOCOMMERCE MY ACCOUNT MODAL ================= */
type AccountTab = 'dashboard' | 'orders' | 'wishlist' | 'addresses' | 'coupons';

interface MyAccountModalProps {
  open: boolean;
  initialTab?: AccountTab;
  onClose: () => void;
  userName?: string | null;
  userEmail?: string | null;
  isSignedIn: boolean;
  onSignIn: () => void;
  orders: OrderRecord[];
  wishlistIds: string[];
  products: ProductItem[];
  addresses: SavedAddress[];
  onSaveAddresses: (list: SavedAddress[]) => void;
  coupons: WooCoupon[];
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onAddToCart: (product: ProductItem, qty?: number) => void;
  onTrackOrder: (orderId: string) => void;
  onApplyCouponAndOpenCart: (code: string) => void;
}

export function MyAccountModal({
  open,
  initialTab = 'dashboard',
  onClose,
  userName,
  userEmail,
  isSignedIn,
  onSignIn,
  orders,
  wishlistIds,
  products,
  addresses,
  onSaveAddresses,
  coupons,
  currency,
  onCurrencyChange,
  onAddToCart,
  onTrackOrder,
  onApplyCouponAndOpenCart,
}: MyAccountModalProps) {
  const [tab, setTab] = useState<AccountTab>(initialTab);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    city: '',
    address: '',
  });
  const [showAddressForm, setShowAddressForm] = useState(false);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  // Merge cloud/user orders with any local placed orders matching phone/name/recent guest orders
  const allOrders = React.useMemo(() => {
    const map = new Map<string, OrderRecord>();
    orders.forEach((o) => map.set(o.orderId, o));
    try {
      const raw = localStorage.getItem('mrherbal_admin_all_orders');
      const localList = raw ? JSON.parse(raw) : [];
      if (Array.isArray(localList)) {
        localList.forEach((item: Record<string, unknown>) => {
          const id = String(item.orderId || '');
          if (!id || map.has(id)) return;
          if (!userEmail || String(item.customerEmail || '').toLowerCase() === userEmail.toLowerCase()) {
            map.set(id, {
              orderId: id,
              userId: String(item.userId || 'guest'),
              customerName: String(item.customerName || ''),
              phone: String(item.phone || ''),
              city: String(item.city || ''),
              address: String(item.address || ''),
              itemsSummary: String(item.itemsSummary || ''),
              itemsCount: Number(item.itemsCount || 1),
              totalAmount: Number(item.totalAmount || 0),
              status: (item.status as OrderRecord['status']) || 'pending',
              createdAt: null,
            });
          }
        });
      }
    } catch {
      // ignore
    }
    return Array.from(map.values()).slice(0, 30);
  }, [orders, userEmail, open]);

  const savedWishlistProducts = products.filter((p) => wishlistIds.includes(p.id));
  const activeCoupons = coupons.filter((c) => c.active);

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddress.fullName.trim() || !newAddress.address.trim()) return;
    const entry: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: newAddress.label.trim() || 'Home',
      fullName: newAddress.fullName.trim(),
      phone: newAddress.phone.trim(),
      city: newAddress.city.trim(),
      address: newAddress.address.trim(),
      isDefault: addresses.length === 0,
    };
    onSaveAddresses([entry, ...addresses]);
    setNewAddress({ label: 'Home', fullName: '', phone: '', city: '', address: '' });
    setShowAddressForm(false);
  };

  const handleCopyCode = (code: string) => {
    try {
      void navigator.clipboard.writeText(code);
    } catch {
      // ignore
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  const navTabs: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: `Orders (${allOrders.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'wishlist', label: `Wishlist (${savedWishlistProducts.length})`, icon: <Heart className="w-4 h-4" /> },
    { id: 'addresses', label: `Addresses (${addresses.length})`, icon: <MapPin className="w-4 h-4" /> },
    { id: 'coupons', label: `Coupons (${activeCoupons.length})`, icon: <TicketPercent className="w-4 h-4" /> },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="My Account Dashboard"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.25, ease: EASE_PRO }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-[#064E2B] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#E5C143]/20 border border-[#E5C143] flex items-center justify-center shrink-0">
                  <UserIcon className="w-5 h-5 text-[#E5C143]" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold truncate">
                    {isSignedIn ? `Welcome, ${userName || userEmail?.split('@')[0]}` : 'My Account & Orders'}
                  </h2>
                  <p className="text-[11px] text-white/80 truncate">
                    {isSignedIn && userEmail ? userEmail : 'Guest shopper — local orders & saved addresses'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close account modal"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
              {/* Left Sidebar Nav */}
              <nav className="md:w-52 bg-[#FAF7EE] border-b md:border-b-0 md:border-r border-stone-200 p-2.5 flex md:flex-col gap-1 overflow-x-auto shrink-0">
                {navTabs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      tab === item.id
                        ? 'bg-[#064E2B] text-[#E5C143] shadow-xs'
                        : 'text-stone-700 hover:bg-stone-200/70'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>

              {/* Right Content Panel */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {tab === 'dashboard' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-xl bg-[#FAF4DF] border border-[#E5CE8B]">
                        <p className="text-[11px] font-semibold text-stone-600">Orders</p>
                        <p className="text-2xl font-black text-[#064E2B] tabular-nums">{allOrders.length}</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#DCEEE1]/60 border border-[#C5DFCD]">
                        <p className="text-[11px] font-semibold text-stone-600">Wishlist</p>
                        <p className="text-2xl font-black text-[#064E2B] tabular-nums">
                          {savedWishlistProducts.length}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                        <p className="text-[11px] font-semibold text-stone-600">Addresses</p>
                        <p className="text-2xl font-black text-[#064E2B] tabular-nums">{addresses.length}</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                        <p className="text-[11px] font-semibold text-stone-600">Active Coupons</p>
                        <p className="text-2xl font-black text-[#064E2B] tabular-nums">
                          {activeCoupons.length}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-stone-200 bg-white flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs">
                        <Globe className="w-4 h-4 text-[#064E2B]" />
                        <span className="font-bold text-stone-800">Display Currency:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => onCurrencyChange(code)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                              currency === code
                                ? 'bg-[#064E2B] text-[#E5C143] border-[#064E2B]'
                                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                            }`}
                          >
                            {CURRENCIES[code].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {!isSignedIn && (
                      <div className="p-4 rounded-xl bg-[#FAF4DF] border border-[#E5CE8B] flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-stone-700">
                          <p className="font-bold text-[#064E2B]">Sync Orders Across Devices</p>
                          <p>Sign in with your account to keep orders &amp; consultations permanently synced.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSignIn();
                          }}
                          className="anim-button-cycle px-4 py-2 rounded-lg border text-xs font-bold cursor-pointer"
                        >
                          Sign In Now
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {tab === 'orders' && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-extrabold text-stone-900">Your Order History</h3>
                    {allOrders.length === 0 ? (
                      <div className="py-10 text-center rounded-xl border border-dashed border-stone-300 text-xs text-stone-500">
                        No orders placed yet. Add herbal remedies to your cart to place a COD order!
                      </div>
                    ) : (
                      allOrders.map((order) => (
                        <div
                          key={order.orderId}
                          className="p-4 rounded-xl border border-stone-200 bg-white space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-extrabold text-[#064E2B] font-mono">
                                #{order.orderId}
                              </p>
                              <p className="text-[11px] text-stone-500">
                                {order.customerName} · {order.city}
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                                order.status === 'confirmed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : order.status === 'cancelled'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {order.status === 'confirmed' ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : order.status === 'cancelled' ? (
                                <XCircle className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              {order.status}
                            </span>
                          </div>
                          <p className="text-xs text-stone-700 bg-stone-50 rounded-lg p-2.5 border border-stone-100">
                            {order.itemsSummary}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="text-sm font-extrabold text-stone-900 tabular-nums">
                              Total: {formatMoney(order.totalAmount, currency)}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onTrackOrder(order.orderId);
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#064E2B] hover:bg-[#054424] text-white text-[11px] font-bold cursor-pointer"
                              >
                                <Truck className="w-3 h-3 text-[#E5C143]" />
                                <span>Track &amp; Receipt</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {tab === 'wishlist' && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-extrabold text-stone-900">Saved Wishlist Items</h3>
                    {savedWishlistProducts.length === 0 ? (
                      <div className="py-10 text-center rounded-xl border border-dashed border-stone-300 text-xs text-stone-500">
                        No remedies saved yet. Tap the heart icon on any product!
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {savedWishlistProducts.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center gap-3 p-3 rounded-xl border border-stone-200 bg-white"
                          >
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-14 h-14 object-contain bg-stone-50 rounded-lg p-1 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-stone-900 truncate">{p.name}</p>
                              <p className="text-xs font-extrabold text-[#064E2B] tabular-nums">
                                {formatMoney(p.price, currency)}
                              </p>
                              <button
                                type="button"
                                onClick={() => onAddToCart(p, 1)}
                                className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#064E2B] hover:underline cursor-pointer"
                              >
                                <ShoppingCart className="w-3 h-3" />
                                <span>Add to Cart</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === 'addresses' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-stone-900">Saved Shipping Addresses</h3>
                      <button
                        type="button"
                        onClick={() => setShowAddressForm((prev) => !prev)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#064E2B] text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Address</span>
                      </button>
                    </div>

                    {showAddressForm && (
                      <form
                        onSubmit={handleAddAddress}
                        className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5 text-xs"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="Label (Home, Office)"
                            value={newAddress.label}
                            onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                            className="h-9 px-3 rounded-lg border border-stone-300 bg-white"
                          />
                          <input
                            required
                            type="text"
                            placeholder="Recipient Full Name"
                            value={newAddress.fullName}
                            onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                            className="h-9 px-3 rounded-lg border border-stone-300 bg-white"
                          />
                          <input
                            required
                            type="tel"
                            placeholder="Mobile / WhatsApp"
                            value={newAddress.phone}
                            onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                            className="h-9 px-3 rounded-lg border border-stone-300 bg-white"
                          />
                          <input
                            required
                            type="text"
                            placeholder="City"
                            value={newAddress.city}
                            onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                            className="h-9 px-3 rounded-lg border border-stone-300 bg-white"
                          />
                        </div>
                        <textarea
                          required
                          rows={2}
                          placeholder="Complete house / street / sector address..."
                          value={newAddress.address}
                          onChange={(e) => setNewAddress({ ...newAddress, address: e.target.value })}
                          className="w-full p-2.5 rounded-lg border border-stone-300 bg-white"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddressForm(false)}
                            className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-1.5 rounded-lg bg-[#064E2B] text-white font-bold cursor-pointer"
                          >
                            Save Address
                          </button>
                        </div>
                      </form>
                    )}

                    {addresses.length === 0 ? (
                      <div className="py-10 text-center rounded-xl border border-dashed border-stone-300 text-xs text-stone-500">
                        Save your delivery address for 1-click checkout next time.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {addresses.map((addr) => (
                          <div
                            key={addr.id}
                            className={`p-3.5 rounded-xl border bg-white space-y-1 text-xs ${
                              addr.isDefault ? 'border-[#064E2B] ring-1 ring-[#064E2B]/20' : 'border-stone-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-[#064E2B]">{addr.label}</span>
                              <button
                                type="button"
                                onClick={() => onSaveAddresses(addresses.filter((a) => a.id !== addr.id))}
                                className="text-stone-400 hover:text-red-600 cursor-pointer"
                                aria-label="Delete address"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="font-bold text-stone-900">{addr.fullName}</p>
                            <p className="text-stone-600">{addr.phone}</p>
                            <p className="text-stone-600">{addr.address}, {addr.city}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === 'coupons' && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-extrabold text-stone-900">Available Promo Coupons</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeCoupons.map((c) => (
                        <div
                          key={c.code}
                          className="p-4 rounded-xl border-2 border-dashed border-[#064E2B]/35 bg-[#FAF4DF]/60 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-black text-[#064E2B] tracking-wider">
                              {c.code}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#064E2B] text-[#E5C143] text-[10px] font-bold">
                              {c.type === 'percent'
                                ? `${c.value}% OFF`
                                : c.type === 'fixed'
                                  ? `Rs. ${c.value} OFF`
                                  : 'FREE SHIP'}
                            </span>
                          </div>
                          <p className="text-xs text-stone-700">{c.description}</p>
                          {c.minSpend > 0 && (
                            <p className="text-[11px] text-stone-500">
                              Min spend: Rs. {c.minSpend.toLocaleString()}
                            </p>
                          )}
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleCopyCode(c.code)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-[11px] font-bold text-stone-800 cursor-pointer"
                            >
                              {copiedCode === c.code ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>{copiedCode === c.code ? 'Copied!' : 'Copy'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onApplyCouponAndOpenCart(c.code);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#064E2B] text-white text-[11px] font-bold cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3 text-[#E5C143]" />
                              <span>Apply in Cart</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
