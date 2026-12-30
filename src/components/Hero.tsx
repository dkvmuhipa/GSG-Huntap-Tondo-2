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

  const tagline =
    config?.heroTagline ||
    'Pusat kegiatan warga Huntap Tondo 2 yang dikelola secara mandiri, transparan, dan terbuka untuk umum.';
  const imageUrl = config?.heroImageUrl || '/hero-gsg-tondo2.webp';
  const statCapacity = String(config?.heroStatCapacity || '500').trim();
  const displayHours = String(config?.contactHours || '08:00–22:00 WITA').trim();

  return (
    <section className="relative pt-16 min-h-[calc(100dvh-4rem)] lg:min-h-[100dvh] w-full flex flex-col justify-end overflow-hidden bg-[#0F172A]">
      {/* Signature Shutter Image: full-bleed hall photograph */}
      <motion.div
        initial={{ clipPath: 'inset(0 0 100% 0)' }}
        animate={{ clipPath: 'inset(0 0 0% 0)' }}
        transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 z-0"
      >
        <motion.img
          src={imageUrl}
          alt={`${BRAND_NAME} — ${OFFICIAL_LEGAL_NAME}, Kota Palu`}
          fetchPriority="high"
          initial={{ scale: 1.08 }}
          animate={{ scale: [1.08, 1, 1.03] }}
          transition={{
            duration: 18,
            times: [0, 0.08, 1],
            ease: 'easeOut',
          }}
          className="w-full h-full object-cover object-[72%_center] sm:object-center"
          referrerPolicy="no-referrer"
        />
      </motion.div>

      {/* Neutral bottom-only scrim for legible display type (taste-skill-ignore) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(15, 23, 42, 0.88) 0%, rgba(15, 23, 42, 0.42) 42%, rgba(15, 23, 42, 0.08) 72%, rgba(15, 23, 42, 0.12) 100%)',
        }}
      />

      {/* Monumental title anchored at bottom edge */}
      <div className="relative z-20 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-10 sm:pb-14 lg:pb-16 pt-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-12"
        >
          <div className="max-w-4xl min-w-0">
            <h1 className="font-display text-[clamp(2.6rem,8.4vw,6.25rem)] font-medium leading-[0.94] tracking-[-0.03em] text-white">
              {BRAND_NAME}
            </h1>
            <p className="mt-4 sm:mt-5 text-base sm:text-lg text-white/90 max-w-2xl leading-relaxed font-normal">
              {tagline}
            </p>
            <p className="mt-3 text-sm text-white/80 tabular-nums">
              {OFFICIAL_LEGAL_NAME}, Kota Palu · Kapasitas {statCapacity} tamu · {displayHours}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenBooking}
              className="min-h-[48px] inline-flex items-center justify-center gap-2.5 bg-[#1E40AF] hover:bg-[#1D3A8A] active:scale-[0.98] text-white px-7 py-3.5 rounded-sm font-medium text-sm sm:text-base transition-[background-color,transform] duration-150 cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>Ajukan sewa gedung</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            </button>

            <a
              href="#jadwal"
              className="min-h-[44px] inline-flex items-center justify-center lg:justify-end text-sm font-medium text-white hover:text-[#FCD34D] transition-colors cursor-pointer px-1"
            >
              Cek jadwal &amp; lacak reservasi →
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
