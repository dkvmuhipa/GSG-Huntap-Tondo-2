import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface PublicSubpageWrapperProps {
  children: React.ReactNode;
}

export default function PublicSubpageWrapper({ children }: PublicSubpageWrapperProps) {
  return (
    <main className="pt-24 sm:pt-28 bg-[#F8F9FA] min-h-dvh">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#4B5563] hover:text-[#1E40AF] transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
      {children}
    </main>
  );
}
