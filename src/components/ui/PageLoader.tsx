import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { BRAND_NAME, OFFICIAL_LEGAL_NAME } from '../../lib/brand';

interface PageLoaderProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
}

export default function PageLoader({ 
  message = 'Memuat Portal...', 
  subMessage = `Menyiapkan data ${OFFICIAL_LEGAL_NAME}...`,
  fullScreen = true 
}: PageLoaderProps) {
  const containerClasses = fullScreen
    ? 'fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#F8F9FA] text-[#1E293B] p-6 overflow-hidden select-none'
    : 'w-full min-h-[320px] flex flex-col items-center justify-center p-8 bg-transparent text-[#1E293B] select-none';

  return (
    <div className={containerClasses} role="status" aria-live="polite">
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm">
        <div className="w-16 h-16 rounded-2xl bg-[#1E40AF] flex items-center justify-center mb-5 border border-black/5">
          <svg
            className="w-9 h-9 text-white"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
            aria-hidden="true"
          >
            <g transform="translate(256, 256) scale(0.92) translate(-256, -256)">
              <path d="M96 416V144C96 130.745 106.745 120 120 120H280C293.255 120 304 130.745 304 144V416" stroke="currentColor" strokeWidth="28" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M304 200H392C405.255 200 416 210.745 416 224V416" stroke="currentColor" strokeWidth="28" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M48 416H464" stroke="currentColor" strokeWidth="28" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M160 200H240" stroke="currentColor" strokeWidth="28" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M160 280H240" stroke="currentColor" strokeWidth="28" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M160 360H240" stroke="currentColor" strokeWidth="28" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </g>
          </svg>
        </div>

        <h3 className="text-base font-bold tracking-tight text-[#1E293B]">
          {BRAND_NAME}
        </h3>
        <p className="text-xs font-semibold mt-1 text-[#1E40AF]">
          {message}
        </p>
        <p className="text-xs mt-1 max-w-[280px] leading-relaxed text-[#6B7280]">
          {subMessage}
        </p>

        <div className="w-32 h-1 rounded-full overflow-hidden mt-5 bg-[#E5E7EB]">
          <div className="w-1/2 h-full rounded-full bg-[#1E40AF] animate-pulse" />
        </div>

        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium mt-5 px-3 py-1 rounded-full bg-white text-[#4B5563] border border-[#E5E7EB]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1E40AF]" />
          <span>Portal Resmi Warga Kota Palu</span>
        </div>
      </div>
    </div>
  );
}
