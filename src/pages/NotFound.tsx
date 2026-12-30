import React from 'react';
import { Link } from 'react-router-dom';
import { Home, FileText } from 'lucide-react';
import { BRAND_NAME, OFFICIAL_LEGAL_NAME } from '../lib/brand';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center">
        <p className="text-xs font-mono font-semibold text-[#1E40AF] tracking-widest uppercase mb-2">
          404 · Halaman Tidak Ditemukan
        </p>
        <h1 className="font-display text-2xl font-bold text-[#1E293B] mb-2">
          Alamat yang Anda buka tidak tersedia
        </h1>
        <p className="text-sm text-[#4B5563] mb-6 leading-relaxed">
          Periksa kembali tautan yang Anda akses atau kembali ke beranda {BRAND_NAME} ({OFFICIAL_LEGAL_NAME}).
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Link
            to="/"
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>
          <Link
            to="/rules"
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#F1F3F5] hover:bg-[#E5E7EB] text-[#111827] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Aturan &amp; Prosedur</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
