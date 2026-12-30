import { create } from 'zustand';
import { 
  subscribeToConfig, 
  subscribeToFacilities, 
  subscribeToBookings, 
  subscribeToPublicSchedule,
  backfillPublicSchedule,
  subscribeToAdmins, 
  subscribeToTransactions,
  subscribeToInventory,
  subscribeToVendors
} from '../lib/db';
import { auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { Vendor } from '../types/vendor';
import type {
  AdminRecord,
  BookingRecord,
  FacilityRecord,
  GlobalConfig,
  InventoryItemRecord,
  TransactionRecord,
} from '../types/domain';

interface AppState {
  config: GlobalConfig;
  facilities: FacilityRecord[];
  bookings: BookingRecord[];
  admins: AdminRecord[];
  transactions: TransactionRecord[];
  inventory: InventoryItemRecord[];
  vendors: Vendor[];
  
  // Loaded indicators
  isConfigLoaded: boolean;
  isFacilitiesLoaded: boolean;
  isBookingsLoaded: boolean;
  isAdminsLoaded: boolean;
  isTransactionsLoaded: boolean;
  isInventoryLoaded: boolean;
  isVendorsLoaded: boolean;

  // Setters
  setConfig: (config: GlobalConfig) => void;
  setFacilities: (facilities: FacilityRecord[]) => void;
  setBookings: (bookings: BookingRecord[]) => void;
  setAdmins: (admins: AdminRecord[]) => void;
  setTransactions: (transactions: TransactionRecord[]) => void;
  setInventory: (inventory: InventoryItemRecord[]) => void;
  setVendors: (vendors: Vendor[]) => void;

  // Subscription initializer
  initSubscriptions: () => () => void;
}

// Global active subscriptions manager
let unsubscribeConfig: (() => void) | null = null;
let unsubscribeFacilities: (() => void) | null = null;
let unsubscribeBookings: (() => void) | null = null;
let unsubscribeAdmins: (() => void) | null = null;
let unsubscribeTransactions: (() => void) | null = null;
let unsubscribeInventory: (() => void) | null = null;
let unsubscribeVendors: (() => void) | null = null;
let unsubscribeAuth: (() => void) | null = null;
let subscriptionCount = 0;

const MAINTENANCE_CACHE_KEY = 'gsg_web_maintenance_cache';

function readCachedMaintenance(): Partial<GlobalConfig> {
  try {
    const raw = localStorage.getItem(MAINTENANCE_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCachedMaintenance(cfg: GlobalConfig) {
  try {
    if (cfg?.webMaintenanceMode === true) {
      localStorage.setItem(
        MAINTENANCE_CACHE_KEY,
        JSON.stringify({
          webMaintenanceMode: true,
          webMaintenanceTitle: cfg.webMaintenanceTitle || '',
          webMaintenanceMessage: cfg.webMaintenanceMessage || '',
          webMaintenanceEta: cfg.webMaintenanceEta || '',
          contactPhone: cfg.contactPhone || '',
        })
      );
    } else {
      localStorage.removeItem(MAINTENANCE_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export const useAppStore = create<AppState>((set) => ({
  config: {
    isAvailable: true,
    currentEvent: '',
    devFund: 'Rp 0',
    opsFund: 'Rp 0',
    devFundRate: 0.2,
    monthlyBudget: 5000000,
    ...readCachedMaintenance(),
  },
  facilities: [],
  bookings: [],
  admins: [],
  transactions: [],
  inventory: [],
  vendors: [],

  isConfigLoaded: false,
  isFacilitiesLoaded: false,
  isBookingsLoaded: false,
  isAdminsLoaded: false,
  isTransactionsLoaded: false,
  isInventoryLoaded: false,
  isVendorsLoaded: false,

  setConfig: (config) => set({ config, isConfigLoaded: true }),
  setFacilities: (facilities) => set({ facilities, isFacilitiesLoaded: true }),
  setBookings: (bookings) => set({ bookings, isBookingsLoaded: true }),
  setAdmins: (admins) => set({ admins, isAdminsLoaded: true }),
  setTransactions: (transactions) => set({ transactions, isTransactionsLoaded: true }),
  setInventory: (inventory) => set({ inventory, isInventoryLoaded: true }),
  setVendors: (vendors) => set({ vendors, isVendorsLoaded: true }),

  initSubscriptions: () => {
    subscriptionCount++;
    
    // Only set up listeners once globally
    if (subscriptionCount === 1) {
      if (!unsubscribeConfig) {
        unsubscribeConfig = subscribeToConfig((data) => {
          writeCachedMaintenance(data);
          set({ config: data, isConfigLoaded: true });
        });
      }
      if (!unsubscribeFacilities) {
        unsubscribeFacilities = subscribeToFacilities((data) => {
          set({ facilities: data, isFacilitiesLoaded: true });
        });
      }
      if (!unsubscribeTransactions) {
        unsubscribeTransactions = subscribeToTransactions((data) => {
          set({ transactions: data, isTransactionsLoaded: true });
        });
      }
      if (!unsubscribeVendors) {
        unsubscribeVendors = subscribeToVendors((data) => {
          set({ vendors: data, isVendorsLoaded: true });
        });
      }

      // Public visitors subscribe to sanitized public_schedule; signed-in staff upgrade to full bookings
      if (!unsubscribeAuth) {
        unsubscribeAuth = onAuthStateChanged(auth, (user) => {
          if (unsubscribeBookings) {
            unsubscribeBookings();
            unsubscribeBookings = null;
          }

          if (user) {
            unsubscribeBookings = subscribeToBookings((data) => {
              set({ bookings: data, isBookingsLoaded: true });
              void backfillPublicSchedule(data);
            });
            if (!unsubscribeAdmins) {
              unsubscribeAdmins = subscribeToAdmins((data) => {
                set({ admins: data, isAdminsLoaded: true });
              });
            }
            if (!unsubscribeInventory) {
              unsubscribeInventory = subscribeToInventory((data) => {
                set({ inventory: data, isInventoryLoaded: true });
              });
            }
          } else {
            unsubscribeBookings = subscribeToPublicSchedule((data) => {
              set({ bookings: data, isBookingsLoaded: true });
            });
            if (unsubscribeAdmins) { unsubscribeAdmins(); unsubscribeAdmins = null; }
            if (unsubscribeInventory) { unsubscribeInventory(); unsubscribeInventory = null; }
            set({ admins: [], isAdminsLoaded: false, inventory: [], isInventoryLoaded: false });
          }
        });
      }
    }

    // Return clean up function
    return () => {
      subscriptionCount--;
      if (subscriptionCount <= 0) {
        subscriptionCount = 0;
        if (unsubscribeConfig) { unsubscribeConfig(); unsubscribeConfig = null; }
        if (unsubscribeFacilities) { unsubscribeFacilities(); unsubscribeFacilities = null; }
        if (unsubscribeBookings) { unsubscribeBookings(); unsubscribeBookings = null; }
        if (unsubscribeTransactions) { unsubscribeTransactions(); unsubscribeTransactions = null; }
        if (unsubscribeVendors) { unsubscribeVendors(); unsubscribeVendors = null; }
        
        if (unsubscribeAdmins) { unsubscribeAdmins(); unsubscribeAdmins = null; }
        if (unsubscribeInventory) { unsubscribeInventory(); unsubscribeInventory = null; }
        if (unsubscribeAuth) { unsubscribeAuth(); unsubscribeAuth = null; }
      }
    };
  }
}));
