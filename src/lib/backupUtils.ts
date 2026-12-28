import { getLocalDateISO, formatWitaDateTime } from './dateUtils';

export interface RtBackupSnapshot {
  schemaVersion: number;
  project: string;
  exportedAt: string;
  exportedAtWita: string;
  exportedBy: string;
  counts: {
    bookings: number;
    transactions: number;
    inventory: number;
    facilities: number;
    admins: number;
  };
  data: {
    config: any;
    bookings: any[];
    transactions: any[];
    inventory: any[];
    facilities: any[];
    admins: any[];
  };
}

export function buildBackupPayload(input: {
  config: any;
  bookings: any[];
  transactions: any[];
  inventory: any[];
  facilities: any[];
  admins: any[];
  exportedBy?: string;
}): RtBackupSnapshot {
  const now = new Date();
  const bookings = Array.isArray(input.bookings) ? input.bookings : [];
  const transactions = Array.isArray(input.transactions) ? input.transactions : [];
  const inventory = Array.isArray(input.inventory) ? input.inventory : [];
  const facilities = Array.isArray(input.facilities) ? input.facilities : [];
  const admins = Array.isArray(input.admins) ? input.admins : [];

  return {
    schemaVersion: 1,
    project: 'GSG Huntap Tondo 2',
    exportedAt: now.toISOString(),
    exportedAtWita: formatWitaDateTime(now, 'long'),
    exportedBy: input.exportedBy || 'Pengurus GSG',
    counts: {
      bookings: bookings.length,
      transactions: transactions.length,
      inventory: inventory.length,
      facilities: facilities.length,
      admins: admins.length,
    },
    data: {
      config: input.config || {},
      bookings,
      transactions,
      inventory,
      facilities,
      admins,
    },
  };
}

export function downloadJsonBackup(snapshot: RtBackupSnapshot): string {
  const filename = `GSG-Tondo2_Backup-Arsip_${getLocalDateISO()}.json`;
  const jsonText = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
