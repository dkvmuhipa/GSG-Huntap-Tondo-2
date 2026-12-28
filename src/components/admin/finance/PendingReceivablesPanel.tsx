import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HandCoins, ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatWitaDate } from '../../../lib/dateUtils';
import { getPendingReceivables } from '../../../lib/financeUtils';
import { getPaymentStatusLabel } from '../../../lib/paymentUtils';

interface PendingReceivablesPanelProps {
  bookings: any[];
}

export default function PendingReceivablesPanel({ bookings }: PendingReceivablesPanelProps) {
  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);

  const { items, totalRemaining } = useMemo(() => getPendingReceivables(bookings), [bookings]);
  const visibleItems = showAll ? items : items.slice(0, 4);

  return (
    <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
            <HandCoins className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#171717]">Piutang Sewa Belum Lunas</h3>
            <p className="text-[11px] text-[#737373]">
              {items.length > 0 ? (
                <>
                  <span className="font-mono font-semibold text-[#B45309]">
                    Rp {totalRemaining.toLocaleString('id-ID')}
                  </span>{' '}
                  dari {items.length} booking aktif
                </>
              ) : (
                'Semua booking aktif sudah lunas'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/bookings')}
          className="px-2.5 py-1.5 rounded-lg bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#171717] text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors"
        >
          <span>Booking</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="mt-4">
        {items.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-6 text-xs text-[#15803D] bg-[#F0FDF4] rounded-lg border border-[#BBF7D0]">
            <CheckCircle2 className="w-4 h-4" />
            <span>Tidak ada piutang sewa tertunda saat ini.</span>
          </div>
        ) : (
          <div className="divide-y divide-[#F4F4F5]">
            {visibleItems.map(({ booking, summary }) => (
              <div key={booking.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-xs font-semibold text-[#171717] truncate">
                      {booking.customerName || booking.purpose || 'Penyewa'}
                    </p>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide border ${
                        summary.status === 'dp_paid'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : summary.status === 'verifying'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {getPaymentStatusLabel(summary.status)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#737373]">
                    {booking.startDate ? formatWitaDate(booking.startDate, { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                    {summary.paidAmount > 0 && (
                      <span className="font-mono"> · Masuk Rp {summary.paidAmount.toLocaleString('id-ID')}</span>
                    )}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-mono tabular-nums font-bold text-[#B45309]">
                    Rp {summary.remainingAmount.toLocaleString('id-ID')}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/bookings')}
                    className="text-[10px] font-semibold text-[#1E40AF] hover:underline"
                  >
                    Catat Bayar
                  </button>
                </div>
              </div>
            ))}

            {items.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="w-full pt-2.5 text-[11px] font-semibold text-[#1E40AF] hover:underline text-center"
              >
                {showAll ? 'Tampilkan lebih sedikit' : `Lihat ${items.length - 4} piutang lainnya`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
