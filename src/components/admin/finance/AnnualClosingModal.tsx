import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle2, 
  FileText, 
  Award, 
  Layers, 
  Sparkles,
  ChevronDown
} from 'lucide-react';

import { useAppStore } from '../../../store/useAppStore';

interface AnnualClosingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerateReport: (year: string) => void;
  transactions: any[];
  bookings: any[];
  initialYear?: string;
}

export default function AnnualClosingModal({
  isOpen,
  onClose,
  onGenerateReport,
  transactions,
  bookings,
  initialYear
}: AnnualClosingModalProps) {
  const config = useAppStore((state) => state.config);
  const devFundPct = Math.round((config?.devFundRate ?? 0.2) * 100);
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<string>(
    initialYear || currentYear.toString()
  );

  // Available years from transactions or default last 5 years
  const availableYears = useMemo(() => {
    const yearSet = new Set<string>();
    yearSet.add(currentYear.toString());
    yearSet.add((currentYear - 1).toString());

    transactions.forEach(t => {
      if (t.date && t.date.length >= 4) {
        yearSet.add(t.date.substring(0, 4));
      }
    });

    bookings.forEach(b => {
      if (b.startDate && b.startDate.length >= 4) {
        yearSet.add(b.startDate.substring(0, 4));
      }
    });

    return Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  }, [transactions, bookings, currentYear]);

  // Quick summary for selected year
  const yearSummary = useMemo(() => {
    const yearTxs = transactions.filter(t => t.date && t.date.startsWith(selectedYear));
    const validStatuses = ['approved', 'dp_paid', 'confirmed', 'completed'];
    const yearBookings = bookings.filter(b =>
      !b.isBlackout &&
      b.startDate &&
      b.startDate.startsWith(selectedYear) &&
      validStatuses.includes(b.status)
    );

    const income = yearTxs
      .filter(t => t.type === 'income')
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

    const expense = yearTxs
      .filter(t => t.type === 'expense')
      .reduce((acc, curr) => acc + Math.abs(Number(curr.amount) || 0), 0);

    const net = income - expense;
    const savingGrowth = yearTxs.reduce((acc, curr) => acc + (Number(curr.devFund) || 0), 0);
    const opsGrowth = yearTxs.reduce((acc, curr) => acc + (Number(curr.ops) || 0), 0);

    return {
      eventsCount: yearBookings.length,
      income,
      expense,
      net,
      savingGrowth,
      opsGrowth
    };
  }, [transactions, bookings, selectedYear]);

  // Keyboard Escape listener
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-md"
        />

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] bg-white rounded-3xl sm:rounded-[2rem] shadow-2xl border border-gray-100 z-10 flex flex-col overflow-hidden"
        >
          {/* Header Accent (Pinned) */}
          <div className="shrink-0 flex items-start justify-between gap-3 p-5 sm:p-6 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base sm:text-xl font-black text-gray-900 tracking-tight leading-tight">
                  Tutup Buku & Laporan Tahunan
                </h3>
                <p className="text-[11px] sm:text-xs text-gray-500 font-medium mt-0.5 leading-snug">
                  Rekapitulasi resmi 12 bulan untuk pertanggungjawaban warga Huntap Tondo 2
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal tutup buku"
              className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Form Content */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* Year Selector */}
            <div>
              <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-2 px-1">
                Pilih Tahun Anggaran Buku
              </label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl pl-10 pr-10 py-3 text-sm font-black text-gray-900 outline-none focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer"
                >
                  {availableYears.map(yr => (
                    <option key={yr} value={yr}>
                      {yr} {yr === currentYear.toString() ? '— Tahun Berjalan' : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Quick Metrics Grid */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                  Pratinjau Kinerja Tahun {selectedYear}
                </span>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                  {yearSummary.eventsCount} Kegiatan Terlaksana
                </span>
              </div>

              {/* Row 1: Visual equation Uang Masuk − Uang Keluar = Sisa Uang */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
                <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 min-w-0">
                  <p className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Uang Masuk</p>
                  <p className="text-base font-black text-emerald-700 mt-0.5 tabular-nums break-words">
                    Rp {Math.round(yearSummary.income).toLocaleString('id-ID')}
                  </p>
                </div>

                <span className="text-center text-sm sm:text-base font-black text-slate-400 leading-none">−</span>

                <div className="p-3.5 rounded-2xl bg-rose-50/60 border border-rose-100 min-w-0">
                  <p className="text-[10px] font-black text-rose-600 uppercase tracking-wider">Uang Keluar</p>
                  <p className="text-base font-black text-rose-700 mt-0.5 tabular-nums break-words">
                    Rp {Math.round(yearSummary.expense).toLocaleString('id-ID')}
                  </p>
                </div>

                <span className="text-center text-sm sm:text-base font-black text-slate-400 leading-none">=</span>

                <div className={`p-3.5 rounded-2xl text-white min-w-0 ${yearSummary.net >= 0 ? 'bg-blue-600' : 'bg-rose-600'}`}>
                  <p className={`text-[10px] font-black uppercase tracking-wider ${yearSummary.net >= 0 ? 'text-blue-100' : 'text-rose-100'}`}>
                    {yearSummary.net >= 0 ? 'Sisa Uang' : 'Kekurangan Uang'}
                  </p>
                  <p className="text-base font-black mt-0.5 tabular-nums break-words">
                    Rp {Math.round(yearSummary.net).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>

              {/* Row 2: Connected 2-color proportional bar (impossible to double-count!) */}
              {(() => {
                const pocketTotal = yearSummary.savingGrowth + yearSummary.opsGrowth;
                const canDrawBar = pocketTotal > 0 && yearSummary.savingGrowth >= 0 && yearSummary.opsGrowth >= 0;
                const tabunganPct = canDrawBar ? Math.round((yearSummary.savingGrowth / pocketTotal) * 100) : 0;
                const opsPct = canDrawBar ? 100 - tabunganPct : 0;
                return (
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2.5">
                    <p className="text-[11px] font-bold text-primary">
                      {yearSummary.net >= 0
                        ? `Isi dari Sisa Uang Rp ${Math.round(yearSummary.net).toLocaleString('id-ID')} di atas (1 uang dibagi 2 kantong, bukan tambahan):`
                        : `Kekurangan Uang Rp ${Math.round(yearSummary.net).toLocaleString('id-ID')} terdiri dari 2 kantong:`}
                    </p>

                    {canDrawBar && (
                      <div className="w-full h-3 rounded-full overflow-hidden bg-blue-200 flex">
                        <div
                          className="h-full bg-[#1E40AF] transition-all duration-300"
                          style={{ width: `${tabunganPct}%` }}
                          title={`Tabungan Gedung ${tabunganPct}%`}
                        />
                        <div
                          className="h-full bg-[#93C5FD] transition-all duration-300"
                          style={{ width: `${opsPct}%` }}
                          title={`Uang Operasional ${opsPct}%`}
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs tabular-nums">
                      <div className="flex items-center justify-between gap-2 bg-white/80 px-2.5 py-1.5 rounded-lg border border-blue-100">
                        <span className="flex items-center gap-1.5 text-slate-700 font-semibold min-w-0">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#1E40AF] shrink-0" />
                          <span className="truncate">Tabungan Gedung {canDrawBar ? `(${tabunganPct}%)` : ''}</span>
                        </span>
                        <span className="font-black text-[#1E40AF] shrink-0">
                          Rp {Math.round(yearSummary.savingGrowth).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-white/80 px-2.5 py-1.5 rounded-lg border border-blue-100">
                        <span className="flex items-center gap-1.5 text-slate-700 font-semibold min-w-0">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#93C5FD] shrink-0" />
                          <span className="truncate">Uang Operasional {canDrawBar ? `(${opsPct}%)` : ''}</span>
                        </span>
                        <span className={`font-black shrink-0 ${yearSummary.opsGrowth < 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                          Rp {Math.round(yearSummary.opsGrowth).toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Infographic Features List */}
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-2">
              <p className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                Isi Laporan yang Akan Dicetak:
              </p>
              <ul className="text-[11px] text-gray-600 space-y-1.5 list-disc list-inside leading-relaxed">
                <li>Ringkasan uang masuk, keluar, sisa uang, dan jumlah acara setahun</li>
                <li>Catatan uang masuk &amp; keluar per bulan (Januari - Desember)</li>
                <li>Rincian keperluan pengeluaran (listrik, kebersihan, perbaikan, alat)</li>
                <li>Pembagian sisa uang: Tabungan Gedung vs Uang Operasional (tidak dijumlahkan dua kali)</li>
                <li>Tanda tangan pengurus, cap stempel resmi, dan kode QR verifikasi</li>
              </ul>
            </div>
          </div>

          {/* Pinned Action Buttons */}
          <div className="shrink-0 flex flex-col-reverse sm:flex-row items-center gap-2.5 sm:gap-3 p-4 sm:p-6 pt-3.5 border-t border-gray-100 bg-white">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGenerateReport(selectedYear);
              }}
              className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Buka Pratinjau Laporan</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
