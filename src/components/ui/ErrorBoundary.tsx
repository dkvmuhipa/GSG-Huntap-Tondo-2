import React, { Component } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { BRAND_NAME } from '../../lib/brand';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: Readonly<ErrorBoundaryProps>;
  state: ErrorBoundaryState = { hasError: false, isChunkError: false };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const message = String(error?.message || '');
    const isChunkError =
      /Failed to fetch dynamically imported module|Loading chunk|Importing a module script failed/i.test(
        message
      );
    return { hasError: true, isChunkError };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#1E293B] mb-2">
            {this.state.isChunkError
              ? 'Versi baru aplikasi tersedia'
              : 'Terjadi kendala saat menampilkan halaman'}
          </h1>
          <p className="text-sm text-[#4B5563] mb-6 leading-relaxed">
            {this.state.isChunkError
              ? `${BRAND_NAME} baru saja diperbarui. Muat ulang halaman untuk membuka versi terbaru dengan lancar.`
              : 'Maaf atas ketidaknyamanannya. Silakan muat ulang halaman untuk mencoba kembali.'}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Muat Ulang Halaman</span>
          </button>
        </div>
      </main>
    );
  }
}
