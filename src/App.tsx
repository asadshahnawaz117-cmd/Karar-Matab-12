import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { CheckCircle2, X, ArrowLeft } from 'lucide-react';
import { EASE_PRO, ScrollDepthStage, SPRING_BOUNCY } from './components/MotionPrimitives';
import { AnimorioScrollStrip } from './components/AnimorioScrollStrip';
import { AnimorioShowcaseRail } from './components/AnimorioShowcaseRail';
import {
  AnimorioCursor,
  AnimorioVelocityMarquee,
  CartFlyOverlay,
  ScrollOrbitButton,
} from './components/AnimorioFX';
import {
  CATALOG_PRODUCTS,
  DEFAULT_STORE_SETTINGS,
  HEALTH_CATEGORIES,
  StoreSettings,
  NavCategoryItem,
  ProductItem,
  BasketPreset,
  UpcomingProduct,
  HealthCategoryId,
  SectionPageId,
  PageAction,
  SearchResultEntry,
  searchSiteItems,
} from './data/catalog';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  clearStoredCart,
  ConsultationRecord,
  createConsultationRecord,
  createContactMessageRecord,
  createOrderRecord,
  isVerifiedAdminUser,
  OrderRecord,
  publishCatalogToFirestore,
  publishStoreSettingsToFirestore,
  removeStoredCartItem,
  resetCatalogInFirestore,
  saveGuestOrderRecord,
  subscribeCartItems,
  subscribePublicCatalogProducts,
  subscribePublicStoreConfig,
  subscribeUserConsultations,
  subscribeUserOrders,
  syncUserProfile,
  upsertCartItem,
} from './lib/db';
import { isSupabaseConfigured, saveContactMessageToSupabase } from './lib/supabase';
import { Header } from './components/Header';
import {
  CartEntry,
  CartDrawer,
  CustomBasketModal,
  ProductDetailModal,
  WhatsAppOrderModal,
  UpcomingModal,
} from './components/Modals';
import {
  CompareFloatingBar,
  CompareModal,
  MyAccountModal,
  WishlistDrawer,
} from './components/WooDrawers';
import {
  COMPARE_STORAGE_KEY,
  CURRENCY_STORAGE_KEY,
  CurrencyCode,
  InventoryEntry,
  ProductReview,
  RECENT_STORAGE_KEY,
  SavedAddress,
  WISHLIST_STORAGE_KEY,
  WooCoupon,
  getProductInventory,
  loadAllReviews,
  loadCoupons,
  loadInventoryMap,
  loadSavedAddresses,
  loadStringList,
  saveAllReviews,
  saveCoupons,
  saveInventoryMap,
  saveSavedAddresses,
  saveStringList,
} from './lib/woocommerce';
import { HangingLampModal } from './components/HangingLampModal';
import { ParticleLoginModal } from './components/ParticleLoginModal';
import { FrostRevealImage } from './components/FrostRevealImage';
import { VoiceSearchModal } from './components/VoiceSearchModal';
import { FloatingAIAssistant } from './components/FloatingAIAssistant';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { PageLeafLoader } from './components/PageLeafLoader';
import { SearchCrownLogoOverlay } from './components/SearchCrownLogoOverlay';
import { OfflineIndicator } from './components/PWAInstallButton';
import { HeroSection } from './components/sections/HeroSection';
import { HealthCategoriesSection } from './components/sections/HealthCategoriesSection';
import { CategoryDetailPage } from './components/sections/CategoryDetailPage';
import { TodaysDealsSection } from './components/sections/TodaysDealsSection';
import { CustomBasketsSection } from './components/sections/CustomBasketsSection';
import { BulkAndRefillsSection } from './components/sections/BulkAndRefillsSection';
import { BestsellersSection } from './components/sections/BestsellersSection';
import { UpcomingSection } from './components/sections/UpcomingSection';
import { TestimonialsSection } from './components/sections/TestimonialsSection';
import { HakeemConsultSection } from './components/sections/HakeemConsultSection';
import { BlogSection } from './components/sections/BlogSection';
import { ContactSection } from './components/sections/ContactSection';
import { AboutSection } from './components/sections/AboutSection';
import { PoliciesSection } from './components/sections/PoliciesSection';
import { TrackOrderSection } from './components/sections/TrackOrderSection';
import { BackendSection } from './components/sections/BackendSection';
import { FooterSection } from './components/sections/FooterSection';
import {
  speakPhrase,
  speakHelpPrompt,
  speakSignInGreeting,
  stopSpeaking,
  unlockSharedAudioContext,
  primeSpeechOnUserClick,
  prewarmHelpPromptAudio,
  prewarmSignInGuideAudio,
} from './lib/speech';

const PAGE_TITLES: Record<SectionPageId, string> = {
  home: 'Home Storefront',
  categories: 'Shop by Health Category',
  'todays-deals': "Today's Deals",
  'bundle-deals': 'Bundle Deals',
  'super-deals': 'SuperDeals',
  'custom-baskets': 'Custom Herbal Baskets',
  'bulk-herbs': 'Bulk Saver Herbs Hub',
  'monthly-refills': 'Buy Again / Monthly Refills',
  bestsellers: 'Bestselling Herbal Products & Flash Offers',
  upcoming: 'Upcoming Herbal Formulations',
  'hakeem-consult': 'Book Your Remedy Session',
  blog: 'Karar Matab Hikmat Journal',
  contact: 'Contact Us',
  about: 'About Us',
  policies: 'Our Policies & Terms',
  track: 'Track Your Order',
  backend: 'Admin Backend Portal',
};


function isBackendLocation(): boolean {
  if (typeof window === 'undefined') return false;
  let hash = '';
  let path = '';
  try {
    hash = decodeURIComponent(window.location.hash || '').toLowerCase();
    path = decodeURIComponent(window.location.pathname || '').toLowerCase();
  } catch {
    hash = (window.location.hash || '').toLowerCase();
    path = (window.location.pathname || '').toLowerCase();
  }
  const combined = `${path} ${hash}`;
  return (
    combined.includes('backand') ||
    combined.includes('backend') ||
    combined.includes('back-and') ||
    combined.includes('back-end') ||
    combined.includes('back and') ||
    combined.includes('admin')
  );
}

interface EmailAccountUser {
  uid: string;
  email: string;
  displayName: string;
}

function isFirebaseAuthorizedHost(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.endsWith('.firebaseapp.com') ||
    host.endsWith('.web.app')
  );
}

function readLocalAccountData<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAccountData<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [activePage, setActivePage] = useState<SectionPageId>(() =>
    isBackendLocation() ? 'backend' : 'home'
  );
  const [activeNavId, setActiveNavId] = useState('home');
  const [selectedCategory, setSelectedCategory] = useState<HealthCategoryId>('all');
  const [showAllCatalog, setShowAllCatalog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchMatchIdx, setActiveSearchMatchIdx] = useState(0);
  const [highlightedTargetId, setHighlightedTargetId] = useState<string | null>(null);

  // Auth & Firestore State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedOrders, setSavedOrders] = useState<OrderRecord[]>([]);
  const [savedConsultations, setSavedConsultations] = useState<ConsultationRecord[]>([]);

  // Cart & Modals State
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [activeBasketPreset, setActiveBasketPreset] = useState<BasketPreset | null>(null);
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);
  const [activeUpcoming, setActiveUpcoming] = useState<UpcomingProduct | null>(null);

  // Dynamic Catalog & Store Settings State
  const [products, setProducts] = useState<ProductItem[]>(() => {
    try {
      const stored = localStorage.getItem('mrherbal_custom_catalog');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load custom catalog from localStorage:', e);
    }
    return CATALOG_PRODUCTS;
  });

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const stored = localStorage.getItem('mrherbal_store_settings');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Failed to load store settings:', e);
    }
    return DEFAULT_STORE_SETTINGS;
  });

  // Newsletter & Toast State
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ text: string; showCart?: boolean } | null>(null);
  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(null);
  const [adminBoxOpen, setAdminBoxOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [emailSession, setEmailSession] = useState<EmailAccountUser | null>(null);
  const [emailAuthModalOpen, setEmailAuthModalOpen] = useState(false);
  const [emailAuthName, setEmailAuthName] = useState('');
  const [emailAuthEmail, setEmailAuthEmail] = useState('');
  const [emailAuthSubmitting, setEmailAuthSubmitting] = useState(false);
  const [emailAuthError, setEmailAuthError] = useState<string | null>(null);

  // Hanging Lamp / Lights Theme State (Lights On / Lights Off)
  const [isLightsOn, setIsLightsOn] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('karar_theme_lights');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const [isLampModalOpen, setIsLampModalOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isVoiceGreetingActive, setIsVoiceGreetingActive] = useState(false);
  const [showHologramIntro, setShowHologramIntro] = useState(() => !isBackendLocation());
  const [searchLogoTransition, setSearchLogoTransition] = useState<{
    key: number;
    label: string;
    image?: string;
  } | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [hasPendingCloudPublish, setHasPendingCloudPublish] = useState(false);

  // WooCommerce Pro Storefront State
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => loadStringList(WISHLIST_STORAGE_KEY));
  const [compareIds, setCompareIds] = useState<string[]>(() => loadStringList(COMPARE_STORAGE_KEY));
  const [recentIds, setRecentIds] = useState<string[]>(() => loadStringList(RECENT_STORAGE_KEY));
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    try {
      const raw = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null;
      return raw && ['PKR', 'USD', 'GBP', 'AED'].includes(raw) ? raw : 'PKR';
    } catch {
      return 'PKR';
    }
  });
  const [wooCoupons, setWooCoupons] = useState<WooCoupon[]>(() => loadCoupons());
  const [wooInventory, setWooInventory] = useState<Record<string, InventoryEntry>>(() => loadInventoryMap());
  const [wooReviews, setWooReviews] = useState<ProductReview[]>(() => loadAllReviews());
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() => loadSavedAddresses());
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [myAccountOpen, setMyAccountOpen] = useState(false);
  const [pendingCouponCode, setPendingCouponCode] = useState<string | null>(null);
  const [trackOrderId, setTrackOrderId] = useState<string>('KM-3487');

  const handleToggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
      saveStringList(WISHLIST_STORAGE_KEY, next);
      setToastMsg({ text: exists ? 'Removed from wishlist' : 'Saved to wishlist!' });
      return next;
    });
  }, []);

  const handleToggleCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        const next = prev.filter((id) => id !== productId);
        saveStringList(COMPARE_STORAGE_KEY, next);
        return next;
      }
      if (prev.length >= 3) {
        setToastMsg({ text: 'You can compare up to 3 products at once.' });
        return prev;
      }
      const next = [...prev, productId];
      saveStringList(COMPARE_STORAGE_KEY, next);
      setToastMsg({ text: `Added to compare (${next.length}/3)` });
      return next;
    });
  }, []);

  const handleOpenProductWithHistory = useCallback((product: ProductItem) => {
    setActiveProduct(product);
    setRecentIds((prev) => {
      const next = [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 8);
      saveStringList(RECENT_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const handleCurrencyChange = useCallback((next: CurrencyCode) => {
    setCurrency(next);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const handleSubmitReview = useCallback((review: Omit<ProductReview, 'id' | 'createdAt'>) => {
    setWooReviews((prev) => {
      const entry: ProductReview = {
        ...review,
        id: `rev-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        createdAt: new Date().toISOString(),
      };
      const next = [entry, ...prev];
      saveAllReviews(next);
      return next;
    });
    setToastMsg({ text: 'Thank you! Your review is now live.' });
  }, []);

  const handleSaveAddresses = useCallback((list: SavedAddress[]) => {
    setSavedAddresses(list);
    saveSavedAddresses(list);
  }, []);

  const handleDecrementStock = useCallback(
    (cartItems: CartEntry[]) => {
      setWooInventory((prev) => {
        const next = { ...prev };
        cartItems.forEach((ci) => {
          const baseId = ci.id.split('__')[0];
          const prod = products.find((p) => p.id === baseId);
          if (!prod) return;
          const mult = ci.id.includes('__course') ? 3 : ci.id.includes('__duo') ? 2 : 1;
          const current = getProductInventory(prod, next);
          next[prod.id] = {
            stockQty: Math.max(0, current.qty - ci.quantity * mult),
            lowThreshold: current.lowThreshold,
          };
        });
        saveInventoryMap(next);
        return next;
      });
    },
    [products]
  );

  const recentProductsList = useMemo(
    () =>
      recentIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is ProductItem => Boolean(p)),
    [recentIds, products]
  );

  const pendingPublishTypeRef = useRef<'catalog' | 'settings' | 'reset' | null>(null);
  const cloudCustomizedRef = useRef(false);
  const signingInRef = useRef(false);
  const customerTokenRef = useRef<string | null>(null);
  const activeAccountUidRef = useRef<string | null>(null);
  const prevPersistEmailUidRef = useRef<string | null>(null);
  const pendingSearchActionRef = useRef<(() => void) | null>(null);
  const latestProductsRef = useRef<ProductItem[]>(products);
  const latestSettingsRef = useRef<StoreSettings>(storeSettings);

  useEffect(() => {
    latestProductsRef.current = products;
  }, [products]);

  useEffect(() => {
    latestSettingsRef.current = storeSettings;
  }, [storeSettings]);

  const isFirebaseSignedIn = Boolean(currentUser && currentUser.emailVerified);
  const activeUserEmail = currentUser?.email ?? emailSession?.email ?? null;
  const activeUserName = currentUser?.displayName ?? emailSession?.displayName ?? null;
  const isAccountSignedIn = Boolean(isFirebaseSignedIn || emailSession);
  const adminCloudReady = authReady && isVerifiedAdminUser(currentUser);

  const openVoiceAssistant = () => {
    unlockSharedAudioContext();
    setIsVoiceGreetingActive(true);
    setIsVoiceModalOpen(true);
    speakHelpPrompt(() => {
      setIsVoiceGreetingActive(false);
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem('karar_theme_lights', String(isLightsOn));
    } catch {
      // ignore
    }
    if (isLightsOn) {
      document.documentElement.classList.remove('dark-mode');
      document.body.classList.remove('dark-mode');
    } else {
      document.documentElement.classList.add('dark-mode');
      document.body.classList.add('dark-mode');
    }
  }, [isLightsOn]);

  const showToast = useCallback((text: string, showCart = true, durationMs = 2800) => {
    setToastMsg({ text, showCart });
    setTimeout(() => {
      setToastMsg((prev) => (prev?.text === text ? null : prev));
    }, durationMs);
  }, []);

  const runAfterSearchCrownLogo = useCallback(
    (label: string, action: () => void, image?: string) => {
      const cleanLabel = label.trim() || 'Karar Matab';
      pendingSearchActionRef.current = action;
      setSearchLogoTransition({ key: Date.now(), label: cleanLabel, image });
    },
    []
  );

  const handleSearchLogoSwitchPage = useCallback(() => {
    const pending = pendingSearchActionRef.current;
    pendingSearchActionRef.current = null;
    if (pending) {
      pending();
    }
  }, []);

  const handleSearchLogoComplete = useCallback(() => {
    setSearchLogoTransition(null);
    const pending = pendingSearchActionRef.current;
    pendingSearchActionRef.current = null;
    if (pending) {
      pending();
    }
  }, []);

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
    const clean = query.trim().toLowerCase();
    if (
      clean === 'backand' ||
      clean === 'back and' ||
      clean === 'back-and' ||
      clean === 'backend' ||
      clean === 'back-end' ||
      clean === 'admin'
    ) {
      setAdminBoxOpen(true);
      setSearchQuery('');
    }
  }, []);


  useEffect(() => {
    const checkPathOrHash = () => {
      if (isBackendLocation()) {
        setActivePage('backend');
        setAdminBoxOpen(false);
      } else {
        setActivePage((prev) => (prev === 'backend' ? 'home' : prev));
      }
    };
    checkPathOrHash();
    window.addEventListener('hashchange', checkPathOrHash);
    window.addEventListener('popstate', checkPathOrHash);
    return () => {
      window.removeEventListener('hashchange', checkPathOrHash);
      window.removeEventListener('popstate', checkPathOrHash);
    };
  }, []);

  useEffect(() => {
    prewarmHelpPromptAudio();
    prewarmSignInGuideAudio();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    void fetch('/api/customer-auth', {
      method: 'GET',
      credentials: 'include',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; user?: EmailAccountUser | null } | null) => {
        if (data?.authenticated && data.user) {
          setEmailSession(data.user);
        }
      })
      .catch(() => {
        // ignore session probe failures
      });
    return () => unsubscribe();
  }, []);

  // Subscribe ALL visitors (any email or signed out) to live Admin-published catalog & storefront settings
  useEffect(() => {
    const unsubConfig = subscribePublicStoreConfig((config) => {
      if (!config) return;
      cloudCustomizedRef.current = config.catalogCustomized;
      if (pendingPublishTypeRef.current) return;

      setStoreSettings(config.settings);
      latestSettingsRef.current = config.settings;
      try {
        localStorage.setItem('mrherbal_store_settings', JSON.stringify(config.settings));
      } catch {
        // ignore storage errors
      }

      if (!config.catalogCustomized) {
        setProducts(CATALOG_PRODUCTS);
        latestProductsRef.current = CATALOG_PRODUCTS;
        try {
          localStorage.removeItem('mrherbal_custom_catalog');
        } catch {
          // ignore
        }
      }
    });

    const unsubCatalog = subscribePublicCatalogProducts((remoteProducts) => {
      if (pendingPublishTypeRef.current) return;
      if (remoteProducts.length > 0) {
        setProducts(remoteProducts);
        latestProductsRef.current = remoteProducts;
        try {
          localStorage.setItem('mrherbal_custom_catalog', JSON.stringify(remoteProducts));
        } catch {
          // ignore
        }
      } else if (cloudCustomizedRef.current) {
        setProducts([]);
        latestProductsRef.current = [];
        try {
          localStorage.setItem('mrherbal_custom_catalog', JSON.stringify([]));
        } catch {
          // ignore
        }
      }
    });

    return () => {
      unsubConfig();
      unsubCatalog();
    };
  }, []);

  useEffect(() => {
    if (isFirebaseSignedIn && currentUser) {
      activeAccountUidRef.current = currentUser.uid;
      void syncUserProfile(currentUser).catch((err) => {
        console.error('Failed to sync profile:', err);
      });

      const unsubCart = subscribeCartItems(currentUser.uid, (items) => {
        setCart(items);
      });
      const unsubOrders = subscribeUserOrders(currentUser.uid, (orders) => {
        setSavedOrders(orders);
      });
      const unsubConsults = subscribeUserConsultations(currentUser.uid, (list) => {
        setSavedConsultations(list);
      });

      return () => {
        unsubCart();
        unsubOrders();
        unsubConsults();
      };
    }

    if (emailSession) {
      const uid = emailSession.uid;
      const prevUid = activeAccountUidRef.current;
      const switchingFromAnotherAccount = Boolean(prevUid && prevUid !== uid);
      activeAccountUidRef.current = uid;
      setSavedOrders(readLocalAccountData<OrderRecord>(`karar_cust_orders_${uid}`));
      setSavedConsultations(readLocalAccountData<ConsultationRecord>(`karar_cust_consults_${uid}`));
      const storedCart = readLocalAccountData<CartEntry>(`karar_cust_cart_${uid}`);
      if (switchingFromAnotherAccount) {
        setCart(storedCart);
      } else {
        setCart((prev) => {
          if (storedCart.length === 0) {
            if (prev.length > 0) {
              writeLocalAccountData(`karar_cust_cart_${uid}`, prev);
            }
            return prev;
          }
          const merged = new Map<string, CartEntry>();
          storedCart.forEach((item) => merged.set(item.id, item));
          prev.forEach((item) => {
            const existing = merged.get(item.id);
            merged.set(
              item.id,
              existing ? { ...existing, quantity: Math.min(99, existing.quantity + item.quantity) } : item
            );
          });
          return Array.from(merged.values());
        });
      }
      return;
    }

    activeAccountUidRef.current = null;
    setSavedOrders([]);
    setSavedConsultations([]);
  }, [authReady, isFirebaseSignedIn, currentUser, emailSession]);

  useEffect(() => {
    const currentUid = !isFirebaseSignedIn && emailSession ? emailSession.uid : null;
    if (!currentUid) {
      prevPersistEmailUidRef.current = null;
      return;
    }
    if (prevPersistEmailUidRef.current !== currentUid) {
      prevPersistEmailUidRef.current = currentUid;
      return;
    }
    writeLocalAccountData(`karar_cust_cart_${currentUid}`, cart);
  }, [cart, isFirebaseSignedIn, emailSession]);

  const openEmailSignInModal = useCallback(() => {
    primeSpeechOnUserClick();
    setSignInError(null);
    setEmailAuthError(null);
    setEmailAuthName('');
    setEmailAuthEmail('');
    setEmailAuthModalOpen(true);
  }, []);

  const handleSignIn = useCallback(() => {
    openEmailSignInModal();
  }, [openEmailSignInModal]);

  const handleGoogleAdminSignIn = useCallback(async (): Promise<string | null> => {
    if (!isFirebaseAuthorizedHost()) {
      openEmailSignInModal();
      return null;
    }
    if (signingIn || signingInRef.current) return null;
    signingInRef.current = true;
    primeSpeechOnUserClick();
    setSigningIn(true);
    setSignInError(null);
    const localCartSnapshot = [...cart];
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      if (result.user) {
        setEmailSession(null);
        customerTokenRef.current = null;
        if (result.user.emailVerified && localCartSnapshot.length > 0) {
          await Promise.allSettled(
            localCartSnapshot.map((item) => upsertCartItem(result.user.uid, item))
          );
        }
        const signedInName =
          result.user.displayName?.trim() ||
          result.user.email?.split('@')[0] ||
          'Guest';
        speakSignInGreeting(signedInName);
        showToast(
          `Yeh website ${signedInName} ke naam se sign in hui hai`,
          false,
          4500
        );
        return signedInName;
      }
      return null;
    } catch (error: unknown) {
      const authCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';
      if (
        authCode === 'auth/popup-closed-by-user' ||
        authCode === 'auth/cancelled-popup-request'
      ) {
        showToast('Sign-in cancelled', false);
      } else if (
        authCode === 'auth/unauthorized-domain' ||
        authCode === 'auth/popup-blocked' ||
        authCode === 'auth/operation-not-supported-in-this-environment'
      ) {
        openEmailSignInModal();
      } else if (authCode === 'auth/network-request-failed') {
        console.warn('Google sign-in network failure:', authCode);
        setSignInError('Internet connection issue — please check your network and try again.');
      } else {
        console.warn('Google sign-in error:', authCode || error);
        openEmailSignInModal();
      }
      return null;
    } finally {
      signingInRef.current = false;
      setSigningIn(false);
    }
  }, [signingIn, cart, showToast, openEmailSignInModal]);

  const handleEmailSignInSubmit = useCallback(
    async (e: React.FormEvent): Promise<string | null> => {
      e.preventDefault();
      if (emailAuthSubmitting) return null;
      const cleanName = emailAuthName.trim();
      const cleanEmail = emailAuthEmail.trim().toLowerCase();
      if (!cleanName) {
        setEmailAuthError('Apna naam darj karein (maslan: Asad Shahnawaz).');
        return null;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
        setEmailAuthError('Sahih email address darj karein (maslan: name@gmail.com).');
        return null;
      }

      primeSpeechOnUserClick();
      setEmailAuthSubmitting(true);
      setEmailAuthError(null);

      try {
        const resp = await fetch('/api/customer-auth', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'KararMatabApp',
          },
          credentials: 'include',
          body: JSON.stringify({
            action: 'login',
            name: cleanName,
            email: cleanEmail,
          }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          user?: EmailAccountUser;
          token?: string;
          error?: string;
        };

        if (!resp.ok || !data.ok || !data.user) {
          setEmailAuthError(data.error || 'Email sign in mein masla aaya — dobara koshish karein.');
          return null;
        }

        if (currentUser) {
          await signOut(auth).catch(() => {});
        }
        customerTokenRef.current = data.token || null;
        setEmailSession(data.user);
        setEmailAuthName('');
        setEmailAuthEmail('');

        const signedInName = data.user.displayName;
        speakSignInGreeting(signedInName);
        showToast(`Yeh website ${signedInName} ke naam se sign in hui hai`, false, 4500);
        return signedInName;
      } catch {
        setEmailAuthError('Server se connection nahi ho saka — dobara koshish karein.');
        return null;
      } finally {
        setEmailAuthSubmitting(false);
      }
    },
    [emailAuthSubmitting, emailAuthEmail, emailAuthName, currentUser, showToast]
  );

  const flushPendingCloudPublish = useCallback(
    async (explicitMode?: 'catalog' | 'settings' | 'reset') => {
      const mode = explicitMode || pendingPublishTypeRef.current || 'catalog';
      setCloudSyncing(true);
      try {
        if (mode === 'reset') {
          await resetCatalogInFirestore(latestSettingsRef.current);
          cloudCustomizedRef.current = false;
        } else if (mode === 'settings') {
          await publishStoreSettingsToFirestore(
            latestSettingsRef.current,
            cloudCustomizedRef.current
          );
        } else {
          await publishCatalogToFirestore(
            latestProductsRef.current,
            latestSettingsRef.current
          );
          cloudCustomizedRef.current = true;
        }
        pendingPublishTypeRef.current = null;
        setHasPendingCloudPublish(false);
        showToast('Tamam images aur tabdali live cloud par save ho gayin — sab ke link par show hon gi!', false);
      } catch (err) {
        console.error('Cloud publish failed:', err);
        pendingPublishTypeRef.current = mode;
        setHasPendingCloudPublish(true);
        showToast('Cloud save fail hua — Admin Google account check karke dobara try karein.', false);
      } finally {
        setCloudSyncing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (adminCloudReady && pendingPublishTypeRef.current) {
      void flushPendingCloudPublish();
    }
  }, [adminCloudReady, flushPendingCloudPublish]);

  const handleBackendUpdateProducts = useCallback(
    (updated: ProductItem[]) => {
      setProducts(updated);
      latestProductsRef.current = updated;
      try {
        localStorage.setItem('mrherbal_custom_catalog', JSON.stringify(updated));
      } catch (err) {
        console.error('Storage error:', err);
      }
      if (adminCloudReady) {
        void flushPendingCloudPublish('catalog');
      } else {
        pendingPublishTypeRef.current = 'catalog';
        setHasPendingCloudPublish(true);
        showToast('Save ho gaya — sab ke link par dikhane ke liye Admin Google connect karein.', false);
      }
    },
    [adminCloudReady, flushPendingCloudPublish, showToast]
  );

  const handleBackendUpdateStoreSettings = useCallback(
    (updated: StoreSettings) => {
      setStoreSettings(updated);
      latestSettingsRef.current = updated;
      try {
        localStorage.setItem('mrherbal_store_settings', JSON.stringify(updated));
      } catch (err) {
        console.error('Storage error:', err);
      }
      if (adminCloudReady) {
        void flushPendingCloudPublish('settings');
      } else {
        pendingPublishTypeRef.current =
          pendingPublishTypeRef.current === 'catalog' ? 'catalog' : 'settings';
        setHasPendingCloudPublish(true);
        showToast('Settings save ho gayin — sab ke link par dikhane ke liye Admin Google connect karein.', false);
      }
    },
    [adminCloudReady, flushPendingCloudPublish, showToast]
  );

  const handleBackendResetFactoryProducts = useCallback(() => {
    setProducts(CATALOG_PRODUCTS);
    latestProductsRef.current = CATALOG_PRODUCTS;
    try {
      localStorage.removeItem('mrherbal_custom_catalog');
    } catch (err) {
      console.error('Storage error:', err);
    }
    if (adminCloudReady) {
      void flushPendingCloudPublish('reset');
    } else {
      pendingPublishTypeRef.current = 'reset';
      setHasPendingCloudPublish(true);
      showToast('Factory catalog reset ho gaya — Admin Google connect karke cloud update karein.', false);
    }
  }, [adminCloudReady, flushPendingCloudPublish, showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      setSignInError(null);
      customerTokenRef.current = null;
      activeAccountUidRef.current = null;
      prevPersistEmailUidRef.current = null;
      setEmailSession(null);
      await Promise.allSettled([
        signOut(auth),
        fetch('/api/customer-auth', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'KararMatabApp',
          },
          credentials: 'include',
          body: JSON.stringify({ action: 'logout' }),
        }),
      ]);
      setCart([]);
      setSavedOrders([]);
      setSavedConsultations([]);
      showToast('Sign out ho gaya — ab aap dobara Sign In kar sakte hain', false);
    } catch (error) {
      console.warn('Sign-out error:', error);
    }
  }, [showToast]);

  const handleBookConsultation = useCallback(
    async (payload: {
      patientName: string;
      phone: string;
      concern: string;
      slot: string;
      notes?: string;
    }): Promise<string | null> => {
      if (isFirebaseSignedIn && currentUser) {
        return createConsultationRecord(currentUser.uid, payload);
      }
      if (emailSession) {
        const consultId = `HC-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        const nextRec: ConsultationRecord = {
          consultId,
          userId: emailSession.uid,
          patientName: payload.patientName,
          phone: payload.phone,
          concern: payload.concern,
          slot: payload.slot,
          notes: payload.notes,
          status: 'scheduled',
          createdAt: null,
        };
        const updatedConsults = [nextRec, ...savedConsultations].slice(0, 50);
        setSavedConsultations(updatedConsults);
        writeLocalAccountData(`karar_cust_consults_${emailSession.uid}`, updatedConsults);
        const adminList = readLocalAccountData<Record<string, unknown>>('mrherbal_admin_consults');
        adminList.unshift({
          ...nextRec,
          userEmail: emailSession.email,
          createdAt: new Date().toISOString(),
        });
        writeLocalAccountData('mrherbal_admin_consults', adminList);
        return consultId;
      }
      return null;
    },
    [isFirebaseSignedIn, currentUser, emailSession, savedConsultations]
  );

  const addProductToCart = (product: ProductItem, qty = 1) => {
    const existing = cart.find((i) => i.id === product.id);
    const updatedItem: CartEntry = existing
      ? { ...existing, quantity: Math.min(99, existing.quantity + qty) }
      : {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: qty,
          meta: product.weight,
        };

    setCart((prev) =>
      existing
        ? prev.map((i) => (i.id === product.id ? updatedItem : i))
        : [...prev, updatedItem]
    );
    if (currentUser && currentUser.emailVerified) {
      void upsertCartItem(currentUser.uid, updatedItem).catch((err) =>
        console.error('Failed to sync cart item:', err)
      );
    }
    showToast(`Added "${product.name}" to cart`);
  };

  const addCustomBasketToCart = (
    basketName: string,
    selectedItems: ProductItem[],
    price: number,
    image: string
  ) => {
    const uniqueId = `custom-${Date.now()}`;
    const newEntry: CartEntry = {
      id: uniqueId,
      name: basketName,
      price,
      image,
      quantity: 1,
      meta: selectedItems.map((i) => i.name.split(' (')[0]).join(' + '),
    };
    setCart((prev) => [...prev, newEntry]);
    if (currentUser && currentUser.emailVerified) {
      void upsertCartItem(currentUser.uid, newEntry).catch((err) =>
        console.error('Failed to sync custom basket:', err)
      );
    }
    showToast(`Added "${basketName}" (30% Saved) to cart`);
  };

  const updateCartQty = (id: string, delta: number) => {
    const target = cart.find((item) => item.id === id);
    if (!target) return;
    const nextQty = target.quantity + delta;
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: nextQty } : item))
        .filter((item) => item.quantity > 0)
    );
    if (currentUser && currentUser.emailVerified) {
      if (nextQty <= 0) {
        void removeStoredCartItem(currentUser.uid, id).catch((err) =>
          console.error('Failed to delete cart item:', err)
        );
      } else {
        void upsertCartItem(currentUser.uid, { ...target, quantity: nextQty }).catch((err) =>
          console.error('Failed to update cart qty:', err)
        );
      }
    }
  };

  const removeCartItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
    if (currentUser && currentUser.emailVerified) {
      void removeStoredCartItem(currentUser.uid, id).catch((err) =>
        console.error('Failed to remove cart item:', err)
      );
    }
  };

  const clearCartItems = () => {
    const idsToDelete = cart.map((i) => i.id);
    setCart([]);
    if (currentUser && currentUser.emailVerified && idsToDelete.length > 0) {
      void clearStoredCart(currentUser.uid, idsToDelete).catch((err) =>
        console.error('Failed to clear cart:', err)
      );
    }
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const performNavigateToSectionPage = useCallback((pageId: SectionPageId) => {
    if (pageId === 'backend') {
      setAdminBoxOpen(true);
      return;
    }
    if (isBackendLocation()) {
      window.history.replaceState(null, '', '/');
    }
    setActivePage(pageId);
    setHighlightedTargetId(null);
    if (pageId === 'home') setActiveNavId('home');
    else if (pageId === 'bestsellers') setActiveNavId('herbal-remedies');
    else if (pageId === 'bulk-herbs') setActiveNavId('jari-bootiyan');
    else if (pageId === 'custom-baskets') setActiveNavId('custom-baskets');
    else if (pageId === 'todays-deals' || pageId === 'bundle-deals' || pageId === 'super-deals') {
      setActiveNavId('combo-deals');
    } else if (pageId === 'hakeem-consult') setActiveNavId('hakeem-consult');
    else if (pageId === 'blog') setActiveNavId('blog');
    else if (pageId === 'contact') setActiveNavId('contact');
    else if (pageId === 'about' || pageId === 'policies' || pageId === 'track') setActiveNavId('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToSectionPage = useCallback(
    (pageId: SectionPageId) => {
      const label = PAGE_TITLES[pageId] || 'Karar Matab';
      runAfterSearchCrownLogo(label, () => {
        performNavigateToSectionPage(pageId);
      });
    },
    [performNavigateToSectionPage, runAfterSearchCrownLogo]
  );

  const handleSelectNav = (item: NavCategoryItem) => {
    if (item.action === 'blog') {
      navigateToSectionPage('blog');
      return;
    }
    if (item.action === 'consult') {
      navigateToSectionPage('hakeem-consult');
      return;
    }
    if (item.pageId) {
      const targetPageId = item.pageId;
      runAfterSearchCrownLogo(item.label, () => {
        setActiveNavId(item.id);
        if (item.categoryFilter) {
          setSelectedCategory(item.categoryFilter);
        } else if (targetPageId === 'home') {
          setSelectedCategory('all');
        }
        performNavigateToSectionPage(targetPageId);
      });
      return;
    }
    setActiveNavId(item.id);
    if (item.categoryFilter) {
      setSelectedCategory(item.categoryFilter);
    }
  };

  const handleSelectCategory = (catId: Exclude<HealthCategoryId, 'all'>) => {
    const catImage = HEALTH_CATEGORIES.find((c) => c.id === catId)?.image;
    runAfterSearchCrownLogo(
      catId,
      () => {
        setSelectedCategory(catId);
        setActivePage('categories');
        setActiveNavId('herbal-remedies');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      catImage
    );
  };

  const bundleProducts = useMemo(
    () => products.filter((p) => p.section === 'bundle'),
    [products]
  );
  const superDealProducts = useMemo(
    () => products.filter((p) => p.section === 'superdeal'),
    [products]
  );
  const bulkProducts = useMemo(
    () => products.filter((p) => p.section === 'bulk'),
    [products]
  );
  const refillProducts = useMemo(
    () => products.filter((p) => p.section === 'refill'),
    [products]
  );

  const globalSearchResults = useMemo(
    () => searchSiteItems(searchQuery, products),
    [searchQuery, products]
  );


  const openPageAction = useCallback(
    (action: PageAction) => {
      if (action.type === 'view') {
        if (action.pageId === 'backend') {
          setAdminBoxOpen(true);
          return;
        }
        performNavigateToSectionPage(action.pageId);
        return;
      }
      if (action.type === 'scroll') {
        setActivePage('home');
        setActiveNavId('home');
        setHighlightedTargetId(action.sectionId);
        setTimeout(() => {
          const el = document.getElementById(action.sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 60);
        return;
      }
      switch (action.modal) {
        case 'blog':
          performNavigateToSectionPage('blog');
          break;
        case 'consult':
          performNavigateToSectionPage('hakeem-consult');
          break;
        case 'cart':
          setCartOpen(true);
          break;
        case 'whatsapp':
          setWhatsappOpen(true);
          break;
        case 'about':
          performNavigateToSectionPage('about');
          break;
        case 'policies':
          performNavigateToSectionPage('policies');
          break;
        case 'faqs':
          setInfoModal({
            title: 'Frequently Asked Questions',
            body: 'All Karar Matab remedies are 100% herbal. Orders above Rs. 2,000 qualify for free nationwide Cash on Delivery within 2–4 working days.',
          });
          break;
        case 'shipping':
          setInfoModal({
            title: 'Shipping & Returns',
            body: 'Parcels are sealed and dispatched within 24 hours. Cash on Delivery is available nationwide, with easy 7-day replacement for any transit damage.',
          });
          break;
      }
    },
    [performNavigateToSectionPage]
  );

  const jumpToSearchResult = useCallback(
    (entry: SearchResultEntry, index: number, triggerPageOpen = false) => {
      setSelectedCategory('all');
      setActiveSearchMatchIdx(index);

      if (entry.id === 'page-backend') {
        setAdminBoxOpen(true);
        return;
      }

      if (entry.kind === 'page') {
        if (triggerPageOpen) {
          openPageAction(entry.pageAction);

        } else if (entry.pageAction.type === 'scroll') {
          const targetSectionId = entry.pageAction.sectionId;
          setActivePage('home');
          setActiveNavId('home');
          setHighlightedTargetId(targetSectionId);
          setTimeout(() => {
            const el = document.getElementById(targetSectionId);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        } else {
          setHighlightedTargetId(null);
        }
        return;
      }

      // Ensure item's target exists on screen by switching to its page (or Home)
      if (entry.kind === 'product') {
        const targetPage: SectionPageId =
          entry.product.section === 'bundle'
            ? 'bundle-deals'
            : entry.product.section === 'superdeal'
            ? 'super-deals'
            : entry.product.section === 'bulk'
            ? 'bulk-herbs'
            : entry.product.section === 'refill'
            ? 'monthly-refills'
            : 'bestsellers';
        if (activePage !== 'home' && activePage !== targetPage) {
          setActivePage(targetPage);
        }
      } else if (entry.kind === 'basket') {
        if (activePage !== 'home' && activePage !== 'custom-baskets') {
          setActivePage('custom-baskets');
        }
      } else if (entry.kind === 'upcoming') {
        if (activePage !== 'home' && activePage !== 'upcoming') {
          setActivePage('upcoming');
        }
      } else if (entry.kind === 'category') {
        if (activePage !== 'home' && activePage !== 'categories') {
          setActivePage('categories');
        }
      }

      setHighlightedTargetId(entry.targetId);
      setTimeout(() => {
        const el = document.getElementById(entry.targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 70);
    },
    [activePage, openPageAction]
  );

  useEffect(() => {
    if (!searchQuery.trim()) {
      setHighlightedTargetId(null);
      setActiveSearchMatchIdx(0);
      return;
    }
    setActiveSearchMatchIdx(0);
    if (globalSearchResults.length === 0) {
      setHighlightedTargetId(null);
      return;
    }
    setHighlightedTargetId(globalSearchResults[0].targetId);
    const timer = setTimeout(() => {
      const resultsBox = document.getElementById('search-results-section');
      if (resultsBox) {
        resultsBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [searchQuery, globalSearchResults]);

  const openSearchEntryModal = (entry: SearchResultEntry) => {
    if (entry.kind === 'page') {
      runAfterSearchCrownLogo(entry.title, () => {
        openPageAction(entry.pageAction);
      });
    } else if (entry.kind === 'product') {
      speakPhrase(`Searching for ${entry.title}`);
      setActiveProduct(entry.product);
    } else if (entry.kind === 'basket') {
      setActiveBasketPreset(entry.basket);
    } else if (entry.kind === 'upcoming') {
      setActiveUpcoming(entry.upcoming);
    } else {
      handleSelectCategory(entry.categoryId);
    }
  };

  const displayedBestsellers = useMemo(() => {
    if (selectedCategory === 'all') {
      return showAllCatalog ? products : products.filter((p) => p.section === 'bestseller');
    }
    return products.filter((p) => p.category === selectedCategory);
  }, [selectedCategory, showAllCatalog, products]);

  const currentMatch =
    globalSearchResults[activeSearchMatchIdx] ?? globalSearchResults[0] ?? null;

  if (activePage === 'backend') {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#16241B]">
          <BackendSection
            products={products}
            storeSettings={storeSettings}
            onUpdateProducts={handleBackendUpdateProducts}
            onUpdateStoreSettings={handleBackendUpdateStoreSettings}
            onResetFactoryProducts={handleBackendResetFactoryProducts}
            onGoToStorefront={() => performNavigateToSectionPage('home')}
            adminCloudReady={adminCloudReady}
            cloudSyncing={cloudSyncing}
            hasPendingCloudPublish={hasPendingCloudPublish}
            currentGoogleEmail={activeUserEmail}
            onConnectAdminGoogle={handleGoogleAdminSignIn}
            onPublishCloudNow={() => void flushPendingCloudPublish('catalog')}
            coupons={wooCoupons}
            onUpdateCoupons={(next) => {
              setWooCoupons(next);
              saveCoupons(next);
            }}
            inventoryMap={wooInventory}
            onUpdateInventoryMap={(next) => {
              setWooInventory(next);
              saveInventoryMap(next);
            }}
          />
          <AnimatePresence>
            {toastMsg && (
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.88 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.92 }}
                transition={SPRING_BOUNCY}
                className="fixed bottom-5 right-5 z-40 bg-[#064E2B] text-white px-4 py-3 rounded-xl shadow-xl border border-[#E5C143]/40 flex items-center gap-3 text-xs sm:text-sm"
              >
                <CheckCircle2 className="w-4 h-4 text-[#E5C143] shrink-0" />
                <span className="font-medium">{toastMsg.text}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimorioCursor />
      <CartFlyOverlay />
      <AnimatePresence>
        {showHologramIntro && (
          <PageLeafLoader onComplete={() => setShowHologramIntro(false)} />
        )}
      </AnimatePresence>
      {searchLogoTransition && (
        <SearchCrownLogoOverlay
          key={searchLogoTransition.key}
          searchLabel={searchLogoTransition.label}
          image={searchLogoTransition.image}
          durationMs={1650}
          onSwitchPage={handleSearchLogoSwitchPage}
          onComplete={handleSearchLogoComplete}
        />
      )}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: showHologramIntro ? 0 : 1 }}
        transition={{ duration: 0.45, ease: EASE_PRO }}
        className="min-h-screen flex flex-col bg-white text-[#16241B]"
      >
      <Header
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        activeNavId={activeNavId}

        onSelectNav={handleSelectNav}
        onSelectNavFromSearch={(navItem) => {
          handleSelectNav(navItem);
        }}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenWhatsApp={() => setWhatsappOpen(true)}
        onOpenTrack={() => navigateToSectionPage('track')}
        onResetHome={() => {
          setSelectedCategory('all');
          setSearchQuery('');
          if (activePage !== 'home') {
            navigateToSectionPage('home');
          } else {
            performNavigateToSectionPage('home');
          }
        }}
        onJumpToResult={(entry, idx) => {
          runAfterSearchCrownLogo(entry.title, () => {
            jumpToSearchResult(entry, idx, true);
          });
        }}
        onSubmitSearch={(explicitQuery) => {
          const raw = (explicitQuery ?? searchQuery).trim();
          if (!raw) return;
          const lower = raw.toLowerCase();
          if (
            lower === 'backand' ||
            lower === 'backend' ||
            lower === 'back and' ||
            lower === 'back-and' ||
            lower === 'back-end' ||
            lower === 'admin' ||
            lower === 'dashboard'
          ) {
            runAfterSearchCrownLogo('Admin Backend Portal', () => {
              setSearchQuery('');
              setAdminBoxOpen(true);
            });
            return;
          }
          const matches = searchSiteItems(raw, products);
          if (matches.length > 0) {
            const top = matches[0];
            runAfterSearchCrownLogo(top.title, () => {
              setSearchQuery(raw);
              jumpToSearchResult(top, 0, true);
            });
          } else {
            runAfterSearchCrownLogo(raw, () => {
              setSearchQuery(raw);
            });
          }
        }}
        onOpenBackend={() => navigateToSectionPage('backend')}
        announcementText={storeSettings.announcementText}
        products={products}
        userEmail={activeUserEmail}
        userName={activeUserName}
        signingIn={signingIn}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        isLightsOn={isLightsOn}
        onOpenLampModal={() => setIsLampModalOpen(true)}
        onOpenVoiceSearch={openVoiceAssistant}
        wishlistCount={wishlistIds.length}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenMyAccount={() => setMyAccountOpen(true)}
      />


      {/* STICKY SEARCH MATCH NAVIGATOR */}
      <AnimatePresence>
        {searchQuery.trim().length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: EASE_PRO }}
            className="sticky top-[132px] sm:top-[116px] z-30 bg-[#FAF4DF]/95 backdrop-blur-xs border-b-2 border-[#E5C143] shadow-sm"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            {currentMatch ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={currentMatch.image}
                    alt={currentMatch.title}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-md object-contain bg-white border border-stone-200 p-0.5 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#16241B] truncate">
                      Showing {activeSearchMatchIdx + 1} of {globalSearchResults.length}:{' '}
                      <span className="text-[#064E2B]">{currentMatch.title}</span>
                    </p>
                    <p className="text-[11px] text-stone-600 truncate">
                      Section: {currentMatch.displaySection}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  {globalSearchResults.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const prevIdx =
                            (activeSearchMatchIdx - 1 + globalSearchResults.length) %
                            globalSearchResults.length;
                          jumpToSearchResult(globalSearchResults[prevIdx], prevIdx, true);
                        }}
                        className="anim-button-cycle px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
                      >
                        &larr; Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx =
                            (activeSearchMatchIdx + 1) % globalSearchResults.length;
                          jumpToSearchResult(globalSearchResults[nextIdx], nextIdx, true);
                        }}
                        className="anim-button-cycle px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
                      >
                        Next Match &rarr;
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => openSearchEntryModal(currentMatch)}
                    className="anim-button-cycle px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
                  >
                    {currentMatch.kind === 'page'
                      ? 'Open Page'
                      : currentMatch.kind === 'basket'
                      ? 'Customize'
                      : currentMatch.kind === 'category'
                      ? 'Filter Category'
                      : 'Open Details'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="anim-button-cycle p-1.5 rounded-lg border cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-stone-800">
                    &ldquo;{searchQuery.trim()}&rdquo; nahi mila — try:
                  </span>
                  {['Ispaghol', 'Majoon', 'Pain Oil', 'Kalonji', 'Basket', 'Blog'].map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setSearchQuery(term)}
                      className="anim-button-cycle px-2.5 py-0.5 rounded-full border text-xs font-bold cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="anim-button-cycle inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>
            )}
          </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SEPARATE SECTION PAGE BAR — Visible whenever a single section page is opened */}
      <AnimatePresence>
        {activePage !== 'home' && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: EASE_PRO }}
            className="bg-[#F4F8F5] border-b border-stone-200"
          >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  speakPhrase('Page name is Home Storefront');
                  navigateToSectionPage('home');
                }}
                className="anim-button-cycle inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Sections (Home)</span>
              </button>
              <div className="text-xs sm:text-sm font-semibold text-stone-600">
                <span>Home</span>
                <span className="mx-1.5">/</span>
                {activePage === 'categories' ? (
                  <>
                    <span
                      onClick={() => {
                        setSelectedCategory('all');
                      }}
                      className="cursor-pointer hover:underline text-stone-700"
                    >
                      Categories
                    </span>
                    {selectedCategory !== 'all' && (
                      <>
                        <span className="mx-1.5">/</span>
                        <span className="font-bold text-[#064E2B]">{selectedCategory}</span>
                      </>
                    )}
                  </>
                ) : (
                  <span className="font-bold text-[#064E2B]">{PAGE_TITLES[activePage]}</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'categories', label: 'Categories' },
                  { id: 'bundle-deals', label: 'Bundle Deals' },
                  { id: 'super-deals', label: 'SuperDeals' },
                  { id: 'custom-baskets', label: 'Custom Baskets' },
                  { id: 'bulk-herbs', label: 'Bulk Herbs' },
                  { id: 'monthly-refills', label: 'Monthly Refills' },
                  { id: 'bestsellers', label: 'Bestsellers' },
                  { id: 'upcoming', label: 'Upcoming' },
                  { id: 'hakeem-consult', label: 'Hakeem Consult' },
                  { id: 'blog', label: 'Hikmat Journal' },
                  { id: 'contact', label: 'Contact' },
                  { id: 'track', label: 'Track Order' },
                  { id: 'about', label: 'About Us' },
                  { id: 'policies', label: 'Our Policies' },
                ] as { id: SectionPageId; label: string }[]
              ).map((tab) => {
                const active = activePage === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      speakPhrase(`Page name is ${tab.label}`);
                      navigateToSectionPage(tab.id);
                    }}
                    className={`anim-button-cycle relative px-2.5 py-1 rounded-full border text-[11px] font-bold transition-colors cursor-pointer ${
                      active ? 'ring-2 ring-[#064E2B]' : ''
                    }`}
                  >
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1">
        {searchQuery.trim().length > 0 && (
          <section
            id="search-results-section"
            className="bg-[#FAF4DF]/65 border-b-2 border-[#E5C143]/60 py-6 sm:py-8 scroll-mt-36"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#064E2B]">
                    Search Results
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#16241B]">
                    &ldquo;{searchQuery.trim()}&rdquo; ({globalSearchResults.length}{' '}
                    {globalSearchResults.length === 1 ? 'result' : 'results'})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="anim-button-cycle inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer shadow-xs"
                >
                  <X className="w-4 h-4" />
                  <span>Close Search Results</span>
                </button>
              </div>

              {globalSearchResults.length === 0 ? (
                <div className="bg-white rounded-2xl border border-stone-200 p-6 text-center space-y-3">
                  <p className="text-sm font-semibold text-stone-700">
                    &ldquo;{searchQuery.trim()}&rdquo; ke liye seedha koi match nahi mila — neeche mashhoor dawaiyan check karein:
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {['Oil', 'Majoon', 'Bawaseer', 'Ispaghol', 'Kalonji', 'Pain', 'Blog'].map(
                      (term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setSearchQuery(term)}
                          className="anim-button-cycle px-3 py-1.5 rounded-full border text-xs font-bold cursor-pointer"
                        >
                          {term}
                        </button>
                      )
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
                  {globalSearchResults.slice(0, 20).map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="group bg-white rounded-xl border border-stone-200 hover:border-[#064E2B]/50 p-3 flex flex-col justify-between shadow-xs hover:shadow-md transition-all"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => openSearchEntryModal(entry)}
                          className="w-full h-28 flex items-center justify-center rounded-lg bg-[#F6F6F6] overflow-hidden mb-2.5 cursor-pointer"
                        >
                          <FrostRevealImage
                            src={entry.image}
                            alt={entry.title}
                            variant="card"
                            delay={0.04 + (idx % 5) * 0.04}
                            duration={0.95}
                            hoverZoom
                            className="w-full h-full flex items-center justify-center rounded-lg"
                            imgClassName="max-h-full max-w-full object-contain"
                          />
                        </button>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#064E2B] mb-0.5 truncate">
                          {entry.displaySection}
                        </div>
                        <button
                          type="button"
                          onClick={() => openSearchEntryModal(entry)}
                          className="text-left w-full cursor-pointer"
                        >
                          <h3 className="text-xs sm:text-[13px] font-bold text-[#16241B] leading-snug line-clamp-2 min-h-[2.3em] hover:text-[#064E2B]">
                            {entry.title}
                          </h3>
                        </button>
                        {'price' in entry && entry.price !== undefined && (
                          <div className="text-sm font-extrabold text-[#064E2B] mt-1 tabular-nums">
                            Rs. {entry.price.toLocaleString()}
                          </div>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center gap-1.5">
                        {entry.kind === 'product' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => addProductToCart(entry.product, 1)}
                              className="anim-button-cycle flex-1 py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer"
                            >
                              Add to Cart
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveProduct(entry.product)}
                              className="anim-button-cycle py-1.5 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer"
                            >
                              View
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openSearchEntryModal(entry)}
                            className="anim-button-cycle w-full py-1.5 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer"
                          >
                            {entry.kind === 'page'
                              ? 'Open Page'
                              : entry.kind === 'category'
                              ? 'Open Category'
                              : 'Open Details'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.99 }}
            transition={{ duration: 0.26, ease: EASE_PRO }}
          >
        {activePage === 'home' && (
          <>
            <HeroSection
              heroIndex={heroIndex}
              onChangeHeroIndex={setHeroIndex}
              onShopDeals={() => navigateToSectionPage('todays-deals')}
              onBookRemedy={() => navigateToSectionPage('hakeem-consult')}
            />

            <AnimorioVelocityMarquee />

            <HealthCategoriesSection
              selectedCategory={selectedCategory}
              highlightedTargetId={highlightedTargetId}
              onSelectCategory={handleSelectCategory}
              onOpenSeparatePage={() => navigateToSectionPage('categories')}
            />

            <AnimorioScrollStrip onNavigate={navigateToSectionPage} />

            <ScrollDepthStage>
              <TodaysDealsSection
                bundleProducts={bundleProducts}
                superDealProducts={superDealProducts}
                highlightedTargetId={highlightedTargetId}
                onSelectProduct={(p) => setActiveProduct(p)}
                onAddToCart={addProductToCart}
                onGoToBaskets={() => navigateToSectionPage('custom-baskets')}
                onGoToBestsellers={() => navigateToSectionPage('bestsellers')}
                onOpenBundlePage={() => navigateToSectionPage('bundle-deals')}
                onOpenSuperPage={() => navigateToSectionPage('super-deals')}
              />
            </ScrollDepthStage>

            <ScrollDepthStage>
              <CustomBasketsSection
                highlightedTargetId={highlightedTargetId}
                onSelectBasket={(b) => setActiveBasketPreset(b)}
              />
            </ScrollDepthStage>

            <ScrollDepthStage>
              <BulkAndRefillsSection
                bulkProducts={bulkProducts}
                refillProducts={refillProducts}
                highlightedTargetId={highlightedTargetId}
                onSelectProduct={(p) => setActiveProduct(p)}
                onOpenBulkPage={() => navigateToSectionPage('bulk-herbs')}
                onOpenRefillPage={() => navigateToSectionPage('monthly-refills')}
              />
            </ScrollDepthStage>

            <ScrollDepthStage>
              <BestsellersSection
                products={displayedBestsellers}
                selectedCategory={selectedCategory}
                highlightedTargetId={highlightedTargetId}
                onSelectCategory={setSelectedCategory}
                onSelectProduct={handleOpenProductWithHistory}
                onAddToCart={addProductToCart}
                onResetFilters={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                compareIds={compareIds}
                onToggleCompare={handleToggleCompare}
                inventoryMap={wooInventory}
                currency={currency}
                onCurrencyChange={handleCurrencyChange}
                recentProducts={recentProductsList}
              />
            </ScrollDepthStage>

            <AnimorioShowcaseRail
              products={products}
              onSelectProduct={(p) => setActiveProduct(p)}
              onAddToCart={addProductToCart}
              onViewAll={() => navigateToSectionPage('bestsellers')}
            />

            <ScrollDepthStage>
              <UpcomingSection
                highlightedTargetId={highlightedTargetId}
                onSelectUpcoming={(u) => setActiveUpcoming(u)}
              />
            </ScrollDepthStage>

            <ScrollDepthStage>
              <TestimonialsSection />
            </ScrollDepthStage>

            <ScrollDepthStage>
              <HakeemConsultSection
                highlightedTargetId={highlightedTargetId}
                onBrowseRemedies={() => navigateToSectionPage('bestsellers')}
                onOpenBlog={() => navigateToSectionPage('blog')}
                isSignedIn={isAccountSignedIn}
                savedConsultations={savedConsultations}
                onSignIn={handleSignIn}
                onBookConsultation={handleBookConsultation}
              />
            </ScrollDepthStage>
          </>
        )}

        {activePage === 'categories' && (
          <CategoryDetailPage
            selectedCategory={selectedCategory}
            products={products}
            highlightedTargetId={highlightedTargetId}
            onSelectCategory={(catId) => {
              setSelectedCategory(catId);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectProduct={(p) => setActiveProduct(p)}
            onAddToCart={addProductToCart}
            onConsultHakeem={(prompt) => {
              const num = storeSettings.whatsappNumber.replace(/[^0-9]/g, '');
              const url = `https://wa.me/${num}?text=${encodeURIComponent(
                prompt ||
                  `Assalam-o-Alaikum Hakeem Sahab, I want advice regarding ${selectedCategory} remedies.`
              )}`;
              window.open(url, '_blank');
            }}
          />
        )}

        {(activePage === 'todays-deals' ||
          activePage === 'bundle-deals' ||
          activePage === 'super-deals') && (
          <TodaysDealsSection
            bundleProducts={bundleProducts}
            superDealProducts={superDealProducts}
            highlightedTargetId={highlightedTargetId}
            onSelectProduct={(p) => setActiveProduct(p)}
            onAddToCart={addProductToCart}
            onGoToBaskets={() => navigateToSectionPage('custom-baskets')}
            onGoToBestsellers={() => navigateToSectionPage('bestsellers')}
            viewMode={
              activePage === 'bundle-deals'
                ? 'bundle-only'
                : activePage === 'super-deals'
                ? 'super-only'
                : 'both'
            }
            onOpenBundlePage={() => navigateToSectionPage('bundle-deals')}
            onOpenSuperPage={() => navigateToSectionPage('super-deals')}
          />
        )}

        {activePage === 'custom-baskets' && (
          <CustomBasketsSection
            highlightedTargetId={highlightedTargetId}
            onSelectBasket={(b) => setActiveBasketPreset(b)}
          />
        )}

        {(activePage === 'bulk-herbs' || activePage === 'monthly-refills') && (
          <BulkAndRefillsSection
            bulkProducts={bulkProducts}
            refillProducts={refillProducts}
            highlightedTargetId={highlightedTargetId}
            onSelectProduct={(p) => setActiveProduct(p)}
            viewMode={activePage === 'bulk-herbs' ? 'bulk-only' : 'refill-only'}
          />
        )}

        {activePage === 'bestsellers' && (
          <BestsellersSection
            products={displayedBestsellers}
            selectedCategory={selectedCategory}
            highlightedTargetId={highlightedTargetId}
            onSelectCategory={setSelectedCategory}
            onSelectProduct={handleOpenProductWithHistory}
            onAddToCart={addProductToCart}
            onResetFilters={() => {
              setSelectedCategory('all');
              setSearchQuery('');
            }}
            showCategoryFilterBar
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            inventoryMap={wooInventory}
            currency={currency}
            onCurrencyChange={handleCurrencyChange}
            recentProducts={recentProductsList}
          />
        )}

        {activePage === 'upcoming' && (
          <UpcomingSection
            highlightedTargetId={highlightedTargetId}
            onSelectUpcoming={(u) => setActiveUpcoming(u)}
          />
        )}

        {activePage === 'hakeem-consult' && (
          <HakeemConsultSection
            highlightedTargetId={highlightedTargetId}
            onBrowseRemedies={() => navigateToSectionPage('bestsellers')}
            onOpenBlog={() => navigateToSectionPage('blog')}
            isSignedIn={isAccountSignedIn}
            savedConsultations={savedConsultations}
            onSignIn={handleSignIn}
            onBookConsultation={handleBookConsultation}
          />
        )}

        {activePage === 'blog' && (
          <BlogSection
            highlightedTargetId={highlightedTargetId}
            onBookConsult={() => navigateToSectionPage('hakeem-consult')}
            onBrowseRemedies={() => navigateToSectionPage('bestsellers')}
          />
        )}

        {activePage === 'contact' && (
          <ContactSection
            highlightedTargetId={highlightedTargetId}
            onSendMessage={async (payload) => {
              const [firestoreOutcome, supabaseOutcome] = await Promise.allSettled([
                createContactMessageRecord(payload),
                isSupabaseConfigured
                  ? saveContactMessageToSupabase(payload)
                  : Promise.resolve({ ok: false, error: 'Not configured' }),
              ]);

              const firestoreId =
                firestoreOutcome.status === 'fulfilled' ? firestoreOutcome.value : null;
              const supabaseSaved =
                supabaseOutcome.status === 'fulfilled' && supabaseOutcome.value.ok;

              if (supabaseOutcome.status === 'fulfilled' && isSupabaseConfigured && !supabaseOutcome.value.ok) {
                console.warn('Supabase contact_messages insert warning:', supabaseOutcome.value.error);
              }

              const referenceId =
                firestoreId || `MSG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

              if (!firestoreId) {
                try {
                  const existingRaw = localStorage.getItem('mrherbal_admin_messages');
                  const list = existingRaw ? JSON.parse(existingRaw) : [];
                  list.unshift({
                    id: referenceId,
                    email: payload.email,
                    message: payload.message,
                    status: 'new',
                    createdAt: new Date().toISOString(),
                  });
                  localStorage.setItem('mrherbal_admin_messages', JSON.stringify(list.slice(0, 100)));
                } catch {
                  // ignore storage errors
                }
              }

              if (!firestoreId && !supabaseSaved && firestoreOutcome.status === 'rejected') {
                console.warn('Firestore contact message fallback saved locally:', firestoreOutcome.reason);
              }

              showToast('Message sent successfully!', false);
              return referenceId;
            }}
            onOpenWhatsApp={() => setWhatsappOpen(true)}
          />
        )}

        {activePage === 'about' && (
          <AboutSection
            highlightedTargetId={highlightedTargetId}
            onBrowseRemedies={() => navigateToSectionPage('bestsellers')}
            onBookConsult={() => navigateToSectionPage('hakeem-consult')}
          />
        )}

        {activePage === 'policies' && (
          <PoliciesSection
            highlightedTargetId={highlightedTargetId}
            onBrowseRemedies={() => navigateToSectionPage('bestsellers')}
            onOpenContact={() => navigateToSectionPage('contact')}
          />
        )}

        {activePage === 'track' && (
          <TrackOrderSection
            initialOrderId={trackOrderId}
            onGoHome={() => navigateToSectionPage('home')}
            onContinueShopping={() => navigateToSectionPage('bestsellers')}
          />
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      <FooterSection
        highlightedTargetId={highlightedTargetId}
        newsletterEmail={newsletterEmail}
        newsletterDone={newsletterDone}
        onChangeNewsletterEmail={setNewsletterEmail}
        onSubmitNewsletter={() => {
          setNewsletterDone(true);
          setNewsletterEmail('');
        }}
        onGoHome={() => navigateToSectionPage('home')}
        onOpenAbout={() => navigateToSectionPage('about')}
        onOpenContact={() => navigateToSectionPage('contact')}
        onOpenTrack={() => navigateToSectionPage('track')}
        onOpenBackend={() => navigateToSectionPage('backend')}
        onOpenPolicies={() => navigateToSectionPage('policies')}
        onOpenFaqs={() =>
          setInfoModal({
            title: 'Frequently Asked Questions',
            body: 'All Karar Matab remedies are 100% herbal. Orders above Rs. 2,000 qualify for free nationwide Cash on Delivery within 2–4 working days.',
          })
        }
        onOpenShipping={() =>
          setInfoModal({
            title: 'Shipping & Returns',
            body: 'Parcels are sealed and dispatched within 24 hours. Cash on Delivery is available nationwide, with easy 7-day replacement for any transit damage.',
          })
        }
        onSelectCategory={handleSelectCategory}
      />

      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={SPRING_BOUNCY}
            className="fixed bottom-5 right-5 z-40 bg-[#064E2B] text-white px-4 py-3 rounded-xl shadow-2xl border border-[#E5C143]/50 flex items-center gap-3 text-xs sm:text-sm"
          >
            <CheckCircle2 className="w-4 h-4 text-[#E5C143] shrink-0" />
            <span className="font-medium">{toastMsg.text}</span>
            {toastMsg.showCart && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="anim-button-cycle px-2.5 py-1 rounded-lg border text-xs font-bold ml-1 cursor-pointer whitespace-nowrap"
              >
                View Cart
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <ParticleLoginModal
        isOpen={emailAuthModalOpen}
        name={emailAuthName}
        email={emailAuthEmail}
        submitting={emailAuthSubmitting}
        error={emailAuthError}
        showGoogleOption={isFirebaseAuthorizedHost()}
        googleSigningIn={signingIn}
        onNameChange={(val) => {
          setEmailAuthName(val);
          if (emailAuthError) setEmailAuthError(null);
        }}
        onEmailChange={(val) => {
          setEmailAuthEmail(val);
          if (emailAuthError) setEmailAuthError(null);
        }}
        onSubmit={(e) => handleEmailSignInSubmit(e)}
        onGoogleSignIn={() => handleGoogleAdminSignIn()}
        onClose={() => setEmailAuthModalOpen(false)}
      />

      <AnimatePresence>
        {signInError && (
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
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: EASE_PRO }}
              className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 bg-[#054626] text-white flex items-center justify-between">
                <h3 className="text-base font-bold">Account Sign-In</h3>
                <button
                  type="button"
                  onClick={() => setSignInError(null)}
                  className="p-1 hover:bg-white/10 rounded cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <p className="text-sm text-stone-700 leading-relaxed">{signInError}</p>
                <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSignInError(null);
                      openEmailSignInModal();
                    }}
                    className="anim-button-cycle flex-1 py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
                  >
                    Sign In with Email
                  </button>
                  {isAccountSignedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setSignInError(null);
                        void handleSignOut();
                      }}
                      className="anim-button-cycle px-4 py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
                    >
                      Sign Out
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSignInError(null)}
                    className="anim-button-cycle px-4 py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {infoModal && (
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
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: EASE_PRO }}
              className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 bg-[#064E2B] text-white flex items-center justify-between">
                <h3 className="text-base font-bold">{infoModal.title}</h3>
                <button type="button" onClick={() => setInfoModal(null)} className="p-1 hover:bg-white/10 rounded cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <p className="text-sm text-stone-700 leading-relaxed">{infoModal.body}</p>
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="anim-button-cycle w-full py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={clearCartItems}
        onOpenWhatsApp={() => {
          setCartOpen(false);
          setWhatsappOpen(true);
        }}
        isSignedIn={isAccountSignedIn}
        userEmail={activeUserEmail}
        savedOrders={savedOrders}
        onSignIn={handleSignIn}
        onPlaceOrder={async (payload) => {
          if (isFirebaseSignedIn && currentUser) {
            return createOrderRecord(currentUser.uid, payload);
          }
          const orderId = saveGuestOrderRecord({
            ...payload,
            customerEmail: payload.customerEmail || emailSession?.email,
          });
          if (emailSession) {
            const newOrder: OrderRecord = {
              orderId,
              userId: emailSession.uid,
              customerName: payload.customerName,
              phone: payload.phone,
              city: payload.city,
              address: payload.address,
              itemsSummary: payload.itemsSummary,
              itemsCount: payload.itemsCount,
              totalAmount: payload.totalAmount,
              status: 'pending',
              createdAt: null,
            };
            const updatedOrders = [newOrder, ...savedOrders].slice(0, 50);
            setSavedOrders(updatedOrders);
            writeLocalAccountData(`karar_cust_orders_${emailSession.uid}`, updatedOrders);
          }
          return orderId;
        }}
        allProducts={products}
        onQuickAddProduct={addProductToCart}
        coupons={wooCoupons}
        pendingCouponCode={pendingCouponCode}
        onClearPendingCoupon={() => setPendingCouponCode(null)}
        freeDeliveryThreshold={storeSettings.freeDeliveryThreshold}
        savedAddresses={savedAddresses}
        currency={currency}
        onDecrementStock={handleDecrementStock}
      />

      <CustomBasketModal
        preset={activeBasketPreset}
        allProducts={products}
        onClose={() => setActiveBasketPreset(null)}
        onAddBasketToCart={addCustomBasketToCart}
      />


      <ProductDetailModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={addProductToCart}
        allProducts={products}
        onSelectProduct={handleOpenProductWithHistory}
        onBuyNow={(prod, q) => {
          addProductToCart(prod, q);
          setCartOpen(true);
        }}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
        compareIds={compareIds}
        onToggleCompare={handleToggleCompare}
        inventoryMap={wooInventory}
        currency={currency}
        reviews={wooReviews}
        onSubmitReview={handleSubmitReview}
        userName={activeUserName}
      />

      <WishlistDrawer
        open={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        wishlistIds={wishlistIds}
        products={products}
        inventoryMap={wooInventory}
        currency={currency}
        onRemove={handleToggleWishlist}
        onAddToCart={addProductToCart}
        onMoveAllToCart={() => {
          const available = products.filter(
            (p) => wishlistIds.includes(p.id) && getProductInventory(p, wooInventory).status !== 'outofstock'
          );
          available.forEach((p) => addProductToCart(p, 1));
          setToastMsg({ text: `Moved ${available.length} item(s) to cart!`, showCart: true });
        }}
        onSelectProduct={handleOpenProductWithHistory}
      />

      <CompareFloatingBar
        compareIds={compareIds}
        products={products}
        onOpenCompare={() => setCompareOpen(true)}
        onClearCompare={() => {
          setCompareIds([]);
          saveStringList(COMPARE_STORAGE_KEY, []);
        }}
      />

      <CompareModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        compareIds={compareIds}
        products={products}
        inventoryMap={wooInventory}
        currency={currency}
        onRemove={handleToggleCompare}
        onAddToCart={addProductToCart}
      />

      <MyAccountModal
        open={myAccountOpen}
        onClose={() => setMyAccountOpen(false)}
        userName={activeUserName}
        userEmail={activeUserEmail}
        isSignedIn={isAccountSignedIn}
        onSignIn={handleSignIn}
        orders={savedOrders}
        wishlistIds={wishlistIds}
        products={products}
        addresses={savedAddresses}
        onSaveAddresses={handleSaveAddresses}
        coupons={wooCoupons}
        currency={currency}
        onCurrencyChange={handleCurrencyChange}
        onAddToCart={addProductToCart}
        onTrackOrder={(oid) => {
          setTrackOrderId(oid);
          navigateToSectionPage('track');
        }}
        onApplyCouponAndOpenCart={(code) => {
          setPendingCouponCode(code);
          setCartOpen(true);
        }}
      />

      <WhatsAppOrderModal
        open={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        items={cart}
      />

      <UpcomingModal
        item={activeUpcoming}
        onClose={() => setActiveUpcoming(null)}
      />

      <HangingLampModal
        isOpen={isLampModalOpen}
        isLightsOn={isLightsOn}
        onToggleLights={() => setIsLightsOn((prev) => !prev)}
        onClose={() => setIsLampModalOpen(false)}
      />

      <VoiceSearchModal
        isOpen={isVoiceModalOpen}
        isGreetingSpeaking={isVoiceGreetingActive}
        onInterruptGreeting={() => {
          stopSpeaking();
          setIsVoiceGreetingActive(false);
        }}
        onClose={() => {
          stopSpeaking();
          setIsVoiceGreetingActive(false);
          setIsVoiceModalOpen(false);
        }}
        products={products}
        onSelectProduct={(prod) => setActiveProduct(prod)}
        onNavigatePage={(pageId) => {
          const pageTitle = PAGE_TITLES[pageId] || 'Karar Matab';
          runAfterSearchCrownLogo(pageTitle, () => {
            setSearchQuery('');
            setSelectedCategory('all');
            setShowAllCatalog(false);
            performNavigateToSectionPage(pageId);
          });
        }}
        onSearchQuerySelect={(query) => {
          const trimmed = query.trim();
          if (!trimmed) {
            runAfterSearchCrownLogo('Herbal Remedies', () => {
              setShowAllCatalog(true);
              setSelectedCategory('all');
              setSearchQuery('');
              setActivePage('bestsellers');
              setActiveNavId('herbal-remedies');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            });
            return;
          }
          const matches = searchSiteItems(trimmed, products);
          const label = matches.length > 0 ? matches[0].title : trimmed;
          runAfterSearchCrownLogo(label, () => {
            setShowAllCatalog(false);
            setSelectedCategory('all');
            setSearchQuery(trimmed);
            if (matches.length > 0) {
              jumpToSearchResult(matches[0], 0, true);
            }
          });
        }}
      />

      <FloatingWhatsAppButton
        onClick={() => setWhatsappOpen(true)}
      />

      <ScrollOrbitButton />

      <FloatingAIAssistant
        onOpenVoiceSearch={openVoiceAssistant}
      />

      <AnimatePresence>
        {adminBoxOpen && (
          <BackendSection
            isModal={true}
            onClose={() => setAdminBoxOpen(false)}
            products={products}
            storeSettings={storeSettings}
            onUpdateProducts={handleBackendUpdateProducts}
            onUpdateStoreSettings={handleBackendUpdateStoreSettings}
            onResetFactoryProducts={handleBackendResetFactoryProducts}
            onGoToStorefront={() => setAdminBoxOpen(false)}
            adminCloudReady={adminCloudReady}
            cloudSyncing={cloudSyncing}
            hasPendingCloudPublish={hasPendingCloudPublish}
            currentGoogleEmail={activeUserEmail}
            onConnectAdminGoogle={handleGoogleAdminSignIn}
            onPublishCloudNow={() => void flushPendingCloudPublish('catalog')}
            coupons={wooCoupons}
            onUpdateCoupons={(next) => {
              setWooCoupons(next);
              saveCoupons(next);
            }}
            inventoryMap={wooInventory}
            onUpdateInventoryMap={(next) => {
              setWooInventory(next);
              saveInventoryMap(next);
            }}
          />
        )}
      </AnimatePresence>
      <OfflineIndicator />
      </motion.div>
    </MotionConfig>
  );
}

