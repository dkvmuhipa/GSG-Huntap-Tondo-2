import React, { useEffect, useState } from 'react';
import { CalendarClock, X, AlertTriangle, CheckCircle2, MessageCircle, Loader2 } from 'lucide-react';
import { formatWitaDate } from '../../../lib/dateUtils';
import { createWhatsAppUrl, generateRescheduleMessage } from '../../../lib/whatsapp';

interface RescheduleModalProps {
  booking: any | null;
  onClose: () => void;
  onConfirmReschedule: (
    booking: any,
    newStartDate: string,
    newEndDate: string,
    reason: string
  ) => Promise<{ success: boolean; conflictBooking?: any }>;
}

export default function RescheduleModal({
  booking,
  onClose,
  onConfirmReschedule,
}: RescheduleModalProps) {
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneState, setDoneState] = useState<{ oldStart: string; newStart: string; newEnd: string; reason: string } | null>(null);

  useEffect(() => {
    if (!booking) return;
    setNewStartDate(booking.startDate || '');
    setNewEndDate(booking.endDate || booking.startDate || '');
    setReason('');
    setError(null);
    setDoneState(null);
  }, [booking?.id]);

  if (!booking) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStartDate) {
      setError('Tanggal baru wajib dipilih.');
      return;
    }
    const safeEnd = newEndDate && newEndDate >= newStartDate ? newEndDate : newStartDate;
    setIsSaving(true);
    setError(null);
    try {
      const res = await onConfirmReschedule(booking, newStartDate, safeEnd, reason);
      if (!res.success) {
        if (res.conflictBooking) {
          setError(
            `Bentrok dengan jadwal "${res.conflictBooking.purpose || 'Acara'}" (${res.conflictBooking.customerName}) pada ${res.conflictBooking.startDate}.`
          );
        } else {
          setError('Gagal menyimpan perubahan jadwal.');
        }
        return;
      }
      setDoneState({
        oldStart: booking.startDate || '',
        newStart: newStartDate,
        newEnd: safeEnd,
        reason: reason.trim(),
      });
    } catch (err: any) {
      setError(err?.message || 'Terjadi kesalahan saat menjadwalkan ulang.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-md w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto">
        <div className="px-5 py-4 border-b border-[#E4E4E7] flex items-center justify-between gap-3 bg-[#FAFAFA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#171717] truncate">Jadwal Ulang (Reschedule)</h3>
              <p className="text-xs text-[#737373] truncate">{booking.customerName} — {booking.purpose}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal reschedule"
            className="p-2 rounded-lg text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {doneState ? (
          <div className="p-5 space-y-4">
            <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#16A34A] mx-auto" />
              <p className="text-sm font-semibold text-[#15803D]">Jadwal Berhasil Dipindahkan</p>
              <p className="text-xs text-[#166534]">
                {doneState.oldStart ? formatWitaDate(doneState.oldStart, { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                {' → '}
                <strong>{formatWitaDate(doneState.newStart, { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {booking.phone && (
                <a
                  href={createWhatsAppUrl(
                    booking.phone,
                    generateRescheduleMessage(booking, doneState.oldStart, doneState.newStart, doneState.newEnd, doneState.reason)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Kirim Info Jadwal Baru (WA)</span>
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#171717] text-xs font-semibold cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-xs text-[#525252]">
              Jadwal saat ini:{' '}
              <strong className="text-[#171717]">
                {booking.startDate ? formatWitaDate(booking.startDate, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '-'}
              </strong>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reschedule-start" className="block text-xs font-medium text-[#525252] mb-1">
                  Tanggal Mulai Baru
                </label>
                <input
                  id="reschedule-start"
                  type="date"
                  required
                  value={newStartDate}
                  onChange={(e) => {
                    const next = e.target.value;
                    setNewStartDate(next);
                    if (!newEndDate || newEndDate < next) setNewEndDate(next);
                  }}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D4D8] focus:border-[#1E40AF] focus:outline-none text-xs font-mono"
                />
              </div>
              <div>
                <label htmlFor="reschedule-end" className="block text-xs font-medium text-[#525252] mb-1">
                  Tanggal Selesai Baru
                </label>
                <input
                  id="reschedule-end"
                  type="date"
                  min={newStartDate}
                  value={newEndDate}
                  onChange={(e) => setNewEndDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D4D8] focus:border-[#1E40AF] focus:outline-none text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reschedule-reason" className="block text-xs font-medium text-[#525252] mb-1">
                Alasan Perubahan (Opsional)
              </label>
              <input
                id="reschedule-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Penyesuaian jadwal keluarga / cuaca"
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
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <span>Simpan Jadwal Baru</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
