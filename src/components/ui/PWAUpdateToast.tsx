import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, X } from 'lucide-react';

export default function PWAUpdateToast() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onUpdateAvailable = (e: Event) => {
      const detail = (e as CustomEvent<{ worker?: ServiceWorker }>).detail;
      if (detail?.worker) {
        setWaitingWorker(detail.worker);
        setDismissed(false);
      }
    };

    window.addEventListener('pwa-update-available', onUpdateAvailable);
    return () => window.removeEventListener('pwa-update-available', onUpdateAvailable);
  }, []);

  const handleReload = () => {
    waitingWorker?.postMessage({ type: 'SKIP_WAITING' });
  };

  return (
    <AnimatePresence>
      {waitingWorker && !dismissed && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed top-[max(1rem,env(safe-area-inset-top))] sm:top-auto sm:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-[120] print-hidden bg-[#1E293B] text-white border border-white/10 rounded-2xl p-3.5 shadow-xl flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-tight">Versi aplikasi terbaru tersedia</p>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Muat ulang agar fitur &amp; perbaikan terbaru langsung aktif.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReload}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors active:scale-[0.97]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Tutup notifikasi pembaruan"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
