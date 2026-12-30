import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, MessageCircle, Clock, ShieldCheck } from 'lucide-react';
import { BRAND_NAME, OFFICIAL_LEGAL_NAME } from '../../lib/brand';
import { formatWaNumber } from '../../lib/whatsapp';
import type { GlobalConfig } from '../../types/domain';

interface MaintenancePageProps {
  config?: GlobalConfig | null;
}

export default function MaintenancePage({ config }: MaintenancePageProps) {
  const title = config?.webMaintenanceTitle?.trim() || 'Website Sedang Dalam Pengembangan';
  const message =
    config?.webMaintenanceMessage?.trim() ||
    `Portal ${BRAND_NAME} saat ini sedang dalam proses pembaruan dan peningkatan sistem. Mohon maaf atas ketidaknyamanannya. Untuk informasi jadwal atau reservasi mendesak, silakan hubungi pengurus melalui WhatsApp.`;
  const eta = config?.webMaintenanceEta?.trim() || '';
  const waNumber = formatWaNumber(config?.contactPhone);

  return (
    <main className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-[#E5E7EB] p-7 sm:p-10 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] flex items-center justify-center mx-auto mb-5">
          <Wrench className="w-7 h-7" strokeWidth={1.75} />
        </div>

        <p className="text-xs font-semibold uppercase tracking-widest text-[#1E40AF] mb-2">
          {BRAND_NAME}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight mb-3">
          {title}
        </h1>
        <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
          {message}
        </p>

        {eta && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-medium text-[#1E40AF] mb-6">
            <Clock className="w-4 h-4 shrink-0" />
            <span>Perkiraan selesai: {eta}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <a
            href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
              `Halo Pengurus ${OFFICIAL_LEGAL_NAME}, saya ingin menanyakan informasi jadwal/sewa gedung.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Hubungi Pengurus (WA)</span>
          </a>
          <Link
            to="/login"
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#F1F3F5] hover:bg-[#E5E7EB] text-[#111827] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#1E40AF]" />
            <span>Portal Pengurus</span>
          </Link>
        </div>

        <p className="text-[11px] text-[#6B7280] mt-8 pt-5 border-t border-[#E5E7EB]">
          © {new Date().getFullYear()} {OFFICIAL_LEGAL_NAME}, Kota Palu
        </p>
      </div>
    </main>
  );
}
