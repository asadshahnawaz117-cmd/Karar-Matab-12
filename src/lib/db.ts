import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  DEFAULT_STORE_SETTINGS,
  HealthCategoryId,
  ProductItem,
  StoreSettings,
} from '../data/catalog';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function reportFirestoreListenerError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  requireSignedIn = false
): void {
  const errMsg = error instanceof Error ? error.message : String(error);
  const errCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  // Ignore expected permission-denied notifications during sign-out / account switch teardown
  if (requireSignedIn && !auth.currentUser && errCode === 'permission-denied') {
    return;
  }
  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Listener Warning:', JSON.stringify(errInfo));
}

export interface StoredCartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  meta?: string;
}

export interface OrderRecord {
  orderId: string;
  userId: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  itemsSummary: string;
  itemsCount: number;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt?: Timestamp | null;
}

export interface ConsultationRecord {
  consultId: string;
  userId: string;
  patientName: string;
  phone: string;
  concern: string;
  slot: string;
  notes?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt?: Timestamp | null;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

function clampStr(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

export async function syncUserProfile(user: User): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    const displayName = clampStr(user.displayName || user.email.split('@')[0] || 'Patient', 120);
    const email = clampStr(user.email, 254);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email,
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeCartItems(
  uid: string,
  onItems: (items: StoredCartItem[]) => void
): () => void {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/cartItems`;
  const q = query(collection(db, 'users', safeUid, 'cartItems'), where('userId', '==', safeUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoredCartItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.itemId || d.id),
          name: String(data.name || ''),
          price: Number(data.price || 0),
          image: String(data.image || ''),
          quantity: Number(data.quantity || 1),
          meta: typeof data.meta === 'string' ? data.meta : undefined,
        };
      });
      onItems(items);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path, true);
    }
  );
}

export async function upsertCartItem(uid: string, item: StoredCartItem): Promise<void> {
  const safeUid = sanitizeId(uid);
  const itemId = sanitizeId(item.id);
  const path = `users/${safeUid}/cartItems/${itemId}`;
  const ref = doc(db, 'users', safeUid, 'cartItems', itemId);

  try {
    const existingSnap = await getDoc(ref);
    const safeQuantity = Math.max(1, Math.min(99, Math.round(item.quantity)));
    const safeMeta = item.meta ? clampStr(item.meta, 300) : '';

    if (existingSnap.exists()) {
      const payload: Record<string, unknown> = {
        quantity: safeQuantity,
        updatedAt: serverTimestamp(),
      };
      if (safeMeta) {
        payload.meta = safeMeta;
      }
      await updateDoc(ref, payload);
    } else {
      const payload: Record<string, unknown> = {
        itemId,
        userId: safeUid,
        name: clampStr(item.name, 160),
        price: Math.max(0, Math.min(500000, Math.round(item.price))),
        quantity: safeQuantity,
        image: clampStr(item.image, 450000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safeMeta) {
        payload.meta = safeMeta;
      }
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeStoredCartItem(uid: string, id: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const itemId = sanitizeId(id);
  const path = `users/${safeUid}/cartItems/${itemId}`;

  try {
    await deleteDoc(doc(db, 'users', safeUid, 'cartItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearStoredCart(uid: string, itemIds: string[]): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/cartItems`;

  try {
    const batch = writeBatch(db);
    itemIds.forEach((rawId) => {
      const itemId = sanitizeId(rawId);
      batch.delete(doc(db, 'users', safeUid, 'cartItems', itemId));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function saveAdminLocalOrder(input: {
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
}): void {
  try {
    const existingRaw = localStorage.getItem('mrherbal_admin_all_orders');
    const list = existingRaw ? JSON.parse(existingRaw) : [];
    list.unshift({
      orderId: input.orderId,
      ...(input.userId ? { userId: input.userId } : {}),
      customerName: clampStr(input.customerName, 120),
      ...(input.customerEmail ? { customerEmail: clampStr(input.customerEmail, 254) } : {}),
      phone: clampStr(input.phone, 25),
      city: clampStr(input.city, 80),
      address: clampStr(input.address, 300),
      itemsSummary: clampStr(input.itemsSummary, 1200),
      itemsCount: Math.max(1, Math.min(100, Math.round(input.itemsCount))),
      totalAmount: Math.max(0, Math.min(1000000, Math.round(input.totalAmount))),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem('mrherbal_admin_all_orders', JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}

export function saveGuestOrderRecord(input: {
  customerName: string;
  customerEmail?: string;
  phone: string;
  city: string;
  address: string;
  itemsSummary: string;
  itemsCount: number;
  totalAmount: number;
}): string {
  const orderId = sanitizeId(`KM-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`);
  saveAdminLocalOrder({
    orderId,
    ...input,
  });
  return orderId;
}

export async function createOrderRecord(
  uid: string,
  input: {
    customerName: string;
    customerEmail?: string;
    phone: string;
    city: string;
    address: string;
    itemsSummary: string;
    itemsCount: number;
    totalAmount: number;
  }
): Promise<string> {
  const safeUid = sanitizeId(uid);
  const orderId = sanitizeId(`KM-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`);
  const path = `users/${safeUid}/orders/${orderId}`;

  try {
    await setDoc(doc(db, 'users', safeUid, 'orders', orderId), {
      orderId,
      userId: safeUid,
      customerName: clampStr(input.customerName, 120),
      phone: clampStr(input.phone, 25),
      city: clampStr(input.city, 80),
      address: clampStr(input.address, 300),
      itemsSummary: clampStr(input.itemsSummary, 1200),
      itemsCount: Math.max(1, Math.min(100, Math.round(input.itemsCount))),
      totalAmount: Math.max(0, Math.min(1000000, Math.round(input.totalAmount))),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    saveAdminLocalOrder({
      orderId,
      userId: safeUid,
      ...input,
    });

    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}


export function subscribeUserOrders(
  uid: string,
  onOrders: (orders: OrderRecord[]) => void
): () => void {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/orders`;
  const q = query(collection(db, 'users', safeUid, 'orders'), where('userId', '==', safeUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const orders: OrderRecord[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            orderId: String(data.orderId || d.id),
            userId: String(data.userId || safeUid),
            customerName: String(data.customerName || ''),
            phone: String(data.phone || ''),
            city: String(data.city || ''),
            address: String(data.address || ''),
            itemsSummary: String(data.itemsSummary || ''),
            itemsCount: Number(data.itemsCount || 1),
            totalAmount: Number(data.totalAmount || 0),
            status: (data.status as OrderRecord['status']) || 'pending',
            createdAt: (data.createdAt as Timestamp | undefined) ?? null,
          };
        })
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onOrders(orders);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path, true);
    }
  );
}

export async function createConsultationRecord(
  uid: string,
  input: {
    patientName: string;
    phone: string;
    concern: string;
    slot: string;
    notes?: string;
  }
): Promise<string> {
  const safeUid = sanitizeId(uid);
  const consultId = sanitizeId(`HC-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`);
  const path = `users/${safeUid}/consultations/${consultId}`;

  try {
    const payload: Record<string, unknown> = {
      consultId,
      userId: safeUid,
      patientName: clampStr(input.patientName, 120),
      phone: clampStr(input.phone, 25),
      concern: clampStr(input.concern, 100),
      slot: clampStr(input.slot, 100),
      status: 'scheduled',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const cleanedNotes = input.notes ? clampStr(input.notes, 600) : '';
    if (cleanedNotes) {
      payload.notes = cleanedNotes;
    }

    await setDoc(doc(db, 'users', safeUid, 'consultations', consultId), payload);

    try {
      const existingRaw = localStorage.getItem('mrherbal_admin_consults');
      const list = existingRaw ? JSON.parse(existingRaw) : [];
      list.unshift({
        consultId,
        userId: safeUid,
        patientName: clampStr(input.patientName, 120),
        phone: clampStr(input.phone, 25),
        concern: clampStr(input.concern, 100),
        slot: clampStr(input.slot, 100),
        notes: cleanedNotes || undefined,
        status: 'scheduled',
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem('mrherbal_admin_consults', JSON.stringify(list.slice(0, 100)));
    } catch {
      // ignore storage errors
    }

    return consultId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeUserConsultations(
  uid: string,
  onConsultations: (items: ConsultationRecord[]) => void
): () => void {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/consultations`;
  const q = query(
    collection(db, 'users', safeUid, 'consultations'),
    where('userId', '==', safeUid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: ConsultationRecord[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            consultId: String(data.consultId || d.id),
            userId: String(data.userId || safeUid),
            patientName: String(data.patientName || ''),
            phone: String(data.phone || ''),
            concern: String(data.concern || ''),
            slot: String(data.slot || ''),
            notes: typeof data.notes === 'string' ? data.notes : undefined,
            status: (data.status as ConsultationRecord['status']) || 'scheduled',
            createdAt: (data.createdAt as Timestamp | undefined) ?? null,
          };
        })
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onConsultations(list);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path, true);
    }
  );
}

export async function createContactMessageRecord(input: {
  email: string;
  message: string;
}): Promise<string> {
  const messageId = sanitizeId(`MSG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`);
  const path = `contactMessages/${messageId}`;

  try {
    await setDoc(doc(db, 'contactMessages', messageId), {
      messageId,
      email: clampStr(input.email, 254),
      message: clampStr(input.message, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
    });

    try {
      const existingRaw = localStorage.getItem('mrherbal_admin_messages');
      const list = existingRaw ? JSON.parse(existingRaw) : [];
      list.unshift({
        id: messageId,
        email: clampStr(input.email, 254),
        message: clampStr(input.message, 2000),
        status: 'new',
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem('mrherbal_admin_messages', JSON.stringify(list.slice(0, 100)));
    } catch {
      // ignore storage errors
    }

    return messageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export const ADMIN_EMAIL = 'asadshahnawaz117@gmail.com';

export function isVerifiedAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.trim().toLowerCase() === ADMIN_EMAIL
  );
}

const VALID_CATEGORIES: ReadonlySet<Exclude<HealthCategoryId, 'all'>> = new Set([
  'Piles & Gut Care',
  'Joint & Pain Relief',
  "Men's Vitality",
  'Immunity & Stamina',
  'Pure Raw Herbs',
  'Herbal Oils',
]);

const VALID_SECTIONS: ReadonlySet<ProductItem['section']> = new Set([
  'bestseller',
  'bundle',
  'superdeal',
  'bulk',
  'refill',
]);

export interface PublicStoreConfigPayload {
  settings: StoreSettings;
  catalogCustomized: boolean;
}

function buildSanitizedProductPayload(product: ProductItem, sortOrder: number) {
  const safeId = sanitizeId(product.id);
  const safeCategory: Exclude<HealthCategoryId, 'all'> = VALID_CATEGORIES.has(product.category)
    ? product.category
    : 'Piles & Gut Care';
  const safeSection: ProductItem['section'] = VALID_SECTIONS.has(product.section)
    ? product.section
    : 'bestseller';
  const safePrice = Math.max(0, Math.min(500000, Math.round(Number(product.price) || 0)));
  const safeOriginal =
    product.originalPrice !== undefined
      ? Math.max(0, Math.min(500000, Math.round(Number(product.originalPrice) || safePrice)))
      : undefined;
  const safeIngredients = Array.isArray(product.ingredients)
    ? product.ingredients
        .map((ing) => clampStr(String(ing || ''), 120))
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const docPayload: Record<string, unknown> = {
    id: safeId,
    name: clampStr(product.name || 'Herbal Remedy', 160) || 'Herbal Remedy',
    price: safePrice,
    rating: Math.max(0, Math.min(5, Number(product.rating) || 4.9)),
    reviewsCount: Math.max(0, Math.min(1000000, Math.round(Number(product.reviewsCount) || 1))),
    image: clampStr(product.image || '/assets/extracted/best_1.png', 450000) || '/assets/extracted/best_1.png',
    category: safeCategory,
    section: safeSection,
    description: clampStr(product.description || 'Pure Karar Matab formulation.', 1500) || 'Pure Karar Matab formulation.',
    ingredients: safeIngredients,
    dosage: clampStr(product.dosage || '1 dose twice daily after meals.', 500) || '1 dose twice daily after meals.',
    weight: clampStr(product.weight || 'Standard Pack', 100) || 'Standard Pack',
    sortOrder: Math.max(0, Math.min(10000, Math.round(sortOrder))),
    updatedAt: serverTimestamp(),
  };

  if (product.subtitle && product.subtitle.trim()) {
    docPayload.subtitle = clampStr(product.subtitle, 200);
  }
  if (safeOriginal !== undefined) {
    docPayload.originalPrice = safeOriginal;
  }
  if (product.discountBadge && product.discountBadge.trim()) {
    docPayload.discountBadge = clampStr(product.discountBadge, 60);
  }
  if (product.badgeLabel && product.badgeLabel.trim()) {
    docPayload.badgeLabel = clampStr(product.badgeLabel, 80);
  }

  return { safeId, docPayload };
}

function buildSanitizedStoreConfigPayload(
  settings: StoreSettings,
  catalogCustomized: boolean
): Record<string, unknown> {
  return {
    configId: 'main',
    announcementText:
      clampStr(settings.announcementText || DEFAULT_STORE_SETTINGS.announcementText, 300) ||
      DEFAULT_STORE_SETTINGS.announcementText,
    whatsappNumber:
      clampStr(settings.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber, 40) ||
      DEFAULT_STORE_SETTINGS.whatsappNumber,
    brandTagline:
      clampStr(settings.brandTagline || DEFAULT_STORE_SETTINGS.brandTagline, 120) ||
      DEFAULT_STORE_SETTINGS.brandTagline,
    freeDeliveryThreshold: Math.max(
      0,
      Math.min(500000, Math.round(Number(settings.freeDeliveryThreshold) || 0))
    ),
    catalogCustomized: Boolean(catalogCustomized),
    updatedAt: serverTimestamp(),
  };
}

export function subscribePublicStoreConfig(
  onConfig: (config: PublicStoreConfigPayload | null) => void
): () => void {
  const path = 'storeConfig/main';
  return onSnapshot(
    doc(db, 'storeConfig', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onConfig(null);
        return;
      }
      const data = snap.data();
      onConfig({
        settings: {
          announcementText: String(
            data.announcementText || DEFAULT_STORE_SETTINGS.announcementText
          ),
          whatsappNumber: String(
            data.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber
          ),
          brandTagline: String(
            data.brandTagline || DEFAULT_STORE_SETTINGS.brandTagline
          ),
          freeDeliveryThreshold: Number(
            data.freeDeliveryThreshold ?? DEFAULT_STORE_SETTINGS.freeDeliveryThreshold
          ),
        },
        catalogCustomized: Boolean(data.catalogCustomized),
      });
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.GET, path, false);
    }
  );
}

export function subscribePublicCatalogProducts(
  onProducts: (products: ProductItem[]) => void
): () => void {
  const path = 'catalogProducts';
  return onSnapshot(
    collection(db, 'catalogProducts'),
    (snapshot) => {
      const items = snapshot.docs
        .map((d, index) => {
          const data = d.data();
          const categoryRaw = String(data.category || 'Piles & Gut Care') as Exclude<
            HealthCategoryId,
            'all'
          >;
          const sectionRaw = String(data.section || 'bestseller') as ProductItem['section'];
          const item: ProductItem & { _sortOrder: number } = {
            id: String(data.id || d.id),
            name: String(data.name || ''),
            ...(typeof data.subtitle === 'string' && data.subtitle
              ? { subtitle: data.subtitle }
              : {}),
            price: Number(data.price || 0),
            ...(typeof data.originalPrice === 'number'
              ? { originalPrice: Number(data.originalPrice) }
              : {}),
            ...(typeof data.discountBadge === 'string' && data.discountBadge
              ? { discountBadge: data.discountBadge }
              : {}),
            rating: Number(data.rating || 4.9),
            reviewsCount: Number(data.reviewsCount || 1),
            image: String(data.image || '/assets/extracted/best_1.png'),
            category: VALID_CATEGORIES.has(categoryRaw) ? categoryRaw : 'Piles & Gut Care',
            section: VALID_SECTIONS.has(sectionRaw) ? sectionRaw : 'bestseller',
            ...(typeof data.badgeLabel === 'string' && data.badgeLabel
              ? { badgeLabel: data.badgeLabel }
              : {}),
            description: String(data.description || ''),
            ingredients: Array.isArray(data.ingredients)
              ? data.ingredients.map((x) => String(x))
              : [],
            dosage: String(data.dosage || ''),
            weight: String(data.weight || ''),
            _sortOrder: Number(data.sortOrder ?? index),
          };
          return item;
        })
        .sort((a, b) => a._sortOrder - b._sortOrder)
        .map(({ _sortOrder: _unused, ...product }) => product);

      onProducts(items);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path, false);
    }
  );
}

export async function publishCatalogToFirestore(
  products: ProductItem[],
  settings: StoreSettings
): Promise<void> {
  const path = 'catalogProducts';
  try {
    const existingSnap = await getDocs(collection(db, 'catalogProducts'));
    const nextIds = new Set<string>();
    const prepared = products.map((prod, index) => {
      const entry = buildSanitizedProductPayload(prod, index);
      nextIds.add(entry.safeId);
      return entry;
    });

    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    existingSnap.docs.forEach((docSnap) => {
      if (!nextIds.has(docSnap.id)) {
        ops.push((batch) => batch.delete(doc(db, 'catalogProducts', docSnap.id)));
      }
    });

    prepared.forEach(({ safeId, docPayload }) => {
      ops.push((batch) => batch.set(doc(db, 'catalogProducts', safeId), docPayload));
    });

    ops.push((batch) =>
      batch.set(
        doc(db, 'storeConfig', 'main'),
        buildSanitizedStoreConfigPayload(settings, true)
      )
    );

    const CHUNK_SIZE = 350;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      ops.slice(i, i + CHUNK_SIZE).forEach((fn) => fn(batch));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishStoreSettingsToFirestore(
  settings: StoreSettings,
  catalogCustomized: boolean
): Promise<void> {
  const path = 'storeConfig/main';
  try {
    await setDoc(
      doc(db, 'storeConfig', 'main'),
      buildSanitizedStoreConfigPayload(settings, catalogCustomized)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetCatalogInFirestore(settings: StoreSettings): Promise<void> {
  const path = 'catalogProducts';
  try {
    const existingSnap = await getDocs(collection(db, 'catalogProducts'));
    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
    existingSnap.docs.forEach((docSnap) => {
      ops.push((batch) => batch.delete(doc(db, 'catalogProducts', docSnap.id)));
    });
    ops.push((batch) =>
      batch.set(
        doc(db, 'storeConfig', 'main'),
        buildSanitizedStoreConfigPayload(settings, false)
      )
    );

    const CHUNK_SIZE = 350;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      ops.slice(i, i + CHUNK_SIZE).forEach((fn) => fn(batch));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}



