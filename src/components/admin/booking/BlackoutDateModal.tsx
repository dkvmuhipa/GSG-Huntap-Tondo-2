import React, { useEffect, useState } from 'react';
import { CalendarOff, X, AlertTriangle, Loader2 } from 'lucide-react';
import { getLocalDateISO } from '../../../lib/dateUtils';

interface BlackoutDateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmBlackout: (
    startDate: string,
    endDate: string,
    reason: string
  ) => Promise<{ success: boolean; conflictBooking?: any }>;
}

export default function BlackoutDateModal({
  isOpen,
  onClose,
  onConfirmBlackout,
}: BlackoutDateModalProps) {
  const [startDate, setStartDate] = useState(getLocalDateISO());
  const [endDate, setEndDate] = useState(getLocalDateISO());
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const today = getLocalDateISO();
    setStartDate(today);
    setEndDate(today);
    setReason('');
    setError(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !reason.trim()) {
      setError('Tanggal dan alasan pemblokiran wajib diisi.');
      return;
    }
    const safeEnd = endDate && endDate >= startDate ? endDate : startDate;
    setIsSaving(true);
    setError(null);
    try {
      const res = await onConfirmBlackout(startDate, safeEnd, reason.trim());
      if (!res.success) {
        if (res.conflictBooking) {
          setError(
            `Tanggal sudah terisi oleh "${res.conflictBooking.purpose || 'Acara'}" (${res.conflictBooking.customerName}) pada ${res.conflictBooking.startDate}.`
          );
        } else {
          setError('Gagal memblokir tanggal.');
        }
        return;
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Terjadi kesalahan saat memblokir tanggal.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-md w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto">
        <div className="px-5 py-4 border-b border-[#E4E4E7] flex items-center justify-between gap-3 bg-[#FAFAFA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] text-[#525252] border border-[#E4E4E7] flex items-center justify-center shrink-0">
              <CalendarOff className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#171717] truncate">Blokir Tanggal Pemeliharaan / Agenda</h3>
              <p className="text-xs text-[#737373] truncate">Tanggal tidak bisa disewa &amp; tidak masuk piutang keuangan.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal blokir tanggal"
            className="p-2 rounded-lg text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="blackout-start" className="block text-xs font-medium text-[#525252] mb-1">
                Tanggal Mulai
              </label>
              <input
                id="blackout-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setStartDate(next);
                  if (!endDate || endDate < next) setEndDate(next);
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D4D8] focus:border-[#1E40AF] focus:outline-none text-xs font-mono"
              />
            </div>
            <div>
              <label htmlFor="blackout-end" className="block text-xs font-medium text-[#525252] mb-1">
                Tanggal Selesai
              </label>
              <input
                id="blackout-end"
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D4D8] focus:border-[#1E40AF] focus:outline-none text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="blackout-reason" className="block text-xs font-medium text-[#525252] mb-1">
              Alasan / Agenda Gedung
            </label>
            <input
              id="blackout-reason"
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Perbaikan Atap / Kerja Bakti Warga"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D4D8] focus:border-[#1E40AF] focus:outline-none text-xs"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAFAFA] text-xs font-medium text-[#525252] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#171717] hover:bg-[#262626] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Memblokir...</span>
                </>
              ) : (
                <span>Blokir Tanggal</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
