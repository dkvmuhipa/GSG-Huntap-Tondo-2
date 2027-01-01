import type {
  BankReconciliationRecord,
  RecurringExpenseTemplate,
} from '../lib/financeUtils';
import type { BookingPaymentStatus } from '../lib/paymentUtils';

export interface TransactionRecord {
  id: string;
  date: string;
  eventDate?: string;
  source: string;
  amount: number;
  devFund?: number;
  ops?: number;
  type: 'income' | 'expense' | 'reallocation';
  category: string;
  paymentMethod?: 'cash' | 'transfer' | 'qris';
  notes?: string;
  status?: string;
  receiptUrl?: string;
  receiptNo?: string;
  allocationMode?: 'auto' | 'full_ops' | 'full_dev';
  expenseSource?: 'ops' | 'dev';
  transferDirection?: 'ops_to_dev' | 'dev_to_ops';
  organizerType?: string;
  organizerName?: string;
  recurringId?: string;
  addedBy?: string;
  addedByName?: string;
  addedByRole?: string;
  bookingId?: string;
  countAsEvent?: boolean;
  createdAt?: unknown;
  [key: string]: any;
}

export interface BookingRecord {
  id: string;
  customerName?: string;
  phone?: string;
  nik?: string;
  address?: string;
  organization?: string;
  organizerType?: string;
  organizerName?: string;
  purpose?: string;
  packageName?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  attendees?: number | string;
  notes?: string;
  amount?: number;
  paidAmount?: number;
  paymentStatus?: BookingPaymentStatus | string;
  paymentProofUrl?: string;
  status?: string;
  isPublic?: boolean;
  receiptNo?: string;
  signToken?: string;
  tenantSignatureDataUrl?: string;
  signedAt?: string;
  hMinus1RemindedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  refundAmount?: number;
  handoverReport?: {
    cleanlinessOk: boolean;
    utilitiesOff: boolean;
    inventoryIntact: boolean;
    keysReturned: boolean;
    notes: string;
    photoUrls: string[];
    checkedAt: string;
    checkedBy: string;
  };
  selectedInventory?: Record<string, number>;
  createdAt?: unknown;
  [key: string]: any;
}

export interface FacilityRecord {
  id: string;
  title?: string;
  price?: string;
  duration?: string;
  iconName?: string;
  imageUrl?: string;
  capacity?: string;
  features?: string[];
  highlight?: boolean;
  [key: string]: any;
}

export interface InventoryItemRecord {
  id: string;
  name?: string;
  category?: string;
  totalQuantity?: number;
  goodQuantity?: number;
  brokenQuantity?: number;
  price?: number;
  lastUpdated?: unknown;
  [key: string]: any;
}

export type AdminRole = 'owner' | 'admin' | 'editor' | 'finance' | 'bendahara';

export interface AdminRecord {
  id: string;
  email: string;
  displayName?: string;
  role: AdminRole;
  addedAt: any;
  [key: string]: any;
}

export interface GlobalConfig {
  isAvailable?: boolean;
  currentEvent?: string;
  manualStatus?: string;
  webMaintenanceMode?: boolean;
  webMaintenanceTitle?: string;
  webMaintenanceMessage?: string;
  webMaintenanceEta?: string;
  devFund?: string;
  opsFund?: string;
  devFundRate?: number;
  monthlyBudget?: number;
  heroTitle?: string;
  heroSubtitle?: string;
  heroTagline?: string;
  heroBadgeLocation?: string;
  heroBadgeCategory?: string;
  heroImageUrl?: string;
  heroImageCaption?: string;
  heroStatCapacity?: string;
  heroStatAudio?: string;
  heroStatTransparency?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactHours?: string;
  contactAddress?: string;
  contactMapsUrl?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  bankAccountInfo?: string;
  cleaningFee?: number;
  socialInstagram?: string;
  socialFacebook?: string;
  showAnnouncementTicker?: boolean;
  announcements?: Array<{ id?: string; text: string; type?: string; active?: boolean }>;
  galleryImages?: Array<{ url: string; title: string; category: string }>;
  recurringExpenses?: RecurringExpenseTemplate[];
  lastBankReconciliation?: BankReconciliationRecord | null;
  reportOrgName?: string;
  reportFinanceName?: string;
  reportFinanceSignature?: string | null;
  reportBendaharaName?: string;
  reportBendaharaSignature?: string | null;
  reportAuthorName?: string;
  reportStamp?: string | null;
  receiptSignatureMode?: string;
  receiptPrimaryItemPrefix?: string;
  receiptInventoryItems?: Record<string, { label?: string; unitPrice?: number }>;
  [key: string]: any;
}
