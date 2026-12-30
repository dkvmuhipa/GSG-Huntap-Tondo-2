import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { BRAND_NAME, OFFICIAL_LEGAL_NAME } from '../../lib/brand';

interface PageLoaderProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
}

const DEFAULT_STAGES = [
  'Menyiapkan jadwal & ketersediaan aula...',
  'Menyinkronkan informasi layanan warga...',
  'Menghubungkan ke buku kas terbuka...',
];

const SLOW_NETWORK_MS = 6000;

export default function PageLoader({
  message = 'Memuat Portal...',
  subMessage = `Menyiapkan data ${OFFICIAL_LEGAL_NAME}...`,
  fullScreen = true,
}: PageLoaderProps) {
  const [stageIndex, setStageIndex] = useState(0);
  const [isSlow, setIsSlow] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);

  const stages = [subMessage, ...DEFAULT_STAGES.filter((s) => s !== subMessage)];

  useEffect(() => {
    const rotateTimer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % stages.length);
    }, 1800);

    const slowTimer = window.setTimeout(() => {
      setIsSlow(true);
    }, SLOW_NETWORK_MS);

    return () => {
      window.clearInterval(rotateTimer);
      window.clearTimeout(slowTimer);
    };
  }, [stages.length]);

  const containerClasses = fullScreen
    ? 'fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#F8F9FA] text-[#1E293B] p-6 overflow-hidden select-none'
    : 'w-full min-h-[320px] flex flex-col items-center justify-center p-8 bg-transparent text-[#1E293B] select-none';

  return (
    <div className={containerClasses} role="status" aria-live="polite">
      {/* Subtle ambient background dots */}
      {fullScreen && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            backgroundImage: 'radial-gradient(rgba(30, 64, 175, 0.14) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
      )}

      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        {/* Interactive Emblem with animated architectural stroke drawing */}
        <div className="relative mb-6 flex items-center justify-center">
          <motion.span
            key={pulseCount}
            aria-hidden="true"
            initial={{ scale: 0.9, opacity: 0.35 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], repeat: Infinity, repeatDelay: 0.4 }}
            className="absolute w-16 h-16 rounded-2xl bg-[#1E40AF]/25 pointer-events-none"
          />
          <motion.button
            type="button"
            onClick={() => {
              setPulseCount((c) => c + 1);
              setStageIndex((prev) => (prev + 1) % stages.length);
            }}
            whileHover={{ scale: 1.06, y: -2 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            aria-label="Ketuk untuk memutar animasi logo"
            className="relative w-16 h-16 rounded-2xl bg-[#1E40AF] flex items-center justify-center shadow-[0_8px_24px_rgba(30,64,175,0.22)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] focus-visible:ring-offset-2"
          >
            <svg
              className="w-9 h-9 text-white"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 512 512"
              aria-hidden="true"
            >
              <g transform="translate(256, 256) scale(0.92) translate(-256, -256)">
                <motion.path
                  d="M96 416V144C96 130.745 106.745 120 120 120H280C293.255 120 304 130.745 304 144V416"
                  stroke="currentColor"
                  strokeWidth="28"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.path
                  d="M304 200H392C405.255 200 416 210.745 416 224V416"
                  stroke="currentColor"
                  strokeWidth="28"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.path
                  d="M48 416H464"
                  stroke="currentColor"
                  strokeWidth="28"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                />
                {[200, 280, 360].map((y, idx) => (
                  <motion.path
                    key={y}
                    d={`M160 ${y}H240`}
                    stroke="currentColor"
                    strokeWidth="28"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ opacity: 0.25, pathLength: 0 }}
                    animate={{ opacity: [0.35, 1, 0.35], pathLength: 1 }}
                    transition={{
                      pathLength: { duration: 0.35, delay: 0.45 + idx * 0.1 },
                      opacity: { duration: 1.6, delay: 0.6 + idx * 0.22, repeat: Infinity, ease: 'easeInOut' },
                    }}
                  />
                ))}
              </g>
            </svg>
          </motion.button>
        </div>

        <motion.h3
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="text-lg font-bold tracking-tight text-[#1E293B]"
        >
          {BRAND_NAME}
        </motion.h3>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="text-xs font-semibold mt-1 text-[#1E40AF]"
        >
          {message}
        </motion.p>

        {/* Rotating status message */}
        <div className="h-9 flex items-center justify-center mt-1 overflow-hidden w-full">
          <AnimatePresence mode="wait">
            <motion.p
              key={stages[stageIndex]}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="text-xs max-w-[290px] leading-relaxed text-[#6B7280]"
            >
              {stages[stageIndex]}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Fluid sweeping progress bar */}
        <div className="w-40 h-1.5 rounded-full overflow-hidden mt-4 bg-[#E5E7EB] relative">
          <motion.div
            initial={{ x: '-110%' }}
            animate={{ x: '220%' }}
            transition={{ duration: 1.25, ease: [0.4, 0, 0.2, 1], repeat: Infinity }}
            className="w-1/2 h-full rounded-full bg-[#1E40AF]"
          />
        </div>

        {/* Trust badge with live status dot */}
        <div className="inline-flex items-center gap-2 text-[11px] font-medium mt-6 px-3.5 py-1.5 rounded-full bg-white text-[#4B5563] border border-[#E5E7EB] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16A34A] opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16A34A]" />
          </span>
          <ShieldCheck className="w-3.5 h-3.5 text-[#1E40AF]" />
          <span>Portal Resmi Warga Kota Palu</span>
        </div>

        {/* Slow network recovery button */}
        <AnimatePresence>
          {isSlow && fullScreen && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 flex flex-col items-center gap-2"
            >
              <p className="text-[11px] text-[#6B7280]">
                Koneksi sedang lambat? Anda bisa mencoba memuat ulang.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] text-xs font-semibold transition-colors cursor-pointer active:scale-[0.97]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Muat Ulang</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
