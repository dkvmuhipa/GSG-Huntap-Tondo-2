import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X, Landmark, CheckCircle2, AlertTriangle, PlusCircle } from 'lucide-react';
import { formatWitaDateTime } from '../../../lib/dateUtils';
import type { BankReconciliationRecord } from '../../../lib/financeUtils';

interface BankReconciliationModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalOps: number;
  totalDevFund: number;
  lastRecord?: BankReconciliationRecord | null;
  onSaveRecord: (record: BankReconciliationRecord) => Promise<void>;
  onCreateAdjustment: (payload: {
    type: 'income' | 'expense';
    amount: number;
    source: string;
    notes: string;
  }) => void;
}

export default function BankReconciliationModal({
  isOpen,
  onClose,
  totalOps,
  totalDevFund,
  lastRecord,
  onSaveRecord,
  onCreateAdjustment,
}: BankReconciliationModalProps) {
  const bookBalance = Math.round(totalOps + totalDevFund);
  const [bankInput, setBankInput] = useState('');
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setBankInput(bookBalance > 0 ? String(bookBalance).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '');
      setNote('');
    }
  }, [isOpen, bookBalance]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatInput = (val: string) => {
    const clean = val.replace(/\D/g, '');
    return clean ? clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
  };

  const bankBalance = Number(bankInput.replace(/\D/g, '')) || 0;
  const diff = bankBalance - bookBalance;
  const hasInput = bankInput.trim().length > 0;

  const handleSaveCheck = async () => {
    setIsSaving(true);
    try {
      await onSaveRecord({
        bankBalance,
        bookBalance,
        diff,
        reconciledAt: new Date().toISOString(),
        note: note.trim() || undefined,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleRecordDiff = () => {
    const absDiff = Math.abs(diff);
    if (absDiff <= 0) return;
    const isIncome = diff > 0;
    onClose();
    onCreateAdjustment({
      type: isIncome ? 'income' : 'expense',
      amount: absDiff,
      source: isIncome ? 'Bagi Hasil / Koreksi Saldo Bank' : 'Biaya Admin Bank / Selisih Rekonsiliasi',
      notes: note.trim() || `Penyesuaian rekonsiliasi saldo bank (Buku: Rp ${bookBalance.toLocaleString('id-ID')}, Bank: Rp ${bankBalance.toLocaleString('id-ID')})`,
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-3 sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        className="bg-white rounded-3xl p-5 sm:p-8 w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto shadow-2xl relative border border-slate-100"
      >
        <div className="flex justify-between items-start mb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200/80 mb-1.5">
              <Landmark className="w-3 h-3" />
              Rekonsiliasi Bank
            </span>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Cocokkan Saldo Rekening</h3>
            <p className="text-slate-500 text-xs mt-0.5">Bandingkan saldo buku kas aplikasi dengan saldo nyata rekening resmi gedung / bank.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
            aria-label="Tutup modal rekonsiliasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div className="flex justify-between items-center text-xs text-slate-500">
              <span>Saldo Buku Kas (Aplikasi)</span>
              <span className="font-mono tabular-nums font-bold text-slate-900">
                Rp {bookBalance.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between items-center text-[11px] text-slate-400">
              <span>Operasional: Rp {Math.round(totalOps).toLocaleString('id-ID')}</span>
              <span>Cadangan: Rp {Math.round(totalDevFund).toLocaleString('id-ID')}</span>
            </div>
            {lastRecord?.reconciledAt && (
              <p className="text-[10px] text-slate-400 pt-1.5 border-t border-slate-200/70">
                Terakhir dicek: {formatWitaDateTime(lastRecord.reconciledAt)}
                {lastRecord.diff === 0 ? ' (Klop)' : ` (Selisih Rp ${Math.abs(lastRecord.diff).toLocaleString('id-ID')})`}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5 pl-1">
              Saldo Nyata Rekening / Mutasi Bank (Rp)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={bankInput}
                onChange={(e) => setBankInput(formatInput(e.target.value))}
                placeholder="0"
                className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-3 text-lg font-black text-slate-900 font-mono tabular-nums outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5 pl-1">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Cek mutasi rekening tanggal 28 Des"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-primary transition-all"
            />
          </div>

          {hasInput && (
            <div
              className={`p-4 rounded-2xl border flex items-start gap-3 ${
                diff === 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {diff === 0 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="text-xs leading-relaxed">
                {diff === 0 ? (
                  <p className="font-bold">Saldo Cocok (Klop) — tidak ada selisih.</p>
                ) : (
                  <>
                    <p className="font-bold">
                      Selisih: {diff > 0 ? '+' : '-'}Rp {Math.abs(diff).toLocaleString('id-ID')}
                    </p>
                    <p className="text-[11px] mt-0.5 opacity-90">
                      {diff > 0
                        ? 'Saldo bank lebih besar dari buku kas (mungkin bagi hasil/bunga atau pemasukan belum tercatat).'
                        : 'Saldo bank lebih kecil dari buku kas (mungkin biaya admin bank atau pengeluaran belum tercatat).'}
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            {hasInput && diff !== 0 && (
              <button
                type="button"
                onClick={handleRecordDiff}
                className="w-full py-3 rounded-2xl bg-primary hover:bg-blue-800 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                {diff > 0 ? 'Catat Selisih sebagai Pemasukan' : 'Catat Selisih sebagai Pengeluaran'}
              </button>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-wider transition-all"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={isSaving || !hasInput}
                onClick={handleSaveCheck}
                className="flex-1 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider transition-all disabled:opacity-50"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan Hasil Cek'}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
