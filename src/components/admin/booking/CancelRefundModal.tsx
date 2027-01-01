import React, { useEffect, useState } from 'react';
import { X, Ban, AlertTriangle, Loader2 } from 'lucide-react';
import { calculateCancellationRefund } from '../../../lib/paymentUtils';

interface CancelRefundModalProps {
  booking: any | null;
  onClose: () => void;
  onConfirmCancel: (booking: any, refundAmount: number, reason: string) => Promise<void>;
}

export default function CancelRefundModal({
  booking,
  onClose,
  onConfirmCancel,
}: CancelRefundModalProps) {
  const [refundInput, setRefundInput] = useState('0');
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calc = booking ? calculateCancellationRefund(booking) : null;

  useEffect(() => {
    if (!booking || !calc) return;
    setRefundInput(String(calc.refundAmount));
    setReason('');
    setError(null);
  }, [booking?.id]);

  if (!booking || !calc) return null;

  const numericRefund = Math.max(0, Math.round(Number(refundInput.replace(/\D/g, '')) || 0));
  const exceedsPaid = numericRefund > calc.paidAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (exceedsPaid) {
      setError(`Nominal refund tidak boleh melebihi dana masuk (Rp ${calc.paidAmount.toLocaleString('id-ID')}).`);
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onConfirmCancel(booking, numericRefund, reason.trim());
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal memproses pembatalan dan refund.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-md w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto">
        <div className="px-5 py-4 border-b border-[#E4E4E7] flex items-center justify-between gap-3 bg-[#FEF2F2]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white text-[#DC2626] border border-[#FECACA] flex items-center justify-center shrink-0">
              <Ban className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#991B1B] truncate">
                Batalkan Jadwal &amp; Hitung Refund
              </h3>
              <p className="text-xs text-[#B91C1C] truncate">
                {booking.customerName} — {booking.startDate}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pembatalan"
            className="p-2 rounded-lg text-[#B91C1C] hover:bg-white/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
              <span className="text-[10px] font-medium text-[#737373] block">Dana Sudah Masuk</span>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#171717]">
                Rp {calc.paidAmount.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
              <span className="text-[10px] font-medium text-[#737373] block">Selisih ke Hari H (WITA)</span>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#171717]">
                {calc.daysBeforeEvent >= 0 ? `H-${calc.daysBeforeEvent}` : `H+${Math.abs(calc.daysBeforeEvent)}`}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
            <div>
              <p className="font-semibold">{calc.policyLabel}</p>
              <p className="text-[11px] mt-0.5">
                Rekomendasi sistem: <strong>Rp {calc.refundAmount.toLocaleString('id-ID')}</strong>. Jadwal akan otomatis dibuka kembali di kalender publik.
              </p>
            </div>
          </div>

          {calc.paidAmount > 0 && (
            <div className="space-y-1.5">
              <label htmlFor="cancel-refund-amount" className="text-xs font-medium text-[#525252] block">
                Nominal Refund Dicatat ke Pengeluaran Kas (Rp)
              </label>
              <input
                id="cancel-refund-amount"
                type="number"
                min={0}
                max={calc.paidAmount}
                value={refundInput}
                onChange={(e) => setRefundInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#D4D4D8] focus:border-[#DC2626] focus:outline-none text-sm font-mono tabular-nums font-semibold text-[#171717]"
              />
              <p className="text-[11px] text-[#737373]">
                Isi <strong>0</strong> jika DP hangus (tidak ada pengeluaran refund di buku kas).
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="cancel-reason" className="text-xs font-medium text-[#525252] block">
              Alasan Pembatalan
            </label>
            <textarea
              id="cancel-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Acara keluarga ditunda / Force majeure"
              className="w-full px-3.5 py-2 rounded-xl border border-[#D4D4D8] focus:border-[#DC2626] focus:outline-none text-xs text-[#171717] resize-none"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAFAFA] text-xs font-medium text-[#525252] cursor-pointer"
            >
              Kembali
            </button>
            <button
              type="submit"
              disabled={isSaving || exceedsPaid}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <Ban className="w-3.5 h-3.5" />
                  <span>Konfirmasi Batal</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
