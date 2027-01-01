import React, { useEffect, useState } from 'react';
import { X, Wallet, CheckCircle2, AlertCircle, ExternalLink, Loader2 } from 'lucide-react';
import { getBookingPaymentSummary, MIN_DP_PERCENT } from '../../../lib/paymentUtils';

interface BookingPaymentModalProps {
  booking: any | null;
  onClose: () => void;
  onSubmitPayment: (
    booking: any,
    amount: number,
    stage: 'dp' | 'settlement' | 'full'
  ) => Promise<void>;
}

export default function BookingPaymentModal({
  booking,
  onClose,
  onSubmitPayment,
}: BookingPaymentModalProps) {
  const [amountInput, setAmountInput] = useState('');
  const [stage, setStage] = useState<'dp' | 'settlement' | 'full'>('dp');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const summary = booking ? getBookingPaymentSummary(booking) : null;

  useEffect(() => {
    if (!booking || !summary) return;
    setError(null);
    if (summary.paidAmount > 0) {
      setStage('settlement');
      setAmountInput(String(summary.remainingAmount));
    } else {
      setStage('dp');
      setAmountInput(String(summary.minDpAmount));
    }
  }, [booking?.id]);

  if (!booking || !summary) return null;

  const numericAmount = Math.max(0, Math.round(Number(amountInput.replace(/\D/g, '')) || 0));
  const belowMinDp = summary.paidAmount === 0 && numericAmount > 0 && numericAmount < summary.minDpAmount;
  const exceedsRemaining = summary.remainingAmount > 0 && numericAmount > summary.remainingAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) {
      setError('Masukkan nominal pembayaran yang valid (lebih dari Rp 0).');
      return;
    }
    if (exceedsRemaining) {
      setError(
        `Nominal melebihi sisa tagihan (maks. Rp ${summary.remainingAmount.toLocaleString('id-ID')}).`
      );
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const resolvedStage: 'dp' | 'settlement' | 'full' =
        numericAmount >= summary.remainingAmount
          ? summary.paidAmount > 0
            ? 'settlement'
            : 'full'
          : 'dp';
      await onSubmitPayment(booking, numericAmount, resolvedStage);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal mencatat pembayaran ke buku kas.');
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
              <Wallet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#171717] truncate">
                Catat Pembayaran &amp; Sinkron Kas
              </h3>
              <p className="text-xs text-[#737373] truncate">
                {booking.customerName} — {booking.purpose}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pembayaran"
            className="p-2 rounded-lg text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
              <span className="text-[10px] font-medium text-[#737373] block">Total Sewa</span>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#171717]">
                Rp {summary.totalAmount.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0]">
              <span className="text-[10px] font-medium text-[#15803D] block">Sudah Masuk</span>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#15803D]">
                Rp {summary.paidAmount.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A]">
              <span className="text-[10px] font-medium text-[#B45309] block">Sisa Tagihan</span>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#B45309]">
                Rp {summary.remainingAmount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {booking.paymentProofUrl && (
            <a
              href={booking.paymentProofUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-medium text-[#1E40AF] hover:bg-[#DBEAFE] transition-colors"
            >
              <span>Lihat Bukti Transfer Unggahan Warga</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          )}

          {/* Quick presets */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#525252] block">Pilih Tahap Pembayaran</span>
            <div className="grid grid-cols-2 gap-2">
              {summary.paidAmount === 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setStage('dp');
                      setAmountInput(String(summary.minDpAmount));
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      stage === 'dp'
                        ? 'bg-[#EFF6FF] border-[#1E40AF] text-[#1E40AF]'
                        : 'bg-white border-[#E4E4E7] text-[#525252] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <span className="text-[11px] font-semibold block">DP Minimal {MIN_DP_PERCENT}%</span>
                    <span className="text-xs font-mono tabular-nums">
                      Rp {summary.minDpAmount.toLocaleString('id-ID')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStage('full');
                      setAmountInput(String(summary.totalAmount));
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      stage === 'full'
                        ? 'bg-[#F0FDF4] border-[#15803D] text-[#15803D]'
                        : 'bg-white border-[#E4E4E7] text-[#525252] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <span className="text-[11px] font-semibold block">Bayar Lunas 100%</span>
                    <span className="text-xs font-mono tabular-nums">
                      Rp {summary.totalAmount.toLocaleString('id-ID')}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStage('settlement');
                    setAmountInput(String(summary.remainingAmount));
                  }}
                  className="col-span-2 min-h-[44px] px-3.5 py-2 rounded-xl border bg-[#F0FDF4] border-[#15803D] text-[#15803D] text-left cursor-pointer"
                >
                  <span className="text-[11px] font-semibold block">Pelunasan Sisa Tagihan</span>
                  <span className="text-xs font-mono tabular-nums">
                    Rp {summary.remainingAmount.toLocaleString('id-ID')}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Editable amount input */}
          <div className="space-y-1.5">
            <label htmlFor="booking-payment-amount" className="text-xs font-medium text-[#525252] block">
              Nominal Diterima (Rp)
            </label>
            <input
              id="booking-payment-amount"
              type="number"
              min={1}
              max={summary.remainingAmount > 0 ? summary.remainingAmount : undefined}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#D4D4D8] focus:border-[#1E40AF] focus:outline-none text-sm font-mono tabular-nums font-semibold text-[#171717]"
              placeholder="Contoh: 250000"
              required
            />
            {belowMinDp && (
              <p className="text-[11px] text-[#B45309] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Nominal di bawah DP minimal {MIN_DP_PERCENT}% (Rp{' '}
                  {summary.minDpAmount.toLocaleString('id-ID')}). Tetap dapat disimpan jika disetujui pengurus.
                </span>
              </p>
            )}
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
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving || numericAmount <= 0 || exceedsRemaining}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Simpan &amp; Catat ke Kas</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
