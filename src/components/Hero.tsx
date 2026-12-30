import React from 'react';
import { motion } from 'motion/react';
import { Calendar, ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { BRAND_NAME, OFFICIAL_LEGAL_NAME } from '../lib/brand';

interface HeroProps {
  onOpenBooking: () => void;
}

export default function Hero({ onOpenBooking }: HeroProps) {
  const config = useAppStore(state => state.config);

  const badgeLocation = config?.heroBadgeLocation || BRAND_NAME;
  const badgeCategory = config?.heroBadgeCategory || 'Gedung Serbaguna Warga, Palu';
  const title = config?.heroTitle || 'Ruang warga terpadu,';
  const subtitle = config?.heroSubtitle || 'tercatat rapi dan terbuka.';
  const tagline =
    config?.heroTagline ||
    'Pusat kegiatan warga Huntap Tondo 2 yang dikelola secara mandiri, transparan, dan terbuka untuk umum.';
  const imageUrl = config?.heroImageUrl || '/hero-gsg-tondo2.webp';
  const imageCaption = config?.heroImageCaption || 'Aula utama serbaguna Huntap Tondo 2';
  const statCapacity = String(config?.heroStatCapacity || '').trim();
  const statAudio = String(config?.heroStatAudio || '').trim();
  const statTransparency = String(config?.heroStatTransparency || '').trim();
  const heroStats = [
    statCapacity ? { value: statCapacity, label: 'Kapasitas tamu', highlight: false } : null,
    statAudio ? { value: statAudio, label: 'Tata suara', highlight: false } : null,
    statTransparency ? { value: statTransparency, label: 'Kas terbuka', highlight: true } : null,
  ].filter(Boolean) as Array<{ value: string; label: string; highlight: boolean }>;

  return (
    <section className="relative pt-28 sm:pt-36 lg:pt-40 pb-12 sm:pb-20 bg-[#F8F9FA] border-b border-[#E5E7EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
          {/* LEFT COLUMN: CIVIC THESIS & TWO ACTIONS */}
          <div className="lg:col-span-6 text-left min-w-0">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#1E40AF] mb-4"
            >
              {badgeLocation} · {badgeCategory}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.44, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-[clamp(2rem,7.2vw,3.75rem)] font-extrabold leading-[1.08] sm:leading-[1.04] tracking-tight text-[#1E293B] mb-4 sm:mb-5"
            >
              {title}{' '}
              <span className="block text-[#1E40AF]">{subtitle.replace(/\.$/, '')}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.11, ease: [0.22, 1, 0.36, 1] }}
              className="text-sm sm:text-base lg:text-lg text-[#4B5563] mb-6 sm:mb-8 max-w-[34rem] leading-relaxed font-normal"
            >
              {tagline}
            </motion.p>

            {/* Primary & Secondary Action Row + Quiet Inline Link */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4"
            >
              <button
                type="button"
                onClick={onOpenBooking}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#1E40AF] hover:bg-[#1D3A8A] hover:-translate-y-0.5 active:scale-[0.98] text-white px-6 py-3 rounded-[10px] font-medium text-sm transition-[background-color,transform] duration-150 cursor-pointer group"
              >
                <Calendar className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>Ajukan sewa gedung</span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.5} />
              </button>

              <a
                href="#jadwal"
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center bg-[#F1F3F5] hover:bg-[#E5E7EB] hover:-translate-y-0.5 active:scale-[0.98] text-[#111827] border border-[#E5E7EB] px-5 py-3 rounded-[10px] font-medium text-sm transition-[background-color,transform] duration-150 cursor-pointer"
              >
                Cek jadwal &amp; lacak
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35, delay: 0.22 }}
              className="mb-8 sm:mb-10"
            >
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('activate-tracking-tab'))}
                className="min-h-[36px] inline-flex items-center text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer text-left"
              >
                Sudah punya kode booking? Lacak pas reservasi →
              </button>
            </motion.div>

            {/* Civic Specification Strip */}
            {heroStats.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className={`grid gap-2.5 sm:gap-4 pt-5 sm:pt-6 border-t border-[#E5E7EB] max-w-md text-left ${heroStats.length === 1 ? 'grid-cols-1' : heroStats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}
              >
                {heroStats.map((stat, idx) => (
                  <div key={stat.label} className={`min-w-0 ${idx > 0 ? 'border-l border-[#E5E7EB] pl-2.5 sm:pl-4' : ''}`}>
                    <span className={`font-mono tabular-nums text-lg sm:text-2xl font-bold block leading-tight ${stat.highlight ? 'text-[#1E40AF]' : 'text-[#1E293B]'}`}>
                      {stat.value}
                    </span>
                    <span className="text-[11px] sm:text-xs text-[#6B7280] mt-1 block">{stat.label}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </div>

          {/* RIGHT COLUMN: SINGLE CLEAN ARCHITECTURAL VISUAL */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 min-w-0"
          >
            <figure className="rounded-2xl overflow-hidden bg-[#FCFCFD] border border-[#E5E7EB] shadow-[0_1px_2px_rgba(0,0,0,0.05)] group">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#F1F3F5]">
                <img
                  src={imageUrl}
                  alt={`${BRAND_NAME} — ${OFFICIAL_LEGAL_NAME}, Palu`}
                  fetchPriority="high"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  referrerPolicy="no-referrer"
                />
              </div>
              <figcaption className="px-4 sm:px-5 py-3 bg-[#FCFCFD] border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 text-xs">
                <span className="text-[#4B5563] line-clamp-2 sm:truncate">{imageCaption}</span>
                <span className="font-mono text-[#6B7280] shrink-0">Aula utama</span>
              </figcaption>
            </figure>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
