import { useState, useMemo, useEffect, useRef, FormEvent, ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_PRO } from '../MotionPrimitives';
import {
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Package,
  Settings,
  ShoppingBag,
  Mail,
  Calendar,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  LogOut,
  Store,
  Search,
  ImagePlus,
  Loader2,
  Sparkles,
  TicketPercent,
  Download,
  TrendingUp,
} from 'lucide-react';

import {
  ProductItem,
  StoreSettings,
  HEALTH_CATEGORIES,
  HealthCategoryId,
} from '../../data/catalog';
import { sendOrderAcceptedEmailToCustomer } from '../../lib/email';
import {
  CouponType,
  DEFAULT_COUPONS,
  InventoryEntry,
  WooCoupon,
  exportObjectsToCsv,
  getProductInventory,
  loadCoupons,
  loadInventoryMap,
  saveCoupons,
  saveInventoryMap,
} from '../../lib/woocommerce';

export interface AdminOrderEntry {
  orderId: string;
  userId?: string;
  customerName: string;
  customerEmail?: string;
  phone: string;
  city: string;
  address: string;
  itemsSummary: string;
  itemsCount: number;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'dispatched';
  createdAt: string;
}

export interface AdminContactEntry {
  id: string;
  email: string;
  message: string;
  status: 'new' | 'resolved';
  createdAt: string;
}

export interface AdminConsultEntry {
  consultId: string;
  userId?: string;
  patientName: string;
  phone: string;
  concern: string;
  slot: string;
  notes?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
}

interface BackendSectionProps {
  products: ProductItem[];
  storeSettings: StoreSettings;
  onUpdateProducts: (updated: ProductItem[]) => void;
  onUpdateStoreSettings: (updated: StoreSettings) => void;
  onResetFactoryProducts: () => void;
  onGoToStorefront: () => void;
  isModal?: boolean;
  onClose?: () => void;
  adminCloudReady?: boolean;
  cloudSyncing?: boolean;
  hasPendingCloudPublish?: boolean;
  currentGoogleEmail?: string | null;
  onConnectAdminGoogle?: () => void;
  onPublishCloudNow?: () => void;
  coupons?: WooCoupon[];
  onUpdateCoupons?: (updated: WooCoupon[]) => void;
  inventoryMap?: Record<string, InventoryEntry>;
  onUpdateInventoryMap?: (updated: Record<string, InventoryEntry>) => void;
}

function deriveReadableNameFromFilename(fileName: string): string {
  const base = fileName.replace(/\.[^/.]+$/, '');
  const lower = base.toLowerCase();
  if (
    /^(img|dsc|pxl|pic|photo|image|screenshot|whatsapp|vid|capture|untitled|file)[-_ ]*\d*/i.test(lower) ||
    /^\d+$/.test(base.trim())
  ) {
    return '';
  }
  const cleaned = base
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 3 || cleaned.length > 60) return '';
  return cleaned
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

async function compressGalleryImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 580;
        let width = img.naturalWidth || 580;
        let height = img.naturalHeight || 580;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * maxDim) / width));
            width = maxDim;
          } else {
            width = Math.max(1, Math.round((width * maxDim) / height));
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        if (dataUrl.length > 360000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        }
        if (dataUrl.length > 360000) {
          canvas.width = Math.max(1, Math.round(width * 0.75));
          canvas.height = Math.max(1, Math.round(height * 0.75));
          const resizedCtx = canvas.getContext('2d');
          if (resizedCtx) {
            resizedCtx.drawImage(img, 0, 0, canvas.width, canvas.height);
            dataUrl = canvas.toDataURL('image/jpeg', 0.6);
          }
        }
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load selected image'));
    };
    img.src = objectUrl;
  });
}

async function fetchJsonWithRetry<T>(
  url: string,
  init?: RequestInit,
  maxRetries = 2
): Promise<{ status: number; ok: boolean; data: T | null; isNonJson: boolean }> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const resp = await fetch(url, {
        cache: 'no-store',
        credentials: 'same-origin',
        ...init,
      });
      const rawText = await resp.text();
      try {
        const parsed = rawText ? (JSON.parse(rawText) as T) : null;
        return { status: resp.status, ok: resp.ok, data: parsed, isNonJson: false };
      } catch {
        if ((resp.status >= 500 || resp.status === 0) && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 700));
          continue;
        }
        return { status: resp.status, ok: false, data: null, isNonJson: true };
      }
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
    }
  }
  throw lastError || new Error('Network error');
}

export function BackendSection({
  products,
  storeSettings,
  onUpdateProducts,
  onUpdateStoreSettings,
  onResetFactoryProducts,
  onGoToStorefront,
  isModal = false,
  onClose,
  adminCloudReady = false,
  cloudSyncing = false,
  hasPendingCloudPublish = false,
  currentGoogleEmail = null,
  onConnectAdminGoogle,
  onPublishCloudNow,
  onUpdateCoupons,
  onUpdateInventoryMap,
}: BackendSectionProps) {
  // Authentication gate state (always starts locked on every visit)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [requiresSetup, setRequiresSetup] = useState<boolean>(false);
  const [authCheckingStatus, setAuthCheckingStatus] = useState<boolean>(true);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);

  const isUnlocked = Boolean(adminToken);

  useEffect(() => {
    try {
      localStorage.removeItem('mrherbal_admin_authenticated');
      sessionStorage.removeItem('mrherbal_admin_authenticated');
    } catch {
      // ignore storage restrictions
    }

    let cancelled = false;
    fetchJsonWithRetry<{ requiresSetup?: boolean }>('/api/admin/status')
      .then((res) => {
        if (!cancelled && res.ok && res.data) {
          setRequiresSetup(Boolean(res.data.requiresSetup));
        }
      })
      .catch(() => {
        if (!cancelled) setRequiresSetup(false);
      })
      .finally(() => {
        if (!cancelled) setAuthCheckingStatus(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Active dashboard tab
  const [activeTab, setActiveTab] = useState<
    'products' | 'settings' | 'orders' | 'messages' | 'consultations' | 'woocommerce'
  >('products');

  // WooCommerce Pro local/synced state
  const [wooCoupons, setWooCoupons] = useState<WooCoupon[]>(() => loadCoupons());
  const [wooInventory, setWooInventory] = useState<Record<string, InventoryEntry>>(() => loadInventoryMap());
  const [newCoupon, setNewCoupon] = useState<{
    code: string;
    type: CouponType;
    value: string;
    minSpend: string;
    description: string;
  }>({
    code: '',
    type: 'percent',
    value: '10',
    minSpend: '0',
    description: '',
  });

  // Product editing local draft
  const [localProducts, setLocalProducts] = useState<ProductItem[]>(products);
  useEffect(() => {
    setLocalProducts(products);
  }, [products]);

  const [productSearch, setProductSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<HealthCategoryId>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const addGalleryInputRef = useRef<HTMLInputElement>(null);
  const toolbarGalleryInputRef = useRef<HTMLInputElement>(null);
  const rowGalleryInputRef = useRef<HTMLInputElement>(null);
  const editingImageProductIdRef = useRef<string | null>(null);

  // Store settings local draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  useEffect(() => {
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  // Loaded data for orders, messages, consults from localStorage cache
  const [ordersList, setOrdersList] = useState<AdminOrderEntry[]>(() => {
    try {
      const raw = localStorage.getItem('mrherbal_admin_all_orders');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [messagesList, setMessagesList] = useState<AdminContactEntry[]>(() => {
    try {
      const raw = localStorage.getItem('mrherbal_admin_messages');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [consultsList, setConsultsList] = useState<AdminConsultEntry[]>(() => {
    try {
      const raw = localStorage.getItem('mrherbal_admin_consults');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // New product form state
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'Piles & Gut Care' as Exclude<HealthCategoryId, 'all'>,
    section: 'bestseller' as ProductItem['section'],
    price: 950,
    originalPrice: 1250,
    discountBadge: '-24% OFF',
    weight: '50 Tablets / 100g',
    description: 'Traditional classical Unani botanical formulation.',
    image: '',
  });
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [imageStatusNote, setImageStatusNote] = useState<string | null>(null);

  // Handle password submission (login or first-run setup)
  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanPass = passwordInput.trim();
    if (!cleanPass || authSubmitting) return;

    if (requiresSetup && cleanPass !== confirmPasswordInput.trim()) {
      setAuthError('Dono password match nahi kar rahe. Dobara check karein.');
      setShakeCount((c) => c + 1);
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const endpoint = requiresSetup ? '/api/admin/setup' : '/api/admin/login';
      let result = await fetchJsonWithRetry<{
        ok?: boolean;
        token?: string;
        requiresSetup?: boolean;
        error?: string;
      }>(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: cleanPass }),
      });

      // If client was stuck on setup form while server already had a configured password,
      // switch back to normal login mode and verify the entered password against /api/admin/login.
      if (
        requiresSetup &&
        !result.ok &&
        !result.isNonJson &&
        (result.status === 409 || result.data?.requiresSetup === false)
      ) {
        setRequiresSetup(false);
        setConfirmPasswordInput('');
        result = await fetchJsonWithRetry<{
          ok?: boolean;
          token?: string;
          requiresSetup?: boolean;
          error?: string;
        }>('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: cleanPass }),
        });
      }

      const { status, ok, data, isNonJson } = result;

      if (ok && data?.ok && data.token) {
        setAdminToken(data.token);
        setRequiresSetup(false);
        setPasswordInput('');
        setConfirmPasswordInput('');
        setAuthError(null);
      } else if (isNonJson) {
        setAuthError(
          status === 404 || status === 200
            ? 'Backend API is link par active nahi ya purana version chal raha hai — page refresh karein (ya Publish/Share link ko update karein).'
            : `Server se rabta toot gaya (HTTP ${status || 'error'}). Page refresh karke dobara koshish karein.`
        );
        setShakeCount((c) => c + 1);
      } else {
        if (typeof data?.requiresSetup === 'boolean') {
          setRequiresSetup(data.requiresSetup);
        }
        setAuthError(
          data?.error || 'Ghalat Password! Sirf authorized admin hi backend open kar sakta hai.'
        );
        setShakeCount((c) => c + 1);
      }
    } catch {
      setAuthError('Server se rabta nahi ho saka. Page refresh karke dobara koshish karein.');
      setShakeCount((c) => c + 1);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLock = () => {
    setAdminToken(null);
    setPasswordInput('');
    setConfirmPasswordInput('');
    setAuthError(null);
  };

  const handleExitBackend = () => {
    handleLock();
    if (isModal && onClose) {
      onClose();
    } else {
      onGoToStorefront();
    }
  };

  // Product tab handlers
  const handleProductChange = (
    id: string,
    field: keyof ProductItem,
    value: string | number
  ) => {
    setLocalProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleSaveAllProducts = () => {
    onUpdateProducts(localProducts);
    if (!adminCloudReady && onConnectAdminGoogle) {
      onConnectAdminGoogle();
      setSaveSuccessMsg('Products save ho gayin — ab Google account verify karein taa ke sab ke link par show hon!');
    } else {
      setSaveSuccessMsg('Products, photos aur prices live cloud par save ho gayin!');
    }
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  const handleDeleteProduct = (id: string, name: string) => {
    if (window.confirm(`Kya aap waqai "${name}" ko catalog se hatana chahte hain?`)) {
      const updated = localProducts.filter((p) => p.id !== id);
      setLocalProducts(updated);
      onUpdateProducts(updated);
      setSaveSuccessMsg(`Product "${name}" deleted.`);
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    }
  };

  const handleNewProductGalleryChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setShowAddModal(true);
    setImageStatusNote(null);
    setAnalyzingImage(true);
    try {
      const dataUrl = await compressGalleryImageToDataUrl(file);
      const fallbackName = deriveReadableNameFromFilename(file.name);

      setNewProduct((prev) => ({
        ...prev,
        image: dataUrl,
        name: prev.name.trim() ? prev.name : fallbackName,
      }));

      if (adminToken) {
        const resp = await fetch('/api/analyze-product-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType: 'image/jpeg',
            fileName: file.name,
          }),
        });

        const data = (await resp.json()) as {
          ok?: boolean;
          configured?: boolean;
          result?: {
            name?: string;
            category?: string;
            weight?: string;
            description?: string;
          };
          error?: string;
        };

        if (resp.ok && data.ok && data.result) {
          const validCat = HEALTH_CATEGORIES.find(
            (c) => c.id === data.result?.category || c.label === data.result?.category
          );
          setNewProduct((prev) => ({
            ...prev,
            image: dataUrl,
            name: data.result?.name?.trim() || prev.name,
            category: (validCat?.id as Exclude<HealthCategoryId, 'all'>) || prev.category,
            weight: data.result?.weight?.trim() || prev.weight,
            description: data.result?.description?.trim() || prev.description,
          }));
          setImageStatusNote(
            `Tasveer se product ka naam auto-fill ho gaya: "${data.result.name || 'Detected'}"`
          );
          return;
        }
      }

      if (fallbackName) {
        setImageStatusNote(`Photo gallery se shamil ho gayi aur file se naam "${fallbackName}" bhar diya gaya.`);
      } else {
        setImageStatusNote('Photo gallery se shamil ho gayi. Product ka naam neeche tasdeeq ya darj karein.');
      }
    } catch {
      setImageStatusNote('Tasveer load nahi ho saki. Dobara koi valid photo chunein.');
    } finally {
      setAnalyzingImage(false);
    }
  };

  const handleRowGalleryChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = editingImageProductIdRef.current;
    e.target.value = '';
    editingImageProductIdRef.current = null;
    if (!file || !targetId) return;

    try {
      const dataUrl = await compressGalleryImageToDataUrl(file);
      const updated = localProducts.map((p) => (p.id === targetId ? { ...p, image: dataUrl } : p));
      setLocalProducts(updated);
      onUpdateProducts(updated);
      setSaveSuccessMsg('Product ki gallery photo update ho gayi!');
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch {
      setSaveSuccessMsg('Photo update nahi ho saki. Valid image file chunein.');
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    }
  };

  const handleAddProduct = (e: FormEvent) => {
    e.preventDefault();
    if (!newProduct.name.trim()) return;

    const id = `custom-prod-${Date.now()}`;
    const created: ProductItem = {
      id,
      name: newProduct.name.trim(),
      category: newProduct.category,
      section: newProduct.section,
      price: Number(newProduct.price) || 500,
      originalPrice: Number(newProduct.originalPrice) || Number(newProduct.price),
      discountBadge: newProduct.discountBadge.trim() || undefined,
      weight: newProduct.weight.trim() || 'Standard Pack',
      description: newProduct.description.trim() || 'Karar Matab pure formulation',
      image: newProduct.image || '/assets/extracted/best_1.png',
      rating: 4.9,
      reviewsCount: 1,
      ingredients: ['Natural Raw Herbs', 'Botanical Distillate'],
      dosage: '1 dose twice daily after meals.',
    };

    const updated = [created, ...localProducts];
    setLocalProducts(updated);
    onUpdateProducts(updated);
    setShowAddModal(false);
    setImageStatusNote(null);
    setNewProduct({
      name: '',
      category: 'Piles & Gut Care',
      section: 'bestseller',
      price: 950,
      originalPrice: 1250,
      discountBadge: '-24% OFF',
      weight: '50 Tablets / 100g',
      description: 'Traditional classical Unani botanical formulation.',
      image: '',
    });
    setSaveSuccessMsg(`Naya product "${created.name}" kamyabi se shamil ho gaya!`);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    onUpdateStoreSettings(settingsDraft);
    if (!adminCloudReady && onConnectAdminGoogle) {
      onConnectAdminGoogle();
      setSaveSuccessMsg('Settings save ho gayin — Google admin verify karne par har link par update ho jayin gi!');
    } else {
      setSaveSuccessMsg('Storefront settings live cloud par update ho gayin!');
    }
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  const handleUpdateOrderStatus = (
    orderId: string,
    status: AdminOrderEntry['status']
  ) => {
    const targetOrder = ordersList.find((o) => o.orderId === orderId);
    const updated = ordersList.map((o) =>
      o.orderId === orderId ? { ...o, status } : o
    );
    setOrdersList(updated);
    try {
      localStorage.setItem('mrherbal_admin_all_orders', JSON.stringify(updated));
    } catch {
      // ignore
    }

    if (status === 'confirmed' && targetOrder) {
      if (targetOrder.customerEmail) {
        void sendOrderAcceptedEmailToCustomer(targetOrder).then((res) => {
          setSaveSuccessMsg(
            res.status === 'sent'
              ? `Order #${orderId} accepted & confirmation email dispatched to ${targetOrder.customerEmail}!`
              : `Order #${orderId} confirmed! Acceptance notification queued for ${targetOrder.customerEmail}.`
          );
          setTimeout(() => setSaveSuccessMsg(null), 4000);
        });
      } else {
        setSaveSuccessMsg(`Order #${orderId} confirmed!`);
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      }
    }
  };

  const handleDeleteOrder = (orderId: string) => {
    const updated = ordersList.filter((o) => o.orderId !== orderId);
    setOrdersList(updated);
    try {
      localStorage.setItem('mrherbal_admin_all_orders', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleUpdateMessageStatus = (id: string, status: 'new' | 'resolved') => {
    const updated = messagesList.map((m) =>
      m.id === id ? { ...m, status } : m
    );
    setMessagesList(updated);
    try {
      localStorage.setItem('mrherbal_admin_messages', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleDeleteMessage = (id: string) => {
    const updated = messagesList.filter((m) => m.id !== id);
    setMessagesList(updated);
    try {
      localStorage.setItem('mrherbal_admin_messages', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleUpdateConsultStatus = (
    consultId: string,
    status: AdminConsultEntry['status']
  ) => {
    const updated = consultsList.map((c) =>
      c.consultId === consultId ? { ...c, status } : c
    );
    setConsultsList(updated);
    try {
      localStorage.setItem('mrherbal_admin_consults', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const filteredProducts = useMemo(() => {
    const q = productSearch.toLowerCase();
    return localProducts.filter((p) => {
      if (!p) return false;
      const nameStr = typeof p.name === 'string' ? p.name.toLowerCase() : '';
      const catStr = typeof p.category === 'string' ? p.category.toLowerCase() : '';
      const matchSearch = nameStr.includes(q) || catStr.includes(q);
      const matchCategory =
        filterCategory === 'all' || p.category === filterCategory;
      return matchSearch && matchCategory;
    });
  }, [localProducts, productSearch, filterCategory]);

  /* ---------------- 1. PASSWORD LOCK SCREEN ---------------- */
  if (!isUnlocked) {
    const lockCard = (
      <motion.div
        key={`lock-card-${shakeCount}`}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={
          shakeCount > 0
            ? { opacity: 1, scale: 1, y: 0, x: [-7, 7, -5, 5, -2, 2, 0] }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: shakeCount > 0 ? 0.36 : 0.28, ease: EASE_PRO }}
        className="w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden relative"
      >
        {isModal && onClose && (
          <button
            type="button"
            onClick={handleExitBackend}
            aria-label="Close"
            className="absolute right-3.5 top-3.5 z-20 text-white/80 hover:text-white p-1 rounded-lg cursor-pointer"
          >
            ✕
          </button>
        )}
        {/* Header */}
        <div className="bg-[#064E2B] px-6 py-6 text-white text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#E5C143] text-[#064E2B] flex items-center justify-center mb-3 shadow-md">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Admin Backend Portal</h1>
          <p className="text-xs text-emerald-100/90 mt-1">
            {requiresSetup
              ? 'Pehli Martaba Admin Password Set Karein'
              : 'Karar Matab Management & Data Control'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
          <p className="text-xs text-stone-600 text-center leading-relaxed">
            {requiresSetup
              ? 'Backend suraksha ke liye apna admin password banayein (kam az kam 6 huroof). Har martaba backend kholne par yehi password manga jaye ga.'
              : 'Har martaba backend mein dakhil hone ke liye apna admin password darj karein.'}
          </p>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-xs font-semibold text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{authError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-stone-700 mb-1.5"
            >
              {requiresSetup ? 'Naya Admin Password' : 'Admin Password'}
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={requiresSetup ? 6 : 1}
                autoFocus
                autoComplete="off"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (authError) setAuthError(null);
                }}
                placeholder={requiresSetup ? 'Kam az kam 6 huroof likhein...' : 'Password darj karein...'}
                className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-stone-300 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {requiresSetup && (
            <div>
              <label
                htmlFor="admin-password-confirm"
                className="block text-xs font-semibold text-stone-700 mb-1.5"
              >
                Password Dobara Likhein (Confirm)
              </label>
              <input
                id="admin-password-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="off"
                value={confirmPasswordInput}
                onChange={(e) => {
                  setConfirmPasswordInput(e.target.value);
                  if (authError) setAuthError(null);
                }}
                placeholder="Password confirm karein..."
                className="w-full h-11 px-3.5 rounded-lg border border-stone-300 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/15"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={authSubmitting}
            className="w-full py-3 rounded-lg bg-[#064E2B] hover:bg-[#054424] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <ShieldCheck className="w-4 h-4 text-[#E5C143]" />
            <span>
              {authSubmitting
                ? 'Verify ho raha hai...'
                : requiresSetup
                ? 'Set Password & Unlock Backend'
                : 'Unlock Backend'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExitBackend}
            className="w-full py-2.5 rounded-lg border border-stone-200 text-stone-600 hover:text-[#064E2B] hover:bg-stone-50 text-xs font-semibold transition-colors cursor-pointer"
          >
            {isModal ? 'Band Karein (Close Box)' : 'Wapas Storefront Par Jayein'}
          </button>
        </form>
      </motion.div>
    );

    if (isModal) {
      return (
        <motion.div
          key="backend-lock-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
        >
          {lockCard}
        </motion.div>
      );
    }

    return (
      <section className="min-h-screen flex items-center justify-center bg-[#F6F4EF] py-12 px-4 sm:px-6">
        {lockCard}
      </section>
    );
  }

  /* ---------------- 2. UNLOCKED BACKEND DASHBOARD ---------------- */
  const dashboardInner = (
    <div className={isModal ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6'}>
      {/* Top Control Bar */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#064E2B] text-[#E5C143] flex items-center justify-center shadow-xs">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-stone-900 tracking-tight">
                Karar Matab Admin Backend
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#DCEEE1] text-[#064E2B]">
                Authenticated
              </span>
            </div>
            <p className="text-xs text-stone-500">
              Logged in as <span className="font-semibold text-stone-700">Asad Shahnawaz</span> · Tamam tabdali live storefront par muntiqal hoti hain.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {adminCloudReady ? (
            <button
              type="button"
              onClick={() => onPublishCloudNow?.()}
              disabled={cloudSyncing}
              className="px-3 py-2 rounded-lg bg-[#DCEEE1] hover:bg-[#cde7d4] text-[#064E2B] border border-[#064E2B]/25 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              {cloudSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{cloudSyncing ? 'Cloud Syncing...' : 'Live Cloud Sync ON'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onConnectAdminGoogle?.()}
              className="px-3.5 py-2 rounded-lg bg-[#E5C143] hover:bg-[#D4AF31] text-[#112A1B] text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                {hasPendingCloudPublish ? 'Publish Images Live (Google Connect)' : 'Connect Google Admin (Sab Links Sync)'}
              </span>
            </button>
          )}

          {isModal && onClose && (
            <button
              type="button"
              onClick={handleExitBackend}
              className="px-3.5 py-2 rounded-lg bg-[#064E2B] hover:bg-[#054424] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Close Box
            </button>
          )}

          <button
            type="button"
            onClick={handleExitBackend}
            className="px-3.5 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Store className="w-4 h-4 text-[#064E2B]" />
            <span>View Storefront</span>
          </button>

          <button
            type="button"
            onClick={handleLock}
            className="px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Lock Backend</span>
          </button>
        </div>
      </div>

      {!adminCloudReady && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Sab ke link &amp; har email par images dikhane ke liye:</span>{' '}
              {currentGoogleEmail
                ? `Abhi aap "${currentGoogleEmail}" se connected hain. Live website update karne ke liye Admin Gmail (asadshahnawaz117@gmail.com) connect karein.`
                : 'Backend se lagayi gayi images aur tabdali sab visitors ko dikhane ke liye apna Admin Google account (asadshahnawaz117@gmail.com) connect karein.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onConnectAdminGoogle?.()}
            className="px-3.5 py-2 rounded-lg bg-[#064E2B] hover:bg-[#054424] text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
          >
            {hasPendingCloudPublish ? 'Connect & Publish Images Now' : 'Google Admin Connect Karein'}
          </button>
        </div>
      )}


        {/* Global Feedback Banner */}
        <AnimatePresence>
          {saveSuccessMsg && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE_PRO }}
              className="p-3.5 rounded-xl bg-[#064E2B] text-white flex items-center justify-between text-xs sm:text-sm font-semibold shadow-md"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#E5C143]" />
                <span>{saveSuccessMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setSaveSuccessMsg(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              {
                id: 'products' as const,
                icon: Package,
                label: `Products & Prices (${localProducts.length})`,
              },
              {
                id: 'settings' as const,
                icon: Settings,
                label: 'Storefront Settings',
              },
              {
                id: 'orders' as const,
                icon: ShoppingBag,
                label: `Customer Orders (${ordersList.length})`,
              },
              {
                id: 'messages' as const,
                icon: Mail,
                label: `Contact Messages (${messagesList.length})`,
              },
              {
                id: 'consultations' as const,
                icon: Calendar,
                label: `Hakeem Consults (${consultsList.length})`,
              },
              {
                id: 'woocommerce' as const,
                icon: TicketPercent,
                label: `WooCommerce (${wooCoupons.length})`,
              },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-white shadow-xs'
                    : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="backend-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#064E2B] z-0"
                  />
                )}
                <Icon className="w-4 h-4 text-[#E5C143] relative z-10" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: PRODUCTS & PRICES MANAGEMENT */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            {/* Toolbar */}
            <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative min-w-[200px] flex-1">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product name..."
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-stone-300 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#064E2B]"
                  />
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value as HealthCategoryId)}
                  className="h-10 px-3 rounded-lg border border-stone-300 text-xs text-stone-800 bg-white focus:outline-none focus:border-[#064E2B]"
                >
                  <option value="all">All Categories</option>
                  {HEALTH_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={toolbarGalleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleNewProductGalleryChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => toolbarGalleryInputRef.current?.click()}
                  className="px-3.5 py-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#064E2B] border border-[#064E2B]/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 text-[#064E2B]" />
                  <span>Gallery se Add</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#064E2B] hover:bg-[#054424] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Naya Product Shamil Karein</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveAllProducts}
                  className="px-4 py-2.5 rounded-lg bg-[#E5C143] hover:bg-[#D4AF31] text-[#112A1B] text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Tabdali</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Kya aap factory catalog reset karna chahte hain?')) {
                      onResetFactoryProducts();
                      setLocalProducts(products);
                      setSaveSuccessMsg('Catalog factory defaults par reset ho gaya.');
                    }
                  }}
                  title="Reset to factory catalog"
                  className="p-2.5 rounded-lg border border-stone-300 hover:bg-stone-100 text-stone-600 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Products List Table */}
            <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-bold text-[11px]">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Price (Rs.)</th>
                      <th className="py-3 px-4">Original (Rs.)</th>
                      <th className="py-3 px-4">Badge</th>
                      <th className="py-3 px-4">Pack Size</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-stone-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5 min-w-[240px]">
                            <button
                              type="button"
                              onClick={() => {
                                editingImageProductIdRef.current = p.id;
                                rowGalleryInputRef.current?.click();
                              }}
                              title="Gallery se nayi photo lagayein"
                              className="group relative w-11 h-11 rounded-lg overflow-hidden bg-[#F6F6F6] border border-stone-200 shrink-0 cursor-pointer"
                            >
                              <img
                                src={p.image}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain p-0.5"
                              />
                              <span className="absolute inset-0 bg-black/55 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <ImagePlus className="w-3.5 h-3.5" />
                              </span>
                            </button>
                            <input
                              type="text"
                              value={p.name}
                              onChange={(e) =>
                                handleProductChange(p.id, 'name', e.target.value)
                              }
                              className="w-full font-bold text-stone-900 border border-transparent hover:border-stone-300 focus:border-[#064E2B] rounded px-1.5 py-1 text-xs"
                            />
                          </div>
                        </td>

                        <td className="py-3 px-4 min-w-[150px]">
                          <select
                            value={p.category}
                            onChange={(e) =>
                              handleProductChange(
                                p.id,
                                'category',
                                e.target.value as Exclude<HealthCategoryId, 'all'>
                              )
                            }
                            className="w-full px-2 py-1 rounded border border-stone-200 bg-white text-xs text-stone-700"
                          >
                            {HEALTH_CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 px-4 w-28">
                          <input
                            type="number"
                            min="0"
                            step="10"
                            value={p.price}
                            onChange={(e) =>
                              handleProductChange(
                                p.id,
                                'price',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-full font-extrabold text-[#064E2B] border border-stone-300 focus:border-[#064E2B] rounded px-2 py-1 text-xs tabular-nums"
                          />
                        </td>

                        <td className="py-3 px-4 w-28">
                          <input
                            type="number"
                            min="0"
                            step="10"
                            value={p.originalPrice ?? p.price}
                            onChange={(e) =>
                              handleProductChange(
                                p.id,
                                'originalPrice',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-full text-stone-500 border border-stone-200 focus:border-[#064E2B] rounded px-2 py-1 text-xs tabular-nums"
                          />
                        </td>

                        <td className="py-3 px-4 w-28">
                          <input
                            type="text"
                            value={p.discountBadge || ''}
                            placeholder="-25% OFF"
                            onChange={(e) =>
                              handleProductChange(p.id, 'discountBadge', e.target.value)
                            }
                            className="w-full text-xs border border-stone-200 focus:border-[#064E2B] rounded px-2 py-1 font-semibold text-red-600"
                          />
                        </td>

                        <td className="py-3 px-4 w-32">
                          <input
                            type="text"
                            value={p.weight}
                            onChange={(e) =>
                              handleProductChange(p.id, 'weight', e.target.value)
                            }
                            className="w-full text-xs border border-stone-200 focus:border-[#064E2B] rounded px-2 py-1 text-stone-600"
                          />
                        </td>

                        <td className="py-3 px-4 text-center w-16">
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            title="Delete Product"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredProducts.length === 0 && (
                <div className="py-12 text-center text-xs text-stone-500">
                  Koi product nahi mila. Search ya filter tabdeel karein.
                </div>
              )}

              <input
                ref={rowGalleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleRowGalleryChange}
                className="hidden"
              />
            </div>
          </div>
        )}

        {/* TAB 2: STOREFRONT SETTINGS */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-xs max-w-2xl space-y-5">
            <div>
              <h2 className="text-base font-bold text-stone-900">Storefront Live Settings</h2>
              <p className="text-xs text-stone-500">
                Top announcement strip aur WhatsApp number yahan se tabdeel karein.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Announcement Bar Strip Text (Top Green Bar)
                </label>
                <input
                  type="text"
                  required
                  value={settingsDraft.announcementText}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })
                  }
                  className="w-full h-10 px-3.5 rounded-lg border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-[#064E2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Official WhatsApp Contact / Order Desk
                </label>
                <input
                  type="text"
                  required
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  placeholder="+92 300 4829104"
                  className="w-full h-10 px-3.5 rounded-lg border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-[#064E2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Brand Tagline
                </label>
                <input
                  type="text"
                  required
                  value={settingsDraft.brandTagline}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, brandTagline: e.target.value })
                  }
                  className="w-full h-10 px-3.5 rounded-lg border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-[#064E2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Free Nationwide Delivery Threshold (Rs.)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  required
                  value={settingsDraft.freeDeliveryThreshold}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      freeDeliveryThreshold: Number(e.target.value) || 2000,
                    })
                  }
                  className="w-full h-10 px-3.5 rounded-lg border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-[#064E2B]"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-[#064E2B] hover:bg-[#054424] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Save Settings
              </button>
            </form>

            <div className="pt-4 border-t border-stone-200">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-[#064E2B]/20 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-[#064E2B] shrink-0 mt-0.5" />
                <div className="text-xs text-stone-700 leading-relaxed">
                  <p className="font-bold text-[#064E2B]">Admin Backend Password</p>
                  <p className="mt-0.5">
                    Har martaba Backend kholne par ek hi server password manga jata hai. Password tabdeel karne ke liye AI Studio ke{' '}
                    <span className="font-semibold text-stone-900">Settings &gt; Secrets &gt; ADMIN_PASSWORD</span>{' '}
                    ko update karein aur app refresh karein.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CUSTOMER ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-stone-900">Cash on Delivery Orders</h2>
                <p className="text-xs text-stone-500">
                  Customers ki janib se place kiye gaye orders ka record.
                </p>
              </div>
            </div>

            {ordersList.length === 0 ? (
              <div className="py-14 text-center space-y-2 text-stone-500 text-xs">
                <ShoppingBag className="w-8 h-8 mx-auto text-stone-300" />
                <p>Abhi tak koi order darj nahi hua.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 font-bold text-stone-600 uppercase text-[11px]">
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">City / Address</th>
                      <th className="py-3 px-4">Items Summary</th>
                      <th className="py-3 px-4">Total</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {ordersList.map((ord) => (
                      <tr key={ord.orderId} className="hover:bg-stone-50/50">
                        <td className="py-3 px-4 font-mono font-bold text-stone-900 whitespace-nowrap">
                          {ord.orderId}
                        </td>
                        <td className="py-3 px-4 min-w-[160px]">
                          <p className="font-bold text-stone-900">{ord.customerName}</p>
                          <p className="text-stone-500">{ord.phone}</p>
                          {ord.customerEmail && (
                            <p className="text-[11px] text-[#064E2B] truncate max-w-[180px]">
                              {ord.customerEmail}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 min-w-[160px]">
                          <p className="font-semibold text-stone-800">{ord.city}</p>
                          <p className="text-stone-500 line-clamp-1">{ord.address}</p>
                        </td>
                        <td className="py-3 px-4 max-w-[240px]">
                          <p className="text-stone-700 line-clamp-2">{ord.itemsSummary}</p>
                        </td>
                        <td className="py-3 px-4 font-bold text-[#064E2B] whitespace-nowrap">
                          Rs. {Number(ord.totalAmount || 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              handleUpdateOrderStatus(
                                ord.orderId,
                                e.target.value as AdminOrderEntry['status']
                              )
                            }
                            className={`px-2 py-1 rounded text-xs font-bold border ${
                              ord.status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                : ord.status === 'dispatched'
                                ? 'bg-blue-50 text-blue-700 border-blue-300'
                                : ord.status === 'cancelled'
                                ? 'bg-red-50 text-red-700 border-red-300'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                            }`}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="dispatched">Dispatched</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            {ord.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(ord.orderId, 'confirmed')}
                                className="px-2 py-1 rounded bg-[#064E2B] hover:bg-[#054424] text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                Accept Order
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(ord.orderId)}
                              className="p-1 rounded text-stone-400 hover:text-red-600 cursor-pointer"
                              title="Delete Order"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CONTACT MESSAGES */}
        {activeTab === 'messages' && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-stone-900">Contact Us Messages</h2>
                <p className="text-xs text-stone-500">
                  Customers ki janib se contact form se bheyje gaye messages.
                </p>
              </div>
            </div>

            {messagesList.length === 0 ? (
              <div className="py-14 text-center space-y-2 text-stone-500 text-xs">
                <Mail className="w-8 h-8 mx-auto text-stone-300" />
                <p>Abhi tak koi message receive nahi hua.</p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {messagesList.map((msg) => (
                  <div key={msg.id} className="p-4 hover:bg-stone-50/50 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#064E2B] bg-[#DCEEE1] px-2 py-0.5 rounded">
                          #{msg.id}
                        </span>
                        <span className="font-bold text-sm text-stone-900">{msg.email}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-stone-400">
                          {new Date(msg.createdAt).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateMessageStatus(
                              msg.id,
                              msg.status === 'new' ? 'resolved' : 'new'
                            )
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            msg.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {msg.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="p-1 text-stone-400 hover:text-red-600"
                          title="Delete message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-stone-700 bg-stone-50 p-3 rounded-lg border border-stone-200 leading-relaxed">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: HAKEEM CONSULTATIONS */}
        {activeTab === 'consultations' && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200">
              <h2 className="text-base font-bold text-stone-900">Hakeem Remedy Sessions</h2>
              <p className="text-xs text-stone-500">
                Mareezon ki book kiye gaye consultation slots.
              </p>
            </div>

            {consultsList.length === 0 ? (
              <div className="py-14 text-center space-y-2 text-stone-500 text-xs">
                <Calendar className="w-8 h-8 mx-auto text-stone-300" />
                <p>Abhi tak koi consultation session book nahi hua.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 font-bold text-stone-600 uppercase text-[11px]">
                      <th className="py-3 px-4">Patient Name</th>
                      <th className="py-3 px-4">Phone / WhatsApp</th>
                      <th className="py-3 px-4">Health Concern</th>
                      <th className="py-3 px-4">Preferred Slot</th>
                      <th className="py-3 px-4">Symptoms / Notes</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {consultsList.map((c) => (
                      <tr key={c.consultId} className="hover:bg-stone-50/50">
                        <td className="py-3 px-4 font-bold text-stone-900">{c.patientName}</td>
                        <td className="py-3 px-4 font-mono text-stone-700">{c.phone}</td>
                        <td className="py-3 px-4 font-semibold text-[#064E2B]">{c.concern}</td>
                        <td className="py-3 px-4 text-stone-600">{c.slot}</td>
                        <td className="py-3 px-4 max-w-[200px] text-stone-600">
                          {c.notes || '-'}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={c.status}
                            onChange={(e) =>
                              handleUpdateConsultStatus(
                                c.consultId,
                                e.target.value as AdminConsultEntry['status']
                              )
                            }
                            className={`px-2 py-1 rounded text-xs font-bold border ${
                              c.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                : c.status === 'cancelled'
                                ? 'bg-red-50 text-red-700 border-red-300'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                            }`}
                          >
                            <option value="scheduled">Scheduled</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 6: WOOCOMMERCE PRO (COUPONS, INVENTORY, ANALYTICS & CSV EXPORT) */}
        {activeTab === 'woocommerce' && (() => {
          const totalRevenue = ordersList
            .filter((o) => o.status !== 'cancelled')
            .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
          const avgOrderValue = ordersList.length > 0 ? Math.round(totalRevenue / ordersList.length) : 0;
          const lowStockItems = localProducts.filter((p) => {
            const inv = getProductInventory(p, wooInventory);
            return inv.status === 'lowstock' || inv.status === 'outofstock';
          });

          const persistCoupons = (next: WooCoupon[]) => {
            setWooCoupons(next);
            saveCoupons(next);
            onUpdateCoupons?.(next);
          };

          const persistInventory = (next: Record<string, InventoryEntry>) => {
            setWooInventory(next);
            saveInventoryMap(next);
            onUpdateInventoryMap?.(next);
          };

          return (
            <div className="space-y-6">
              {/* KPI Strip + CSV Exports */}
              <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-[#064E2B]" />
                      <span>WooCommerce Analytics &amp; Exports</span>
                    </h2>
                    <p className="text-xs text-stone-500">
                      Real-time store KPIs, promo coupons, SKU stock levels &amp; CSV downloads.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        exportObjectsToCsv(
                          'karar-matab-orders.csv',
                          ordersList.map((o) => ({
                            OrderID: o.orderId,
                            Customer: o.customerName,
                            Email: o.customerEmail || '',
                            Phone: o.phone,
                            City: o.city,
                            Status: o.status,
                            TotalPKR: o.totalAmount,
                            Items: o.itemsSummary,
                            Date: o.createdAt,
                          }))
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#064E2B] hover:bg-[#054424] text-white text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#E5C143]" />
                      <span>Export Orders CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportObjectsToCsv(
                          'karar-matab-products.csv',
                          localProducts.map((p) => {
                            const inv = getProductInventory(p, wooInventory);
                            return {
                              SKU: inv.sku,
                              Name: p.name,
                              Category: p.category,
                              PricePKR: p.price,
                              OriginalPKR: p.originalPrice || '',
                              StockQty: inv.qty,
                              Status: inv.label,
                              Rating: p.rating,
                            };
                          })
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#064E2B] bg-[#FAF4DF] hover:bg-[#F5E8C0] text-[#064E2B] text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Catalog CSV</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 rounded-xl bg-[#FAF4DF] border border-[#E5CE8B]">
                    <p className="text-[11px] font-bold text-stone-600">Gross Revenue</p>
                    <p className="text-xl font-black text-[#064E2B] tabular-nums mt-0.5">
                      Rs. {totalRevenue.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#DCEEE1]/65 border border-[#C5DFCD]">
                    <p className="text-[11px] font-bold text-stone-600">Avg. Order Value</p>
                    <p className="text-xl font-black text-[#064E2B] tabular-nums mt-0.5">
                      Rs. {avgOrderValue.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="text-[11px] font-bold text-amber-800">Low / Out Stock</p>
                    <p className="text-xl font-black text-amber-900 tabular-nums mt-0.5">
                      {lowStockItems.length} SKUs
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[11px] font-bold text-emerald-800">Active Coupons</p>
                    <p className="text-xl font-black text-emerald-900 tabular-nums mt-0.5">
                      {wooCoupons.filter((c) => c.active).length}
                    </p>
                  </div>
                </div>
              </div>

              {/* Coupon Manager */}
              <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                    <TicketPercent className="w-5 h-5 text-[#064E2B]" />
                    <span>Promo Coupon Manager</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => persistCoupons(DEFAULT_COUPONS)}
                    className="text-xs font-bold text-[#064E2B] hover:underline cursor-pointer"
                  >
                    Restore Default Coupons
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const code = newCoupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                    if (!code) return;
                    const created: WooCoupon = {
                      code,
                      type: newCoupon.type,
                      value: newCoupon.type === 'freeship' ? 0 : Math.max(1, Number(newCoupon.value) || 10),
                      minSpend: Math.max(0, Number(newCoupon.minSpend) || 0),
                      description:
                        newCoupon.description.trim() ||
                        (newCoupon.type === 'freeship'
                          ? 'Free COD delivery'
                          : newCoupon.type === 'percent'
                            ? `${newCoupon.value}% off order`
                            : `Flat Rs. ${newCoupon.value} off`),
                      active: true,
                      expiryDate: '2028-12-31',
                      usageCount: 0,
                    };
                    persistCoupons([created, ...wooCoupons.filter((c) => c.code !== code)]);
                    setNewCoupon({ code: '', type: 'percent', value: '10', minSpend: '0', description: '' });
                  }}
                  className="grid grid-cols-1 sm:grid-cols-6 gap-2 p-3.5 rounded-xl bg-stone-50 border border-stone-200"
                >
                  <input
                    required
                    type="text"
                    placeholder="CODE (e.g. EID20)"
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                    className="h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs font-mono uppercase"
                  />
                  <select
                    value={newCoupon.type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as CouponType })}
                    className="h-9 px-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold"
                  >
                    <option value="percent">% Discount</option>
                    <option value="fixed">Fixed PKR</option>
                    <option value="freeship">Free Ship</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Value"
                    disabled={newCoupon.type === 'freeship'}
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })}
                    className="h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs disabled:opacity-50"
                  />
                  <input
                    type="number"
                    placeholder="Min Spend"
                    value={newCoupon.minSpend}
                    onChange={(e) => setNewCoupon({ ...newCoupon, minSpend: e.target.value })}
                    className="h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Short Description"
                    value={newCoupon.description}
                    onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                    className="h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-lg bg-[#064E2B] hover:bg-[#054424] text-white text-xs font-bold cursor-pointer"
                  >
                    + Add Coupon
                  </button>
                </form>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-stone-50 border-y border-stone-200 text-stone-600 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Code</th>
                        <th className="py-2.5 px-3">Discount</th>
                        <th className="py-2.5 px-3">Min Spend</th>
                        <th className="py-2.5 px-3">Description</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {wooCoupons.map((c) => (
                        <tr key={c.code}>
                          <td className="py-2.5 px-3 font-mono font-black text-[#064E2B]">{c.code}</td>
                          <td className="py-2.5 px-3 font-bold">
                            {c.type === 'percent' ? `${c.value}% OFF` : c.type === 'fixed' ? `Rs. ${c.value}` : 'Free Ship'}
                          </td>
                          <td className="py-2.5 px-3 tabular-nums">Rs. {c.minSpend.toLocaleString()}</td>
                          <td className="py-2.5 px-3 text-stone-600">{c.description}</td>
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() =>
                                persistCoupons(
                                  wooCoupons.map((item) =>
                                    item.code === c.code ? { ...item, active: !item.active } : item
                                  )
                                )
                              }
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                                c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
                              }`}
                            >
                              {c.active ? 'Active' : 'Paused'}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => persistCoupons(wooCoupons.filter((x) => x.code !== c.code))}
                              className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                              aria-label={`Delete coupon ${c.code}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SKU Stock Inventory Manager */}
              <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
                <h3 className="text-base font-extrabold text-stone-900">
                  SKU &amp; Live Stock Inventory Manager
                </h3>
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-stone-50 border-y border-stone-200 text-stone-600 uppercase text-[10px] sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3">Product</th>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3">Price</th>
                        <th className="py-2.5 px-3">Stock Qty</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {localProducts.map((p) => {
                        const inv = getProductInventory(p, wooInventory);
                        return (
                          <tr key={p.id}>
                            <td className="py-2.5 px-3 font-bold text-stone-900">{p.name}</td>
                            <td className="py-2.5 px-3 font-mono text-stone-500">{inv.sku}</td>
                            <td className="py-2.5 px-3 font-semibold tabular-nums">
                              Rs. {p.price.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="number"
                                min={0}
                                max={9999}
                                value={inv.qty}
                                onChange={(e) => {
                                  const qty = Math.max(0, Math.round(Number(e.target.value) || 0));
                                  persistInventory({
                                    ...wooInventory,
                                    [p.id]: { stockQty: qty, lowThreshold: inv.lowThreshold },
                                  });
                                }}
                                className="w-20 h-8 px-2 rounded-lg border border-stone-300 bg-white text-xs font-bold tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

        {/* MODAL: ADD NEW PRODUCT */}
        <AnimatePresence>
          {showAddModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.2, ease: EASE_PRO }}
                className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden"
              >
              <div className="px-6 py-4 bg-[#064E2B] text-white flex items-center justify-between shrink-0">
                <h3 className="text-base font-bold">Naya Herbal Product Shamil Karein</h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="p-1 hover:bg-white/10 rounded cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddProduct} className="p-6 space-y-3.5 text-xs overflow-y-auto">
                {/* Local Gallery Photo Upload + Auto Name Detection */}
                <div className="rounded-xl border border-dashed border-[#064E2B]/40 bg-[#F4F8F5] p-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-xl bg-white border border-stone-200 overflow-hidden flex items-center justify-center shrink-0">
                      <img
                        src={newProduct.image || '/assets/extracted/best_1.png'}
                        alt="Selected product preview"
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="font-bold text-stone-800 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#064E2B]" />
                        <span>Gallery se Photo Upload Karein</span>
                      </div>
                      <p className="text-[11px] text-stone-500 leading-snug">
                        Computer ya mobile gallery se dawai ki photo lagayein — naam tasveer dekh kar khud bhar jaye ga.
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          ref={addGalleryInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleNewProductGalleryChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={analyzingImage}
                          onClick={() => addGalleryInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#064E2B] hover:bg-[#054424] disabled:opacity-60 text-white font-bold text-[11px] cursor-pointer transition-colors"
                        >
                          {analyzingImage ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Tasveer parh raha hoon...</span>
                            </>
                          ) : (
                            <>
                              <ImagePlus className="w-3.5 h-3.5 text-[#E5C143]" />
                              <span>Gallery se Photo Chunein</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  {imageStatusNote && (
                    <p className="mt-2 text-[11px] font-semibold text-[#064E2B] bg-white/80 rounded-lg px-2.5 py-1.5 border border-[#064E2B]/15">
                      {imageStatusNote}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Product Ka Naam
                  </label>
                  <input
                    type="text"
                    required
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    placeholder="e.g. Majoon-e-Khas Shahi"
                    className="w-full h-10 px-3 rounded-lg border border-stone-300 text-xs focus:outline-none focus:border-[#064E2B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Category</label>
                    <select
                      value={newProduct.category}
                      onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          category: e.target.value as Exclude<HealthCategoryId, 'all'>,
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-stone-300 bg-white"
                    >
                      {HEALTH_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Section</label>
                    <select
                      value={newProduct.section}
                      onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          section: e.target.value as ProductItem['section'],
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-stone-300 bg-white"
                    >
                      <option value="bestseller">Bestseller</option>
                      <option value="bundle">Bundle Deal</option>
                      <option value="superdeal">SuperDeal</option>
                      <option value="bulk">Bulk Saver Herb</option>
                      <option value="refill">Monthly Refill</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">
                      Sale Price (Rs.)
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={newProduct.price}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, price: Number(e.target.value) || 0 })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-stone-300"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">
                      Original Price (Rs.)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newProduct.originalPrice}
                      onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          originalPrice: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-stone-300"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Badge</label>
                    <input
                      type="text"
                      value={newProduct.discountBadge}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, discountBadge: e.target.value })
                      }
                      placeholder="-25% OFF"
                      className="w-full h-10 px-3 rounded-lg border border-stone-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Weight / Pack Size
                  </label>
                  <input
                    type="text"
                    value={newProduct.weight}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, weight: e.target.value })
                    }
                    placeholder="e.g. 50 Tablets or 250g Jar"
                    className="w-full h-10 px-3 rounded-lg border border-stone-300"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={newProduct.description}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, description: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg border border-stone-300"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-lg border border-stone-200 text-stone-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-lg bg-[#064E2B] text-white font-bold"
                  >
                    Product Save Karein
                  </button>
                </div>
              </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
  );




  if (isModal) {
    return (
      <motion.div
        key="backend-dashboard-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE_PRO }}
          className="w-full max-w-6xl max-h-[92vh] overflow-y-auto bg-[#F8F7F4] rounded-2xl border border-stone-200 shadow-2xl p-4 sm:p-6"
        >
          {dashboardInner}
        </motion.div>
      </motion.div>
    );
  }

  return (
    <section className="bg-[#F8F7F4] min-h-screen py-8 border-b border-stone-200">
      {dashboardInner}
    </section>
  );
}


