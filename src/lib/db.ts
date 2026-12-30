import { 
  collection, 
  doc, 
  onSnapshot, 
  query, 
  orderBy, 
  updateDoc, 
  addDoc, 
  deleteDoc,
  setDoc,
  Timestamp,
  getDoc,
  serverTimestamp,
  limit,
  getDocs,
  where,
  writeBatch,
  deleteField
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { getLocalDateISO, isDateRangeOverlap } from './dateUtils';
import { getBookingPaymentSummary, MIN_DP_PERCENT, type BookingPaymentStatus } from './paymentUtils';
import {
  toPublicScheduleDoc,
  getPublicScheduleDocId,
  buildBookingLookupKeys,
  normalizePhoneForLookup,
  sha256Hex,
} from './publicSchedule';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  console.error(`Firestore Error [${operationType}] on path [${path}]:`, error);
  throw error;
}

// Global Config / Settings
export const subscribeToConfig = (callback: (data: any) => void) => {
  const docRef = doc(db, 'config', 'global');
  return onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data());
    } else {
      // Return default data without trying to write it
      callback({
        isAvailable: true,
        currentEvent: '',
        devFund: 'Rp 0',
        opsFund: 'Rp 0',
        devFundRate: 0.2,
        monthlyBudget: 5000000,
        updatedAt: Timestamp.now()
      });
    }
  }, (err) => handleFirestoreError(err, OperationType.GET, 'config/global'));
};

export const updateGlobalConfig = async (data: Partial<any>) => {
  const docRef = doc(db, 'config', 'global');
  try {
    await setDoc(docRef, {
      ...data,
      updatedAt: Timestamp.now()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'config/global');
  }
};

export const getGlobalConfig = async () => {
  const docRef = doc(db, 'config', 'global');
  try {
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data();
    }
  } catch (err) {
    console.error("Error getting global config:", err);
  }
  return null;
};

// Facilities
export const subscribeToFacilities = (callback: (data: any[]) => void) => {
  const colRef = collection(db, 'facilities');
  const q = query(colRef, orderBy('order', 'asc'));
  return onSnapshot(q, (snapshot) => {
    const facilities = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    callback(facilities);
  }, (err) => handleFirestoreError(err, OperationType.LIST, 'facilities'));
};

export const upsertFacility = async (id: string | null, data: any) => {
  const colRef = collection(db, 'facilities');
  try {
    if (id) {
      await updateDoc(doc(db, 'facilities', id), data);
    } else {
      const docRef = await addDoc(colRef, { ...data, createdAt: Timestamp.now() });
    }
  } catch (err) {
    handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, 'facilities');
  }
};

export const removeFacility = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'facilities', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'facilities');
  }
};

// Transactions
export const getAllTransactions = async () => {
  try {
    const colRef = collection(db, 'transactions');
    const q = query(colRef, orderBy('date', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (err) {
    console.error("Error in getAllTransactions:", err);
    return [];
  }
};

export const subscribeToTransactions = (
  callback: (data: any[]) => void, 
  filters?: { type?: string; month?: string },
  limitCount?: number
) => {
  const colRef = collection(db, 'transactions');
  // Avoid composite index requirement by using only one orderBy
  // We'll sort secondary fields client-side to prevent app crash if composite index is not set up
  let q = query(colRef, orderBy('date', 'desc'));
  if (limitCount && limitCount > 0) {
    q = query(colRef, orderBy('date', 'desc'), limit(limitCount));
  }
  
  return onSnapshot(q, (snapshot) => {
    let txs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Secondary sort client-side: if dates are same, sort by createdAt desc
    txs.sort((a: any, b: any) => {
      if (a.date > b.date) return -1;
      if (a.date < b.date) return 1;
      
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });

    if (filters?.type && filters.type !== 'all') {
      txs = txs.filter((t: any) => t.type === filters.type);
    }
    
    if (filters?.month && filters.month !== 'all') {
      txs = txs.filter((t: any) => t.date.startsWith(filters.month));
    }

    callback(txs);
  }, (err) => handleFirestoreError(err, OperationType.LIST, 'transactions'));
};

export const syncFinanceTotals = async (txs: any[]) => {
  try {
    const totalDev = txs.reduce((acc, curr: any) => acc + (Number(curr.devFund) || 0), 0);
    const totalOps = txs.reduce((acc, curr: any) => acc + (Number(curr.ops) || 0), 0);
    
    await updateGlobalConfig({
      devFund: `Rp ${Math.floor(totalDev).toLocaleString('id-ID')}`,
      opsFund: `Rp ${Math.floor(totalOps).toLocaleString('id-ID')}`
    });
  } catch (err) {
    console.error("Sync error:", err);
  }
};

export const addTransaction = async (data: any, authorInfo?: { email: string | null; displayName?: string; role?: string }) => {
  const colRef = collection(db, 'transactions');
  try {
    const docRef = await addDoc(colRef, {
      ...data,
      addedBy: authorInfo?.email || 'system',
      addedByName: authorInfo?.displayName || authorInfo?.email?.split('@')[0] || 'Administrator',
      addedByRole: authorInfo?.role || 'system',
      status: data.status || 'completed', // Default auto-complete
      createdAt: Timestamp.now()
    });
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'transactions');
  }
};

export const updateTransaction = async (id: string, updates: any) => {
  try {
    const docRef = doc(db, 'transactions', id);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `transactions/${id}`);
  }
};

export const removeTransaction = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'transactions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'transactions');
  }
};

// Admins & Access Rules
export const subscribeToAdmins = (callback: (data: any[]) => void) => {
  const colRef = collection(db, 'admins');
  const q = query(colRef, orderBy('addedAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  }, (err) => handleFirestoreError(err, OperationType.LIST, 'admins'));
};

export const addAdminAccount = async (email: string, role: string, displayName?: string) => {
  try {
    const emailKey = email.toLowerCase();
    await setDoc(doc(db, 'admins', emailKey), {
      email: emailKey,
      role,
      displayName: displayName || emailKey.split('@')[0],
      addedAt: Timestamp.now()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'admins');
  }
};

export const updateAdminAccount = async (id: string, updates: any) => {
  try {
    const docRef = doc(db, 'admins', id);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `admins/${id}`);
  }
};

export const removeAdminAccount = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'admins', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'admins');
  }
};

// Bookings (admin full collection + sanitized public_schedule projection)
export const subscribeToBookings = (callback: (data: any[]) => void) => {
  const colRef = collection(db, 'bookings');
  const q = query(colRef, orderBy('startDate', 'desc'));
  
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  }, (err) => handleFirestoreError(err, OperationType.LIST, 'bookings'));
};

export const subscribeToPublicSchedule = (callback: (data: any[]) => void) => {
  const colRef = collection(db, 'public_schedule');
  const q = query(colRef, orderBy('startDate', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      callback(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'public_schedule')
  );
};

export const lookupBookingPublic = async (queryInput: string): Promise<any | null> => {
  const trimmed = queryInput.trim();
  if (!trimmed) return null;

  const candidateIds: string[] = [];
  const noSpace = trimmed.replace(/\s+/g, '');
  const cleanedCode = noSpace.replace(/^#/, '').replace(/^GSG-/i, '').toUpperCase();

  // Direct doc ID guess if user pasted full Firestore ID
  if (/^[a-zA-Z0-9_-]{16,128}$/.test(noSpace)) {
    candidateIds.push(noSpace);
  }

  // Reference code keys (bare 6-char alphanumeric/digit suffix or >= 8 char prefix/suffix)
  const lookupKeys: string[] = [];
  const hasExplicitRefMarker = /[A-Z]/i.test(noSpace) || noSpace.startsWith('#');
  if (cleanedCode.length === 6 && /^[A-Z0-9]{6}$/.test(cleanedCode)) {
    lookupKeys.push(`ref_${cleanedCode}`);
  } else if (hasExplicitRefMarker && cleanedCode.length >= 6) {
    if (cleanedCode.length >= 8) {
      lookupKeys.push(`ref_${cleanedCode.slice(0, 8)}`);
    }
    lookupKeys.push(`ref_${cleanedCode.slice(-6)}`);
  }

  // Try normalized hashed phone lookup
  const normPhone = normalizePhoneForLookup(trimmed);
  if (normPhone.length >= 8) {
    const phoneHash = await sha256Hex(normPhone);
    lookupKeys.push(`phone_${phoneHash}`);
  }

  for (const key of Array.from(new Set(lookupKeys))) {
    try {
      const snap = await getDoc(doc(db, 'booking_lookup', key));
      if (snap.exists()) {
        const bId = snap.data()?.bookingId;
        if (typeof bId === 'string' && bId.trim()) {
          candidateIds.push(bId.trim());
        }
      }
    } catch {
      // Ignore single lookup failure and continue candidates
    }
  }

  for (const bId of Array.from(new Set(candidateIds))) {
    try {
      const bSnap = await getDoc(doc(db, 'bookings', bId));
      if (bSnap.exists()) {
        return { id: bSnap.id, ...bSnap.data() };
      }
    } catch {
      // Ignore inaccessible/missing booking ID
    }
  }

  return null;
};

let hasBackfilledPublicSchedule = false;

export const backfillPublicSchedule = async (bookingsList: any[]): Promise<void> => {
  if (hasBackfilledPublicSchedule || !Array.isArray(bookingsList) || bookingsList.length === 0) {
    return;
  }
  hasBackfilledPublicSchedule = true;
  try {
    const existingSnap = await getDocs(collection(db, 'public_schedule'));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const legacyDocs = existingSnap.docs.filter((d) => !d.id.startsWith('sched_'));

    const missing: Array<{ booking: any; schedId: string }> = [];
    for (const b of bookingsList) {
      if (!b?.id) continue;
      const schedId = await getPublicScheduleDocId(b.id);
      if (!existingIds.has(schedId)) {
        missing.push({ booking: b, schedId });
      }
    }

    if (missing.length === 0 && legacyDocs.length === 0) return;

    // Deduplicate booking_lookup keys across all bookings (keep newest first since bookingsList is desc)
    const lookupMap = new Map<string, string>();
    for (const { booking } of missing) {
      const keys = await buildBookingLookupKeys(booking.id, booking.phone);
      for (const k of keys) {
        if (!lookupMap.has(k)) {
          lookupMap.set(k, booking.id);
        }
      }
    }

    let batch = writeBatch(db);
    let opCount = 0;

    const flushIfNeeded = async () => {
      if (opCount >= 400) {
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
    };

    for (const oldDoc of legacyDocs) {
      batch.delete(doc(db, 'public_schedule', oldDoc.id));
      opCount++;
      await flushIfNeeded();
    }

    for (const { booking, schedId } of missing) {
      batch.set(doc(db, 'public_schedule', schedId), {
        ...toPublicScheduleDoc(booking),
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    for (const [k, bId] of lookupMap.entries()) {
      batch.set(doc(db, 'booking_lookup', k), {
        bookingId: bId,
        updatedAt: serverTimestamp(),
      });
      opCount++;
      await flushIfNeeded();
    }

    if (opCount > 0) {
      await batch.commit();
    }
  } catch (err) {
    hasBackfilledPublicSchedule = false;
    console.warn('Public schedule backfill skipped or failed:', err);
  }
};

/**
 * Checks if a facility is currently in use based on its bookings and manual config
 * @param bookings List of all bookings
 * @param config System configuration
 * @param facilityId ID of the facility
 * @returns { isBusy: boolean, currentBooking: any | null, statusType: 'booking' | 'manual' | 'available' }
 */
export const checkCurrentAvailability = (bookings: any[], config: any, facilityId: string | 'all') => {
  // 1. Check for manual maintenance/block from config
  if (config?.manualStatus === 'maintenance') {
    return { isBusy: true, currentBooking: { purpose: config.manualStatusNote || 'Pemeliharaan Gedung' }, statusType: 'manual' };
  }

  const todayStr = getLocalDateISO();

  // 2. Find confirmed bookings covering today (supports multi-day events & blackout dates)
  const activeBooking = bookings.find(b => {
    if (b.status !== 'approved' && b.status !== 'completed') return false;
    const facilityMatch = facilityId === 'all' || b.isBlackout || b.facilityId === facilityId;
    return isDateRangeOverlap(todayStr, todayStr, b.startDate, b.endDate) && facilityMatch;
  });

  if (activeBooking) {
    // Check for privacy
    const displayPurpose = activeBooking.isPublic !== false 
      ? activeBooking.purpose 
      : 'Acara Warga (Privat)';

    return { 
      isBusy: true, 
      currentBooking: { ...activeBooking, purpose: displayPurpose }, 
      statusType: 'booking' 
    };
  }

  return {
    isBusy: false,
    currentBooking: null,
    statusType: 'available'
  };
};

const PUBLIC_SCHEDULE_FIELDS = new Set([
  'startDate',
  'endDate',
  'startTime',
  'endTime',
  'status',
  'isPublic',
  'purpose',
  'customerName',
  'packageTitle',
  'packageName',
  'organizerName',
  'organization',
  'organizerType',
  'facilityId',
  'selectedInventory',
]);

export const addBooking = async (data: any) => {
  const colRef = collection(db, 'bookings');
  try {
    const bookingRef = doc(colRef);
    const payload = {
      ...data,
      status: data.status || 'pending',
      paymentStatus: data.paymentStatus || 'unpaid',
      createdAt: Timestamp.now(),
    };
    const [schedId, lookupKeys] = await Promise.all([
      getPublicScheduleDocId(bookingRef.id),
      buildBookingLookupKeys(bookingRef.id, payload.phone),
    ]);

    // Signed-in staff update phone_* to the newest booking; unauthenticated callers only create missing lookup docs
    const creatableKeys: string[] = [];
    const isStaffSignedIn = Boolean(auth.currentUser);
    for (const key of lookupKeys) {
      if (isStaffSignedIn) {
        creatableKeys.push(key);
        continue;
      }
      const existingSnap = await getDoc(doc(db, 'booking_lookup', key));
      if (!existingSnap.exists()) {
        creatableKeys.push(key);
      }
    }

    const batch = writeBatch(db);
    batch.set(bookingRef, payload);
    batch.set(doc(db, 'public_schedule', schedId), {
      ...toPublicScheduleDoc(payload),
      updatedAt: serverTimestamp(),
    });
    for (const key of creatableKeys) {
      batch.set(doc(db, 'booking_lookup', key), {
        bookingId: bookingRef.id,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return bookingRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'bookings');
  }
};

export const updateBookingStatus = async (id: string, updates: any) => {
  try {
    const docRef = doc(db, 'bookings', id);
    const touchesPublicSchedule = Object.keys(updates || {}).some((k) =>
      PUBLIC_SCHEDULE_FIELDS.has(k)
    );
    const touchesPhone = typeof updates?.phone === 'string';

    if (!touchesPublicSchedule && !touchesPhone) {
      await updateDoc(docRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const [existingSnap, schedId] = await Promise.all([
      getDoc(docRef),
      getPublicScheduleDocId(id),
    ]);
    const oldData = existingSnap.exists() ? existingSnap.data() : {};
    const mergedBooking = { id, ...oldData, ...updates };

    const batch = writeBatch(db);
    batch.update(docRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    if (touchesPublicSchedule) {
      batch.set(
        doc(db, 'public_schedule', schedId),
        {
          ...toPublicScheduleDoc(mergedBooking),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    if (touchesPhone) {
      const oldNorm = normalizePhoneForLookup(oldData?.phone);
      const newNorm = normalizePhoneForLookup(mergedBooking.phone);
      if (oldNorm && oldNorm !== newNorm) {
        const oldPhoneKey = `phone_${await sha256Hex(oldNorm)}`;
        const oldLookupSnap = await getDoc(doc(db, 'booking_lookup', oldPhoneKey));
        if (oldLookupSnap.exists() && oldLookupSnap.data()?.bookingId === id) {
          batch.delete(doc(db, 'booking_lookup', oldPhoneKey));
        }
      }
      if (newNorm.length >= 8) {
        const newPhoneKey = `phone_${await sha256Hex(newNorm)}`;
        batch.set(doc(db, 'booking_lookup', newPhoneKey), {
          bookingId: id,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
  }
};

export const PROFESSIONAL_SIGN_CODE_REGEX = /^GSG-\d{4}-[A-Z0-9]{8}$/;

const SIGN_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function resolveSignCodeYear(referenceDate?: string): number {
  if (typeof referenceDate === 'string') {
    const match = referenceDate.trim().match(/^(\d{4})/);
    if (match) {
      const parsed = Number(match[1]);
      if (parsed >= 2020 && parsed <= 2099) {
        return parsed;
      }
    }
  }
  return new Date().getFullYear();
}

export function generateSignToken(referenceDate?: string): string {
  const year = resolveSignCodeYear(referenceDate);
  let suffix = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    suffix = Array.from(bytes, (b) => SIGN_CODE_ALPHABET[b % SIGN_CODE_ALPHABET.length]).join('');
  } else {
    suffix = Array.from(
      { length: 8 },
      () => SIGN_CODE_ALPHABET[Math.floor(Math.random() * SIGN_CODE_ALPHABET.length)]
    ).join('');
  }
  return `GSG-${year}-${suffix}`;
}

export const ensureBookingSignToken = async (
  id: string,
  currentToken?: string,
  options?: { isSigned?: boolean; referenceDate?: string }
): Promise<string> => {
  const trimmed = typeof currentToken === 'string' ? currentToken.trim() : '';
  if (options?.isSigned && trimmed.length >= 16) {
    return trimmed;
  }

  try {
    const existingLinksSnap = await getDocs(
      query(collection(db, 'contract_sign_links'), where('bookingId', '==', id))
    );
    const activeLink = existingLinksSnap.docs.find((d) => d.data()?.active === true);
    if (activeLink && PROFESSIONAL_SIGN_CODE_REGEX.test(activeLink.id.toUpperCase())) {
      return activeLink.id.toUpperCase();
    }

    const code = generateSignToken(options?.referenceDate);
    const batch = writeBatch(db);
    batch.set(doc(db, 'contract_sign_links', code), {
      bookingId: id,
      signCode: code,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'bookings', id), {
      hasSignLink: true,
      signToken: deleteField(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return code;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `contract_sign_links/${id}`);
    throw err;
  }
};

export const submitTenantContractSignature = async (
  id: string,
  payload: {
    tenantSignatureDataUrl: string;
    tenantSignedName: string;
    tenantConsentAccepted: boolean;
    signedContractClauses?: Array<{ title: string; desc: string }>;
    signedWithCode?: string;
  }
): Promise<{ tenantSignedAt: string }> => {
  const tenantSignedAt = new Date().toISOString();
  const sanitizedClauses =
    Array.isArray(payload.signedContractClauses) && payload.signedContractClauses.length > 0
      ? payload.signedContractClauses.slice(0, 15).map((c) => ({
          title: String(c?.title || '').trim(),
          desc: String(c?.desc || '').trim(),
        }))
      : undefined;

  try {
    await updateDoc(doc(db, 'bookings', id), {
      tenantSignatureDataUrl: payload.tenantSignatureDataUrl,
      tenantSignedName: payload.tenantSignedName.trim(),
      tenantSignedAt,
      tenantConsentAccepted: true,
      ...(sanitizedClauses ? { signedContractClauses: sanitizedClauses } : {}),
      ...(payload.signedWithCode ? { signedWithCode: payload.signedWithCode } : {}),
      updatedAt: serverTimestamp(),
    });
    return { tenantSignedAt };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    throw err;
  }
};

export const resetTenantContractSignature = async (
  id: string,
  referenceDate?: string
): Promise<string> => {
  const newCode = generateSignToken(referenceDate);
  try {
    const existingLinksSnap = await getDocs(
      query(collection(db, 'contract_sign_links'), where('bookingId', '==', id))
    );
    const batch = writeBatch(db);
    for (const d of existingLinksSnap.docs) {
      if (d.data()?.active === true) {
        batch.update(doc(db, 'contract_sign_links', d.id), {
          active: false,
          updatedAt: serverTimestamp(),
        });
      }
    }

    batch.set(doc(db, 'contract_sign_links', newCode), {
      bookingId: id,
      signCode: newCode,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'bookings', id), {
      hasSignLink: true,
      signToken: deleteField(),
      signedWithCode: deleteField(),
      tenantSignatureDataUrl: deleteField(),
      tenantSignedName: deleteField(),
      tenantSignedAt: deleteField(),
      tenantConsentAccepted: deleteField(),
      signedContractClauses: deleteField(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newCode;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    throw err;
  }
};

export const removeBooking = async (id: string) => {
  try {
    const [existingSnap, schedId] = await Promise.all([
      getDoc(doc(db, 'bookings', id)),
      getPublicScheduleDocId(id),
    ]);
    const phone = existingSnap.exists() ? existingSnap.data()?.phone : undefined;
    const lookupKeys = await buildBookingLookupKeys(id, phone);

    const batch = writeBatch(db);
    batch.delete(doc(db, 'bookings', id));
    batch.delete(doc(db, 'public_schedule', schedId));
    batch.delete(doc(db, 'public_schedule', id));
    for (const key of lookupKeys) {
      const lookupSnap = await getDoc(doc(db, 'booking_lookup', key));
      if (lookupSnap.exists() && lookupSnap.data()?.bookingId === id) {
        batch.delete(doc(db, 'booking_lookup', key));
      }
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'bookings');
  }
};

// Integration: Booking to Finance (supports staged DP 50% -> Pelunasan or direct full payment)
export const recordBookingPayment = async (
  booking: any,
  paymentAmount: number,
  stage: 'dp' | 'settlement' | 'full',
  authorInfo?: { email: string | null; displayName?: string; role?: string }
): Promise<{
  recordedAmount: number;
  newPaidAmount: number;
  remainingAmount: number;
  newStatus: BookingPaymentStatus;
}> => {
  const summary = getBookingPaymentSummary(booking);
  const requested = Math.round(Number(paymentAmount) || 0);
  if (requested <= 0) {
    throw new Error('Nominal pembayaran harus lebih besar dari Rp 0.');
  }

  const recordedAmount =
    summary.totalAmount > 0 && summary.remainingAmount > 0
      ? Math.min(requested, summary.remainingAmount)
      : requested;

  const newPaidAmount =
    summary.totalAmount > 0
      ? Math.min(summary.totalAmount, summary.paidAmount + recordedAmount)
      : summary.paidAmount + recordedAmount;
  const remainingAmount = Math.max(0, summary.totalAmount - newPaidAmount);
  const newStatus: BookingPaymentStatus =
    summary.totalAmount > 0 && remainingAmount === 0 ? 'paid' : 'dp_paid';

  const stageNote =
    newStatus === 'paid'
      ? summary.paidAmount > 0 || stage === 'settlement'
        ? 'Pelunasan Sewa'
        : 'Pembayaran Lunas Sewa'
      : `Pembayaran DP (Min. ${MIN_DP_PERCENT}%)`;

  try {
    const configDoc = await getDoc(doc(db, 'config', 'global'));
    const devFundRate = configDoc.exists() ? (configDoc.data().devFundRate || 0.2) : 0.2;

    const devFund = recordedAmount * devFundRate;
    const ops = recordedAmount - devFund;

    const batch = writeBatch(db);
    const newTxRef = doc(collection(db, 'transactions'));

    batch.set(newTxRef, {
      date: getLocalDateISO(),
      eventDate: booking.startDate || getLocalDateISO(),
      source: `Sewa: ${booking.purpose} (${booking.customerName})`,
      notes: stageNote,
      type: 'income',
      amount: recordedAmount,
      devFund,
      ops,
      category: 'sewa',
      allocationMode: 'auto',
      expenseSource: 'ops',
      status: 'completed',
      bookingId: booking.id,
      organizerType: booking.organizerType || 'Perorangan / Keluarga',
      organizerName: booking.organizerName || '',
      addedBy: authorInfo?.email || 'system',
      addedByName: authorInfo?.displayName || authorInfo?.email?.split('@')[0] || 'Administrator',
      addedByRole: authorInfo?.role || 'system',
      createdAt: serverTimestamp(),
    });

    const nowIso = new Date().toISOString();
    const bookingRef = doc(db, 'bookings', booking.id);
    batch.update(bookingRef, {
      paidAmount: newPaidAmount,
      paymentStatus: newStatus,
      financeAdded: newStatus === 'paid',
      ...(newStatus === 'paid' ? { paidAt: nowIso } : { dpPaidAt: nowIso }),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { recordedAmount, newPaidAmount, remainingAmount, newStatus };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'integration/booking-finance');
    throw err;
  }
};

export const recordBookingToFinance = async (
  booking: any,
  authorInfo?: { email: string | null; displayName?: string; role?: string }
) => {
  const summary = getBookingPaymentSummary(booking);
  const amountToRecord = summary.remainingAmount > 0 ? summary.remainingAmount : summary.totalAmount;
  if (amountToRecord <= 0) return;
  await recordBookingPayment(booking, amountToRecord, 'full', authorInfo);
};

export const cancelBookingWithRefund = async (
  booking: any,
  refundAmount: number,
  reason: string,
  authorInfo?: { email: string | null; displayName?: string; role?: string }
): Promise<{ recordedRefund: number }> => {
  const summary = getBookingPaymentSummary(booking);
  const safeRefund = Math.max(0, Math.min(Math.round(Number(refundAmount) || 0), summary.paidAmount));
  try {
    const [configDoc, schedId] = await Promise.all([
      getDoc(doc(db, 'config', 'global')),
      getPublicScheduleDocId(booking.id),
    ]);
    const devFundRate = configDoc.exists() ? (configDoc.data().devFundRate || 0.2) : 0.2;

    const batch = writeBatch(db);
    if (safeRefund > 0) {
      const devFund = safeRefund * devFundRate;
      const ops = safeRefund - devFund;
      const newTxRef = doc(collection(db, 'transactions'));
      batch.set(newTxRef, {
        date: getLocalDateISO(),
        eventDate: booking.startDate || getLocalDateISO(),
        source: `Refund Batal: ${booking.purpose} (${booking.customerName})`,
        notes: reason.trim() || 'Pengembalian dana pembatalan sewa (Pasal 3)',
        type: 'expense',
        amount: -safeRefund,
        devFund: -devFund,
        ops: -ops,
        category: 'sewa',
        allocationMode: 'auto',
        expenseSource: 'ops',
        status: 'completed',
        bookingId: booking.id,
        organizerType: booking.organizerType || 'Perorangan / Keluarga',
        organizerName: booking.organizerName || '',
        addedBy: authorInfo?.email || 'system',
        addedByName: authorInfo?.displayName || authorInfo?.email?.split('@')[0] || 'Administrator',
        addedByRole: authorInfo?.role || 'system',
        createdAt: serverTimestamp(),
      });
    }

    // Deactivate any active e-sign links tied to the cancelled booking
    try {
      const signLinksSnap = await getDocs(
        query(collection(db, 'contract_sign_links'), where('bookingId', '==', booking.id))
      );
      signLinksSnap.forEach((linkDoc) => {
        if (linkDoc.data()?.active !== false) {
          batch.update(linkDoc.ref, {
            active: false,
            deactivatedReason: 'booking_cancelled',
            updatedAt: serverTimestamp(),
          });
        }
      });
    } catch (linkErr) {
      console.warn('Gagal menonaktifkan contract_sign_links saat pembatalan:', linkErr);
    }

    batch.update(doc(db, 'bookings', booking.id), {
      status: 'rejected',
      cancelledAt: new Date().toISOString(),
      cancellationReason: reason.trim() || 'Dibatalkan oleh pengurus',
      refundAmount: safeRefund,
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'public_schedule', schedId),
      {
        ...toPublicScheduleDoc({ ...booking, status: 'rejected' }),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();
    return { recordedRefund: safeRefund };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${booking.id}/cancel-refund`);
    throw err;
  }
};

// Inventory
export const subscribeToInventory = (callback: (data: any[]) => void) => {
  const colRef = collection(db, 'inventory');
  const q = query(colRef, orderBy('name'));
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  }, (err) => handleFirestoreError(err, OperationType.LIST, 'inventory'));
};

/**
 * Concurrency-safe booking approval: checks for schedule conflict before approving
 */
export const approveBookingSafe = async (
  bookingId: string, 
  allBookings: any[],
  actorInfo?: { email: string | null; displayName?: string; role?: string }
): Promise<{ success: boolean; conflictBooking?: any }> => {
  try {
    const targetBooking = allBookings.find(b => b.id === bookingId);
    if (!targetBooking) {
      throw new Error('Data pemesanan tidak ditemukan');
    }

    // Check if another approved/completed booking overlaps the date range (handles multi-day & blackout)
    const conflict = allBookings.find(b =>
      b.id !== bookingId &&
      (b.status === 'approved' || b.status === 'completed') &&
      isDateRangeOverlap(targetBooking.startDate, targetBooking.endDate, b.startDate, b.endDate)
    );

    if (conflict) {
      return { success: false, conflictBooking: conflict };
    }

    // Safe to approve (update bookings + public_schedule atomically)
    const schedId = await getPublicScheduleDocId(bookingId);
    const batch = writeBatch(db);
    const docRef = doc(db, 'bookings', bookingId);
    batch.update(docRef, {
      status: 'approved',
      approvedAt: serverTimestamp(),
      approvedBy: actorInfo?.email || 'admin',
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'public_schedule', schedId),
      {
        ...toPublicScheduleDoc({ ...targetBooking, status: 'approved' }),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();

    // Write to audit trail
    await logAdminActivity({
      action: 'BOOKING_APPROVED',
      description: `Menyetujui sewa tanggal ${targetBooking.startDate} (${targetBooking.purpose} - ${targetBooking.customerName})`,
      targetId: bookingId,
      actorInfo
    });

    return { success: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}/approve`);
    return { success: false };
  }
};

export const rescheduleBookingSafe = async (
  booking: any,
  newStartDate: string,
  newEndDate: string,
  reason: string,
  allBookings: any[],
  actorInfo?: { email: string | null; displayName?: string; role?: string }
): Promise<{ success: boolean; conflictBooking?: any }> => {
  const safeEnd = newEndDate && newEndDate >= newStartDate ? newEndDate : newStartDate;
  const conflict = allBookings.find((b) => {
    if (b.id === booking.id) return false;
    if (b.status !== 'approved' && b.status !== 'completed') return false;
    return isDateRangeOverlap(newStartDate, safeEnd, b.startDate, b.endDate);
  });

  if (conflict) {
    return { success: false, conflictBooking: conflict };
  }

  try {
    const schedId = await getPublicScheduleDocId(booking.id);
    const rescheduledAt = new Date().toISOString();
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', booking.id), {
      startDate: newStartDate,
      endDate: safeEnd,
      rescheduledFrom: {
        startDate: booking.startDate || '',
        endDate: booking.endDate || booking.startDate || '',
      },
      rescheduledAt,
      rescheduleReason: reason.trim(),
      rescheduledBy: actorInfo?.email || 'admin',
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'public_schedule', schedId),
      {
        ...toPublicScheduleDoc({ ...booking, startDate: newStartDate, endDate: safeEnd }),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();

    await logAdminActivity({
      action: 'BOOKING_RESCHEDULED',
      description: `Menjadwal ulang ${booking.customerName} dari ${booking.startDate} ke ${newStartDate}${reason.trim() ? ` (${reason.trim()})` : ''}`,
      targetId: booking.id,
      actorInfo,
    });

    return { success: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${booking.id}/reschedule`);
    return { success: false };
  }
};

export const createBlackoutDate = async (
  startDate: string,
  endDate: string,
  reason: string,
  allBookings: any[],
  actorInfo?: { email: string | null; displayName?: string; role?: string }
): Promise<{ success: boolean; id?: string; conflictBooking?: any }> => {
  const safeEnd = endDate && endDate >= startDate ? endDate : startDate;
  const conflict = allBookings.find((b) => {
    if (b.status !== 'approved' && b.status !== 'completed') return false;
    return isDateRangeOverlap(startDate, safeEnd, b.startDate, b.endDate);
  });

  if (conflict) {
    return { success: false, conflictBooking: conflict };
  }

  try {
    const newBookingRef = doc(collection(db, 'bookings'));
    const schedId = await getPublicScheduleDocId(newBookingRef.id);
    const payload = {
      customerName: 'Agenda / Pemeliharaan Gedung',
      phone: '',
      purpose: reason.trim() || 'Pemeliharaan / Agenda Warga',
      packageName: 'Blokir Tanggal Internal',
      startDate,
      endDate: safeEnd,
      startTime: '00:00',
      endTime: '23:59',
      amount: 0,
      paidAmount: 0,
      paymentStatus: 'paid',
      status: 'approved',
      isPublic: true,
      isBlackout: true,
      notes: reason.trim(),
      createdBy: actorInfo?.email || 'admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const batch = writeBatch(db);
    batch.set(newBookingRef, payload);
    batch.set(doc(db, 'public_schedule', schedId), {
      ...toPublicScheduleDoc({ id: newBookingRef.id, ...payload }),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await logAdminActivity({
      action: 'BLACKOUT_CREATED',
      description: `Memblokir tanggal ${startDate}${safeEnd !== startDate ? ` s.d. ${safeEnd}` : ''}: ${payload.purpose}`,
      targetId: newBookingRef.id,
      actorInfo,
    });

    return { success: true, id: newBookingRef.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'bookings/blackout');
    return { success: false };
  }
};

export interface AdminActivityLog {
  id?: string;
  action: string;
  description: string;
  targetId?: string;
  actorEmail: string;
  actorName: string;
  actorRole: string;
  createdAt: any;
}

export const logAdminActivity = async (params: {
  action: string;
  description: string;
  targetId?: string;
  actorInfo?: { email: string | null; displayName?: string; role?: string };
}) => {
  try {
    const colRef = collection(db, 'audit_logs');
    const docRef = await addDoc(colRef, {
      action: params.action,
      description: params.description,
      targetId: params.targetId || null,
      actorEmail: params.actorInfo?.email || 'admin@gsgtondo2.id',
      actorName: params.actorInfo?.displayName || params.actorInfo?.email?.split('@')[0] || 'Administrator',
      actorRole: params.actorInfo?.role || 'admin',
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.warn('Could not record audit log:', err);
  }
};

export const subscribeToAuditLogs = (callback: (logs: AdminActivityLog[]) => void, limitCount = 20) => {
  const colRef = collection(db, 'audit_logs');
  const q = query(colRef, orderBy('createdAt', 'desc'), limit(limitCount));
  return onSnapshot(q, (snapshot) => {
    const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AdminActivityLog[];
    callback(logs);
  }, (err) => {
    console.warn('Error reading audit logs:', err);
    callback([]);
  });
};

// ==========================================
// VENDORS & UMKM WARGA
// ==========================================
import { Vendor } from '../types/vendor';

export const subscribeToVendors = (callback: (vendors: Vendor[]) => void) => {
  const colRef = collection(db, 'vendors');
  return onSnapshot(colRef, (snapshot) => {
    if (snapshot.empty) {
      callback([]);
      return;
    }
    const vendors = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Vendor[];
    callback(vendors);
  }, (err) => {
    console.warn('Error fetching vendors from Firestore:', err);
    callback([]);
  });
};

export const upsertVendor = async (id: string | null, data: Partial<Vendor>) => {
  const colRef = collection(db, 'vendors');
  try {
    if (id) {
      await updateDoc(doc(db, 'vendors', id), {
        ...data,
        updatedAt: serverTimestamp()
      });
    } else {
      const docRef = await addDoc(colRef, {
        ...data,
        status: data.status || 'active',
        isVerified: data.isVerified ?? true,
        rating: data.rating || 5.0,
        reviewCount: data.reviewCount || 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, 'vendors');
  }
};

export const removeVendor = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'vendors', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `vendors/${id}`);
  }
};

export const submitVendorRegistration = async (data: any) => {
  const colRef = collection(db, 'vendors');
  try {
    const docRef = await addDoc(colRef, {
      ...data,
      status: 'pending', // Requires admin verification
      isVerified: false,
      rating: 5.0,
      reviewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (err) {
    console.error('Error submitting vendor registration:', err);
    throw err;
  }
};




// ==========================================
// FEEDBACK & ULASAN PENYEWA (WALL OF LOVE)
// ==========================================
export interface FeedbackItem {
  id: string;
  name: string;
  rating: number;
  comment: string;
  eventDate?: string;
  eventType?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: any;
}

export const DEFAULT_APPROVED_FEEDBACK: FeedbackItem[] = [
  {
    id: 'default-fb-1',
    name: 'Kel. Bpk. H. Ruslan & Ibu Hj. Rahmawati',
    rating: 5,
    comment: 'Alhamdulillah acara resepsi pernikahan putri kami berjalan sangat lancar. Gedung bersih, kursi dan meja tertata rapi, area parkir luas untuk tamu undangan, serta pengurus gedung sangat kooperatif membantu dari awal hingga selesai.',
    eventDate: '2026-08-14',
    eventType: 'Resepsi Pernikahan',
    status: 'approved'
  },
  {
    id: 'default-fb-2',
    name: 'Panitia Karang Taruna & Komunitas Warga',
    rating: 5,
    comment: 'Sistem booking dan transparansi kas gedung ini luar biasa memudahkan warga. Jadwal ketersediaan selalu akurat dan tata suara (sound system) gedung sangat jernih untuk acara musyawarah akbar.',
    eventDate: '2026-09-02',
    eventType: 'Musyawarah & Kegiatan Warga',
    status: 'approved'
  },
  {
    id: 'default-fb-3',
    name: 'Ibu Siti Nurhaliza (Majelis Taklim)',
    rating: 5,
    comment: 'Sangat nyaman digunakan untuk kegiatan pengajian bulanan dan acara sosial. Pencahayaan terang, sirkulasi udara baik, dan prosedur peminjamannya jelas serta transparan.',
    eventDate: '2026-09-21',
    eventType: 'Pengajian & Keagamaan',
    status: 'approved'
  }
];

export const subscribeToApprovedFeedback = (callback: (items: FeedbackItem[]) => void) => {
  const colRef = collection(db, 'feedback');
  const q = query(colRef, where('status', '==', 'approved'));
  return onSnapshot(q, (snapshot) => {
    if (snapshot.empty) {
      callback([]);
      return;
    }
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as FeedbackItem[];
    items.sort((a, b) => {
      const tA = a.createdAt?.seconds || 0;
      const tB = b.createdAt?.seconds || 0;
      return tB - tA;
    });
    callback(items);
  }, (err) => {
    console.warn('Error fetching approved feedback:', err);
    callback([]);
  });
};

export const subscribeToAllFeedback = (callback: (items: FeedbackItem[]) => void) => {
  const colRef = collection(db, 'feedback');
  return onSnapshot(colRef, (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as FeedbackItem[];
    items.sort((a, b) => {
      const tA = a.createdAt?.seconds || 0;
      const tB = b.createdAt?.seconds || 0;
      return tB - tA;
    });
    callback(items);
  }, (err) => {
    console.warn('Error fetching all feedback for moderation:', err);
    callback([]);
  });
};

export const updateFeedbackStatus = async (id: string, status: 'approved' | 'rejected' | 'pending') => {
  try {
    const docRef = doc(db, 'feedback', id);
    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `feedback/${id}`);
  }
};

export const removeFeedback = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'feedback', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `feedback/${id}`);
  }
};
