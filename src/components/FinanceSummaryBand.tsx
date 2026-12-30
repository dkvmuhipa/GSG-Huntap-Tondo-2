import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { PiggyBank, Receipt, ArrowRight, Image as ImageIcon, Store } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import AnimatedRupiah from './ui/AnimatedRupiah';

export default function FinanceSummaryBand() {
  const transactions = useAppStore((state) => state.transactions);
  const config = useAppStore((state) => state.config);

  const totalDevFund = transactions.reduce((acc, curr) => acc + (Number(curr.devFund) || 0), 0);
  const totalOps = transactions.reduce((acc, curr) => acc + (Number(curr.ops) || 0), 0);
  const devFundPct = Math.round((config?.devFundRate ?? 0.2) * 100);

  return (
    <section id="transparansi" className="section-padding bg-[#F8F9FA] border-b border-[#E5E7EB] scroll-mt-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5 mb-8 sm:mb-10">
          <div className="max-w-2xl">
            <span className="text-xs font-medium text-[#1E40AF] block mb-2">
              Transparansi &amp; akuntabilitas kas
            </span>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1E293B] mb-2.5 tracking-tight">
              Ringkasan Buku Kas Warga
            </h2>
            <p className="text-[#4B5563] text-sm sm:text-base leading-relaxed">
              Setiap biaya sewa tercatat terbuka. Sebesar <span className="font-mono tabular-nums font-semibold text-[#1E40AF]">{devFundPct}%</span> dialokasikan otomatis ke Dana Saving untuk pemeliharaan gedung bersama.
            </p>
          </div>

          <Link
            to="/transparansi"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D3A8A] active:scale-[0.98] text-white text-xs sm:text-sm font-medium transition-[background-color,transform] duration-150 shrink-0 group"
          >
            <span>Buka Laporan Kas Lengkap</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-5 sm:gap-6 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="p-5 sm:p-7 rounded-2xl bg-[#1E40AF] border border-[#1E40AF] text-white flex flex-col justify-between gap-4"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center mb-4">
                <PiggyBank className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h3 className="text-sm font-medium text-blue-100 mb-1.5">Dana Saving</h3>
              <div className="text-2xl sm:text-4xl font-mono tabular-nums font-bold tracking-tight">
                <AnimatedRupiah value={totalDevFund} />
              </div>
            </div>
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
              Alokasi khusus renovasi &amp; pengembangan fasilitas gedung.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.25, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="p-5 sm:p-7 rounded-2xl bg-[#FCFCFD] border border-[#E5E7EB] text-[#1E293B] flex flex-col justify-between gap-4"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] flex items-center justify-center mb-4">
                <Receipt className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h3 className="text-sm font-medium text-[#4B5563] mb-1.5">Dana Operasional</h3>
              <div className="text-2xl sm:text-4xl font-mono tabular-nums font-semibold tracking-tight">
                <AnimatedRupiah value={totalOps} />
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
              Dana listrik, air, kebersihan, dan kebutuhan operasional bulanan.
            </p>
          </motion.div>
        </div>

        {/* Quick portal shortcuts to focused subpages */}
        <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
          <Link
            to="/galeri"
            className="p-4 rounded-xl bg-[#FCFCFD] border border-[#E5E7EB] hover:border-[#1E40AF]/40 hover:-translate-y-0.5 transition-[border-color,transform] duration-150 flex items-center justify-between gap-3 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#1E40AF] flex items-center justify-center shrink-0">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1E293B] truncate">Galeri &amp; Ulasan Warga</p>
                <p className="text-xs text-[#6B7280] truncate">Foto dokumentasi &amp; kirim testimoni</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#6B7280] group-hover:text-[#1E40AF] group-hover:translate-x-0.5 transition-all shrink-0" />
          </Link>

          <Link
            to="/mitra"
            className="p-4 rounded-xl bg-[#FCFCFD] border border-[#E5E7EB] hover:border-[#1E40AF]/40 hover:-translate-y-0.5 transition-[border-color,transform] duration-150 flex items-center justify-between gap-3 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1E293B] truncate">Mitra UMKM Warga</p>
                <p className="text-xs text-[#6B7280] truncate">Katering, dekorasi, tenda &amp; sound lokal</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#6B7280] group-hover:text-[#1E40AF] group-hover:translate-x-0.5 transition-all shrink-0" />
          </Link>
        </div>
      </div>
    </section>
  );
}
