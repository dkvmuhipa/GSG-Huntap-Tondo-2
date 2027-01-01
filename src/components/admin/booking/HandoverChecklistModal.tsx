import React, { useEffect, useState } from 'react';
import { X, ClipboardCheck, Upload, Trash2, CheckCircle2, Loader2, ExternalLink, Download } from 'lucide-react';
import { uploadToCloudinary } from '../../../lib/cloudinary';
import { formatWitaDateTime } from '../../../lib/dateUtils';
import { downloadHandoverReportPdf } from '../../../services/handoverPdfService';

export interface HandoverReport {
  cleanlinessOk: boolean;
  utilitiesOff: boolean;
  inventoryIntact: boolean;
  keysReturned: boolean;
  notes: string;
  photoUrls: string[];
  checkedAt: string;
  checkedBy: string;
}

interface HandoverChecklistModalProps {
  booking: any | null;
  config?: any;
  actorName: string;
  onClose: () => void;
  onSave: (
    booking: any,
    report: HandoverReport,
    markCompleted: boolean,
    maintenanceLog?: { itemName: string; notes: string }
  ) => Promise<void>;
}

const CHECK_ITEMS: Array<{ key: keyof Pick<HandoverReport, 'cleanlinessOk' | 'utilitiesOff' | 'inventoryIntact' | 'keysReturned'>; label: string; hint: string }> = [
  {
    key: 'cleanlinessOk',
    label: 'Kebersihan Ruangan & Area Luar',
    hint: 'Aula, teras, dan toilet bersih bebas sampah (batas H+1 pagi).',
  },
  {
    key: 'utilitiesOff',
    label: 'Listrik, Lampu, AC/Kipas, & Air Mati',
    hint: 'Seluruh sakelar listrik, pendingin, dan keran air telah dimatikan.',
  },
  {
    key: 'inventoryIntact',
    label: 'Inventaris Kursi, Meja, & Sarana Utuh',
    hint: 'Jumlah kursi/meja sesuai dan tidak ada kerusakan dinding/instalasi.',
  },
  {
    key: 'keysReturned',
    label: 'Kunci Gedung & Gerbang Dikembalikan',
    hint: 'Seluruh kunci telah diterima kembali oleh petugas pengelola.',
  },
];

export default function HandoverChecklistModal({
  booking,
  config,
  actorName,
  onClose,
  onSave,
}: HandoverChecklistModalProps) {
  const [checks, setChecks] = useState({
    cleanlinessOk: false,
    utilitiesOff: false,
    inventoryIntact: false,
    keysReturned: false,
  });
  const [notes, setNotes] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [markCompleted, setMarkCompleted] = useState(true);
  const [logToMaintenance, setLogToMaintenance] = useState(false);
  const [maintenanceItemName, setMaintenanceItemName] = useState('Gedung / Inventaris GSG');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!booking) return;
    const existing: Partial<HandoverReport> = booking.handoverReport || {};
    setChecks({
      cleanlinessOk: Boolean(existing.cleanlinessOk),
      utilitiesOff: Boolean(existing.utilitiesOff),
      inventoryIntact: Boolean(existing.inventoryIntact),
      keysReturned: Boolean(existing.keysReturned),
    });
    setNotes(String(existing.notes || ''));
    setPhotoUrls(Array.isArray(existing.photoUrls) ? existing.photoUrls.slice(0, 2) : []);
    setMarkCompleted(booking.status === 'approved' || booking.status === 'completed');
    setLogToMaintenance(false);
    setMaintenanceItemName('Gedung / Inventaris GSG');
    setError(null);
  }, [booking?.id]);

  if (!booking) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoUrls.length >= 2) {
      setError('Maksimal 2 foto kondisi gedung.');
      return;
    }
    setIsUploading(true);
    setError(null);
    try {
      const res = await uploadToCloudinary(file);
      if (res?.url) {
        setPhotoUrls((prev) => [...prev, res.url].slice(0, 2));
      }
    } catch (err: any) {
      setError(err?.message || 'Gagal mengunggah foto kondisi gedung.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setError(null);
    try {
      const currentReport: HandoverReport = {
        ...checks,
        notes: notes.trim().slice(0, 1000),
        photoUrls,
        checkedAt: booking.handoverReport?.checkedAt || new Date().toISOString(),
        checkedBy: booking.handoverReport?.checkedBy || actorName || 'Pengurus GSG',
      };
      await downloadHandoverReportPdf(booking, currentReport, config);
    } catch (err: any) {
      setError(err?.message || 'Gagal membuat PDF berita acara H+1.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const report: HandoverReport = {
        ...checks,
        notes: notes.trim().slice(0, 1000),
        photoUrls,
        checkedAt: new Date().toISOString(),
        checkedBy: actorName || 'Pengurus GSG',
      };
      const uncheckedLabels = CHECK_ITEMS.filter((i) => !checks[i.key]).map((i) => i.label);
      const maintenancePayload = logToMaintenance
        ? {
            itemName: maintenanceItemName.trim() || 'Gedung / Inventaris GSG',
            notes: [
              `Temuan H+1 (${booking.customerName} - ${booking.startDate})`,
              uncheckedLabels.length > 0 ? `Belum terpenuhi: ${uncheckedLabels.join(', ')}` : '',
              notes.trim(),
            ]
              .filter(Boolean)
              .join(' | '),
          }
        : undefined;
      await onSave(booking, report, markCompleted, maintenancePayload);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan berita acara cek gedung.');
    } finally {
      setIsSaving(false);
    }
  };

  const checkedCount = Object.values(checks).filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-lg w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto">
        <div className="px-5 py-4 border-b border-[#E4E4E7] flex items-center justify-between gap-3 bg-[#FAFAFA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#171717] truncate">
                Berita Acara Cek Gedung &amp; Inventaris (H+1)
              </h3>
              <p className="text-xs text-[#737373] truncate">
                {booking.customerName} — {booking.purpose} ({booking.startDate})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal berita acara"
            className="p-2 rounded-lg text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {booking.handoverReport?.checkedAt && (
            <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#15803D] flex items-center justify-between gap-2">
              <span>
                Terakhir diperiksa oleh <strong>{booking.handoverReport.checkedBy || 'Pengurus'}</strong>
              </span>
              <span className="font-mono tabular-nums text-[11px]">
                {formatWitaDateTime(booking.handoverReport.checkedAt, 'short')}
              </span>
            </div>
          )}

          {/* 4-item checklist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#171717]">Daftar Pemeriksaan Fisik</span>
              <span className="text-[11px] font-mono tabular-nums text-[#525252]">
                {checkedCount} / 4 terpenuhi
              </span>
            </div>
            <div className="space-y-2">
              {CHECK_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    checks[item.key]
                      ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] hover:bg-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checks[item.key]}
                    onChange={(e) =>
                      setChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#D4D4D8] accent-[#16A34A] cursor-pointer"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[#171717] block">{item.label}</span>
                    <span className="text-[11px] text-[#737373] block">{item.hint}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label htmlFor="handover-notes" className="text-xs font-medium text-[#525252] block">
              Catatan Kondisi / Kerusakan / Penggantian (Opsional)
            </label>
            <textarea
              id="handover-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Semua bersih dan kursi lengkap, atau 2 kursi lipat patah dan disepakati ganti rugi..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4D4D8] focus:border-[#1E40AF] focus:outline-none text-xs text-[#171717] resize-none"
            />
          </div>

          {/* Condition photos (max 2) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#525252]">
                Foto Kondisi Gedung / Inventaris (Maks. 2)
              </span>
              <span className="text-[11px] font-mono text-[#737373]">{photoUrls.length}/2</span>
            </div>

            {photoUrls.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {photoUrls.map((url, idx) => (
                  <div
                    key={url}
                    className="relative rounded-xl border border-[#E4E4E7] overflow-hidden bg-[#FAFAFA]"
                  >
                    <img
                      src={url}
                      alt={`Foto kondisi ${idx + 1}`}
                      className="w-full h-28 object-cover"
                    />
                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Buka foto di tab baru"
                        className="p-1.5 rounded-lg bg-white/90 text-[#1E40AF] hover:bg-white shadow-xs"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setPhotoUrls((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Hapus foto"
                        className="p-1.5 rounded-lg bg-white/90 text-[#DC2626] hover:bg-white shadow-xs cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {photoUrls.length < 2 && (
              <label
                className={`w-full min-h-[44px] py-2.5 px-3 rounded-xl border border-dashed border-[#CBD5E1] hover:border-[#1E40AF] bg-[#FAFAFA] hover:bg-white flex items-center justify-center gap-2 text-xs font-medium text-[#475569] cursor-pointer transition-colors ${
                  isUploading ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#1E40AF]" />
                    <span>Mengunggah foto...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-[#1E40AF]" />
                    <span>Unggah Foto Bukti Kondisi (JPG/PNG)</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  disabled={isUploading}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          {/* Optional maintenance log link when any issue or note exists */}
          {(checkedCount < 4 || notes.trim().length > 0) && (
            <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={logToMaintenance}
                  onChange={(e) => setLogToMaintenance(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#D97706] cursor-pointer"
                />
                <span className="text-xs font-medium text-[#92400E]">
                  Catat juga temuan ini ke <strong>Log Perawatan Inventaris</strong>
                </span>
              </label>
              {logToMaintenance && (
                <input
                  type="text"
                  value={maintenanceItemName}
                  onChange={(e) => setMaintenanceItemName(e.target.value)}
                  placeholder="Nama barang/bagian (mis: Kursi Lipat, Kran Toilet)"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#FCD34D] text-xs text-[#171717] outline-none focus:border-[#D97706]"
                />
              )}
            </div>
          )}

          {/* Complete booking toggle */}
          {booking.status === 'approved' && (
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] cursor-pointer">
              <input
                type="checkbox"
                checked={markCompleted}
                onChange={(e) => setMarkCompleted(e.target.checked)}
                className="h-4 w-4 rounded accent-[#1E40AF] cursor-pointer"
              />
              <span className="text-xs font-medium text-[#1E40AF]">
                Sekaligus tandai status booking menjadi <strong>Selesai (Completed)</strong>
              </span>
            </label>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E4E7]">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf || isSaving || isUploading}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-xs font-semibold text-[#1E40AF] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Membuat PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PDF Berita Acara</span>
                </>
              )}
            </button>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving || isUploading}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAFAFA] text-xs font-medium text-[#525252] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving || isUploading}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Simpan Berita Acara</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
