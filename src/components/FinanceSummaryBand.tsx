import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  PiggyBank,
  Receipt,
  ArrowRight,
  Image as ImageIcon,
  Store,
  CalendarCheck,
  Search,
  Building2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { checkCurrentAvailability } from '../lib/db';
import AnimatedRupiah from './ui/AnimatedRupiah';

export default function FinanceSummaryBand() {
  const transactions = useAppStore((state) => state.transactions);
  const bookings = useAppStore((state) => state.bookings);
  const config = useAppStore((state) => state.config);

  const totalDevFund = transactions.reduce((acc, curr) => acc + (Number(curr.devFund) || 0), 0);
  const totalOps = transactions.reduce((acc, curr) => acc + (Number(curr.ops) || 0), 0);
  const totalCash = totalDevFund + totalOps;
  const canShowShareBar = totalCash > 0 && totalDevFund >= 0 && totalOps >= 0;
  const devSharePct = canShowShareBar ? Math.round((totalDevFund / totalCash) * 100) : 0;
  const opsSharePct = canShowShareBar ? 100 - devSharePct : 0;
  const devFundPct = Math.round((config?.devFundRate ?? 0.2) * 100);
  const availability = checkCurrentAvailability(bookings, config, 'all');

  const quickLinks = [
    {
      to: '/jadwal',
      title: 'Jadwal & Agenda',
      desc: availability.isBusy ? 'Gedung terpakai hari ini' : 'Gedung tersedia hari ini',
      Icon: CalendarCheck,
      iconCls: availability.isBusy ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#F0FDF4] text-[#16A34A]',
    },
    {
      to: '/lacak',
      title: 'Lacak Status Sewa',
      desc: 'Cek kode booking & cetak dokumen',
      Icon: Search,
      iconCls: 'bg-[#EFF6FF] text-[#1E40AF]',
    },
    {
      to: '/fasilitas',
      title: 'Fasilitas & Tarif',
      desc: 'Paket sewa & simulasi biaya',
      Icon: Building2,
      iconCls: 'bg-[#EFF6FF] text-[#1E40AF]',
    },
    {
      to: '/galeri',
      title: 'Galeri & Ulasan',
      desc: 'Foto kegiatan & testimoni warga',
      Icon: ImageIcon,
      iconCls: 'bg-[#EFF6FF] text-[#1E40AF]',
    },
    {
      to: '/mitra',
      title: 'Mitra UMKM Warga',
      desc: 'Katering, dekorasi, tenda & sound',
      Icon: Store,
      iconCls: 'bg-[#FFFBEB] text-[#B45309]',
    },
  ];

  return (
    <section id="ringkasan" className="section-padding bg-[#F8F9FA] border-b border-[#E5E7EB] scroll-mt-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Quick Portal Navigation Grid */}
        <div className="mb-10 sm:mb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <span className="text-xs font-medium text-[#1E40AF] block mb-1.5">
                Layanan utama warga
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight">
                Akses Cepat Portal Gedung
              </h2>
            </div>
            <span
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium w-fit border ${
                availability.isBusy
                  ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                  : 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${availability.isBusy ? 'bg-[#DC2626]' : 'bg-[#16A34A]'}`} />
              <span>{availability.isBusy ? 'Terpakai Hari Ini' : 'Gedung Tersedia Hari Ini'}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {quickLinks.map(({ to, title, desc, Icon, iconCls }) => (
              <Link
                key={to}
                to={to}
                className="p-4 sm:p-5 rounded-2xl bg-[#FCFCFD] border border-[#E5E7EB] hover:border-[#1E40AF]/40 hover:-translate-y-0.5 transition-[border-color,transform] duration-150 flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconCls}`}>
                    <Icon className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1E293B] truncate">{title}</p>
                    <p className="text-xs text-[#6B7280] truncate">{desc}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6B7280] group-hover:text-[#1E40AF] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        {/* Kas Summary */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5 mb-6 sm:mb-8">
          <div className="max-w-2xl">
            <span className="text-xs font-medium text-[#1E40AF] block mb-2">
              Transparansi &amp; akuntabilitas kas
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B] mb-2 tracking-tight">
              Ringkasan Buku Kas Warga
            </h2>
            <p className="text-[#4B5563] text-sm sm:text-base leading-relaxed">
              Setiap biaya sewa tercatat terbuka. Sebesar <span className="font-mono tabular-nums font-semibold text-[#1E40AF]">{devFundPct}%</span> masuk ke <strong>Tabungan Gedung</strong> (disimpan untuk renovasi), sisanya untuk <strong>Uang Operasional</strong> harian.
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

        {/* Unified Total Uang + 2-Color Split Bar */}
        <div className="mb-4 sm:mb-5 p-4 sm:p-5 rounded-2xl bg-[#FCFCFD] border border-[#E5E7EB]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-3">
            <div>
              <p className="text-xs font-medium text-[#4B5563]">Total Uang Gedung Sekarang</p>
              <div className="text-2xl sm:text-3xl font-mono tabular-nums font-bold text-[#111827] tracking-tight">
                <AnimatedRupiah value={totalCash} />
              </div>
            </div>
            <p className="text-xs text-[#6B7280]">
              Satu uang bersama, dibagi menjadi 2 kantong di bawah:
            </p>
          </div>
          {canShowShareBar && (
            <div className="space-y-2">
              <div className="w-full h-3 rounded-full overflow-hidden bg-[#BFDBFE] flex">
                <div
                  className="h-full bg-[#1E40AF] transition-all duration-500"
                  style={{ width: `${devSharePct}%` }}
                  title={`Tabungan Gedung ${devSharePct}%`}
                />
                <div
                  className="h-full bg-[#93C5FD] transition-all duration-500"
                  style={{ width: `${opsSharePct}%` }}
                  title={`Uang Operasional ${opsSharePct}%`}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-medium text-[#374151]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#1E40AF]" />
                  Tabungan Gedung ({devSharePct}%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#93C5FD]" />
                  Uang Operasional ({opsSharePct}%)
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-5 sm:gap-6">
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
              <h3 className="text-sm font-medium text-blue-100 mb-1.5">Tabungan Gedung (Disimpan)</h3>
              <div className="text-2xl sm:text-4xl font-mono tabular-nums font-bold tracking-tight">
                <AnimatedRupiah value={totalDevFund} />
              </div>
            </div>
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
              Disimpan khusus untuk renovasi &amp; perawatan besar, tidak dipakai rutin.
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
              <h3 className="text-sm font-medium text-[#4B5563] mb-1.5">Uang Operasional (Siap Pakai)</h3>
              <div className="text-2xl sm:text-4xl font-mono tabular-nums font-semibold tracking-tight">
                <AnimatedRupiah value={totalOps} />
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
              Dipakai untuk listrik, air, kebersihan, dan kebutuhan rutin bulanan.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
