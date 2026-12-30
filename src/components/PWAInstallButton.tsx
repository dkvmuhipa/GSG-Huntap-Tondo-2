import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BRAND_SHORT_NAME } from '../lib/brand';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'compact' | 'footer' | 'banner';
}

const BANNER_DISMISS_KEY = 'gsg_pwa_banner_dismissed_until';
const BANNER_DISMISS_DAYS = 7;

function readBannerDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(BANNER_DISMISS_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

function writeBannerDismissed(): void {
  try {
    const until = Date.now() + BANNER_DISMISS_DAYS * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(BANNER_DISMISS_KEY, String(until));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function IOSInstallGuideModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 print-hidden"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title"
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-gray-100 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panduan instalasi"
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 rounded-full cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
          <Smartphone className="w-6 h-6" />
        </div>
        <h3 id="ios-install-title" className="text-base font-extrabold text-gray-900 mb-2">
          Pasang di Layar Utama iPhone / iPad
        </h3>
        <p className="text-xs text-gray-500 leading-relaxed">
          1. Buka halaman ini di <strong className="text-gray-800">Safari</strong>, lalu ketuk tombol{' '}
          <strong className="text-gray-800">Bagikan (Share)</strong>.<br />
          2. Gulir ke bawah dan pilih{' '}
          <strong className="text-gray-800">Tambahkan ke Layar Utama (Add to Home Screen)</strong>.<br />
          3. Ketuk <strong className="text-primary font-bold">Tambah</strong> di pojok kanan atas.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-2xl bg-primary text-white py-3 text-xs font-bold shadow-md shadow-primary/20 cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'navbar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isBannerDismissed, setIsBannerDismissed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? readBannerDismissed() : false
  );

  // If already running as an installed standalone PWA, hide install trigger
  if (isInstalled) {
    return null;
  }

  const handleDismissBanner = () => {
    setIsBannerDismissed(true);
    writeBannerDismissed();
  };

  // Floating banner variant (for landing/public shell)
  if (variant === 'banner') {
    const showBanner = !isBannerDismissed && (isInstallable || isIOS);
    return (
      <>
        <AnimatePresence>
          {showBanner && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] md:bottom-6 right-4 left-4 md:left-auto md:w-96 z-40 print-hidden bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-lg border border-[#E5E7EB] flex items-center justify-between gap-3 text-[#1E293B]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#1E40AF] text-white flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-[#1E293B] leading-tight truncate">Install {BRAND_SHORT_NAME}</h4>
                  <p className="text-[11px] text-[#4B5563] leading-snug">
                    Akses reservasi &amp; jadwal lebih cepat dari layar utama HP Anda.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => (isIOS ? setShowIOSGuide(true) : void install())}
                  className="px-3.5 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer active:scale-[0.97]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install</span>
                </button>
                <button
                  type="button"
                  onClick={handleDismissBanner}
                  className="p-2 rounded-xl text-[#6B7280] hover:text-[#1E293B] hover:bg-[#F1F3F5] transition-colors cursor-pointer"
                  aria-label="Tutup banner install aplikasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {showIOSGuide && <IOSInstallGuideModal onClose={() => setShowIOSGuide(false)} />}
      </>
    );
  }

  // Chromium / Android / Desktop standard install
  if (isInstallable) {
    if (variant === 'compact') {
      return (
        <button
          type="button"
          onClick={install}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-primary text-xs font-bold hover:bg-blue-100 transition-colors w-full cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install Aplikasi (PWA)</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-bold transition-all cursor-pointer"
        title="Install Aplikasi ke Layar Utama"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  // iOS / iPadOS Safari flow
  if (isIOS) {
    return (
      <>
        {variant === 'compact' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-primary text-xs font-bold hover:bg-blue-100 transition-colors w-full cursor-pointer"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>Pasang di iPhone / iPad</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold transition-all cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Install di iOS</span>
          </button>
        )}

        {showIOSGuide && <IOSInstallGuideModal onClose={() => setShowIOSGuide(false)} />}
      </>
    );
  }

  return null;
};
