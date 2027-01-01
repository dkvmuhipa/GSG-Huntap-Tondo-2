import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { formatWitaDateTime } from '../lib/dateUtils';
import { BRAND_NAME, OFFICIAL_LEGAL_NAME } from '../lib/brand';
import { 
  ShieldCheck, 
  ShieldAlert, 
  CheckCircle2, 
  Receipt, 
  Calendar, 
  User, 
  Building2, 
  ArrowLeft, 
  Clock, 
  Search, 
  ExternalLink,
  Lock,
  PenTool
} from 'lucide-react';

export default function DocumentVerification() {
  const [searchParams] = useSearchParams();
  const idFromUrl = searchParams.get('id') || '';
  const typeFromUrl = searchParams.get('type') || '';

  const [searchId, setSearchId] = useState(idFromUrl);
  const [docData, setDocData] = useState<any>(null);
  const [docType, setDocType] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSearched, setIsSearched] = useState(false);

  const verifyDocument = async (targetId: string, preferredType?: string) => {
    if (!targetId.trim()) {
      setIsLoading(false);
      setDocData(null);
      return;
    }

    setIsLoading(true);
    setIsSearched(true);
    setDocData(null);
    const cleanId = targetId.trim();

    try {
      // 0. Handle Annual Closing Report QR codes (works for both new & already-printed QR codes)
      const annualMatch = cleanId.match(/^TUTUP_BUKU_(\d{4})$/i);
      const isAnnualLookup = Boolean(annualMatch) || (preferredType === 'annual_report' && /^\d{4}$/.test(cleanId));
      if (isAnnualLookup) {
        const year = annualMatch ? annualMatch[1] : cleanId;
        const txSnap = await getDocs(collection(db, 'transactions'));
        const allTxs = txSnap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
        const yearTxs = allTxs.filter(t => t.date && String(t.date).startsWith(year));
        const upToYearEnd = allTxs.filter(t => t.date && String(t.date) <= `${year}-12-31`);

        if (yearTxs.length > 0 || upToYearEnd.length > 0) {
          const initialBalance = allTxs
            .filter(t => t.date && String(t.date) < `${year}-01-01`)
            .reduce((acc, curr) => {
              if (curr.type === 'income') return acc + (Number(curr.amount) || 0);
              if (curr.type === 'expense') return acc - Math.abs(Number(curr.amount) || 0);
              return acc;
            }, 0);
          const totalIncome = yearTxs
            .filter(t => t.type === 'income')
            .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
          const totalExpense = yearTxs
            .filter(t => t.type === 'expense')
            .reduce((acc, curr) => acc + Math.abs(Number(curr.amount) || 0), 0);
          const netCashflow = totalIncome - totalExpense;
          const endingBalance = initialBalance + netCashflow;
          const devFund = upToYearEnd.reduce((acc, curr) => acc + (Number(curr.devFund) || 0), 0);
          const opsFund = upToYearEnd.reduce((acc, curr) => acc + (Number(curr.ops) || 0), 0);

          setDocData({
            id: `TUTUP_BUKU_${year}`,
            year,
            initialBalance,
            totalIncome,
            totalExpense,
            netCashflow,
            endingBalance,
            devFund,
            opsFund,
            txCount: yearTxs.length,
          });
          setDocType('annual_report');
          setIsLoading(false);
          return;
        }
      }

      // 1. Try checking 'bookings' collection
      if (!preferredType || preferredType === 'booking' || preferredType === 'contract') {
        const bookingRef = doc(db, 'bookings', cleanId);
        const bookingSnap = await getDoc(bookingRef);
        if (bookingSnap.exists()) {
          setDocData({ id: bookingSnap.id, ...bookingSnap.data() });
          setDocType('booking');
          setIsLoading(false);
          return;
        }

        // Try lookup by receiptNo (staff-only when bookings list is restricted)
        try {
          const bq = query(collection(db, 'bookings'), where('receiptNo', '==', cleanId));
          const bSnap = await getDocs(bq);
          if (!bSnap.empty) {
            const docItem = bSnap.docs[0];
            setDocData({ id: docItem.id, ...docItem.data() });
            setDocType('booking');
            setIsLoading(false);
            return;
          }
        } catch {
          // Public visitors cannot list bookings; direct docId / QR lookup still works above
        }
      }

      // 2. Try checking 'transactions' collection
      if (!preferredType || preferredType === 'receipt') {
        const txRef = doc(db, 'transactions', cleanId);
        const txSnap = await getDoc(txRef);
        if (txSnap.exists()) {
          setDocData({ id: txSnap.id, ...txSnap.data() });
          setDocType('transaction');
          setIsLoading(false);
          return;
        }

        // Try lookup by receiptNo in transactions
        const tq = query(collection(db, 'transactions'), where('receiptNo', '==', cleanId));
        const tSnap = await getDocs(tq);
        if (!tSnap.empty) {
          const docItem = tSnap.docs[0];
          setDocData({ id: docItem.id, ...docItem.data() });
          setDocType('transaction');
          setIsLoading(false);
          return;
        }
      }

      // If preferredType was specified but not found, try fallback search in both
      if (preferredType) {
        // Fallback check bookings
        const bFallback = await getDoc(doc(db, 'bookings', cleanId));
        if (bFallback.exists()) {
          setDocData({ id: bFallback.id, ...bFallback.data() });
          setDocType('booking');
          setIsLoading(false);
          return;
        }
        // Fallback check transactions
        const tFallback = await getDoc(doc(db, 'transactions', cleanId));
        if (tFallback.exists()) {
          setDocData({ id: tFallback.id, ...tFallback.data() });
          setDocType('transaction');
          setIsLoading(false);
          return;
        }
      }

      // Not found
      setDocData(null);
    } catch (err) {
      console.error('Error verifying document:', err);
      setDocData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (idFromUrl) {
      verifyDocument(idFromUrl, typeFromUrl);
    } else {
      setIsLoading(false);
    }
  }, [idFromUrl, typeFromUrl]);

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    verifyDocument(searchId);
  };

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col justify-between">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-100 py-4 px-6 sm:px-12 sticky top-0 z-30 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group min-w-0">
            <img
              src="/logo.svg"
              alt={BRAND_NAME}
              className="w-10 h-10 rounded-xl shrink-0 group-hover:scale-105 transition-transform"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black text-gray-900 leading-tight truncate">{BRAND_NAME}</h1>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider truncate">Verifikasi Dokumen Resmi</p>
            </div>
          </Link>

          <Link 
            to="/" 
            className="flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-primary transition-colors py-2 px-3 rounded-xl hover:bg-gray-50"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Portal Warga</span>
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-2xl w-full mx-auto px-4 py-8 sm:py-12 flex-1">
        {/* Verification Result Card */}
        {isLoading ? (
          <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-gray-100 text-center space-y-4">
            <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto" />
            <h2 className="text-xl font-black text-gray-900">Memeriksa Keaslian Dokumen...</h2>
            <p className="text-xs text-gray-400">Menghubungkan ke pangkalan data resmi {OFFICIAL_LEGAL_NAME}</p>
          </div>
        ) : docData ? (
          <div className="bg-white rounded-[2.5rem] shadow-2xl border border-emerald-100 overflow-hidden relative">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-8 text-white text-center relative overflow-hidden">
              <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-md border border-white/20 shadow-inner">
                <ShieldCheck className="w-10 h-10 text-emerald-300" />
              </div>
              <span className="inline-block px-4 py-1 rounded-full bg-emerald-500/30 text-emerald-100 text-[10px] font-black uppercase tracking-widest border border-emerald-400/30 mb-2">
                Terverifikasi Sah & Asli
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Dokumen Resmi Terdaftar</h2>
              <p className="text-xs text-emerald-100/80 mt-1 max-w-md mx-auto">
                Tercatat sah dalam pangkalan data digital Pengurus Gedung Serbaguna Huntap Tondo 2.
              </p>
            </div>

            {/* Document Details Body */}
            {docType === 'annual_report' ? (
              <div className="p-6 sm:p-10 space-y-5">
                <div className="grid grid-cols-2 gap-4 pb-5 border-b border-gray-100 text-left">
                  <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Jenis Dokumen</p>
                    <p className="text-sm font-black text-gray-900 mt-0.5">
                      Laporan Tutup Buku {docData.year}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Nomor Dokumen</p>
                    <p className="text-sm font-black text-[#1E40AF] mt-0.5 font-mono">
                      {docData.id}
                    </p>
                  </div>
                </div>

                {/* Visual Math Summary: Masuk − Keluar = Sisa */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                    <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Uang Masuk</p>
                    <p className="text-base font-black text-emerald-700 font-mono tabular-nums mt-0.5">
                      Rp {Math.round(docData.totalIncome).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <span className="text-center text-sm font-black text-slate-400 leading-none">−</span>
                  <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100">
                    <p className="text-[10px] font-black uppercase tracking-wider text-rose-700">Uang Keluar</p>
                    <p className="text-base font-black text-rose-700 font-mono tabular-nums mt-0.5">
                      Rp {Math.round(docData.totalExpense).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <span className="text-center text-sm font-black text-slate-400 leading-none">=</span>
                  <div className={`p-3.5 rounded-2xl text-white ${docData.netCashflow >= 0 ? 'bg-[#1E40AF]' : 'bg-rose-600'}`}>
                    <p className="text-[10px] font-black uppercase tracking-wider text-blue-100">
                      {docData.netCashflow >= 0 ? 'Sisa Tahun Ini' : 'Kekurangan'}
                    </p>
                    <p className="text-base font-black font-mono tabular-nums mt-0.5">
                      Rp {Math.round(docData.netCashflow).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                {/* Connected 2-pocket breakdown (no percentages) */}
                {(() => {
                  const pocketTotal = docData.devFund + docData.opsFund;
                  const canBar = pocketTotal > 0 && docData.devFund >= 0 && docData.opsFund >= 0;
                  const devW = canBar ? (docData.devFund / pocketTotal) * 100 : 0;
                  return (
                    <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2.5">
                      <p className="text-xs font-bold text-[#1E40AF]">
                        Sisa Uang per 31 Des {docData.year}: Rp {Math.round(docData.endingBalance).toLocaleString('id-ID')}
                      </p>
                      {canBar && (
                        <div className="w-full h-3 rounded-full overflow-hidden bg-blue-200 flex">
                          <div className="h-full bg-[#1E40AF]" style={{ width: `${devW}%` }} />
                          <div className="h-full bg-[#93C5FD]" style={{ width: `${100 - devW}%` }} />
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold tabular-nums">
                        <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-blue-100">
                          <span className="flex items-center gap-1.5 text-slate-700">
                            <span className="w-2.5 h-2.5 rounded-xs bg-[#1E40AF]" />
                            Tabungan Gedung
                          </span>
                          <span className="font-black text-[#1E40AF]">Rp {Math.round(docData.devFund).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-blue-100">
                          <span className="flex items-center gap-1.5 text-slate-700">
                            <span className="w-2.5 h-2.5 rounded-xs bg-[#93C5FD]" />
                            Uang Operasional
                          </span>
                          <span className="font-black text-slate-800">Rp {Math.round(docData.opsFund).toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="p-4 bg-emerald-50/70 border border-emerald-100 rounded-2xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-emerald-800 leading-relaxed font-medium">
                    Angka di atas dihitung langsung secara real-time dari {docData.txCount} transaksi pada buku kas terbuka {OFFICIAL_LEGAL_NAME}.
                  </p>
                </div>

                <Link
                  to="/transparansi"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-xs font-bold transition-colors"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Lihat Buku Kas Lengkap</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
            <div className="p-6 sm:p-10 space-y-6">
              <div className="grid grid-cols-2 gap-4 pb-6 border-b border-gray-100 text-left">
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Jenis Dokumen</p>
                  <p className="text-sm font-black text-gray-900 mt-0.5">
                    {docType === 'transaction' 
                      ? 'Kwitansi Keuangan' 
                      : (docData.paymentStatus === 'paid' ? 'Kuitansi & Perjanjian Sewa' : 'Surat Reservasi Gedung')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Nomor Dokumen / Reg</p>
                  <p className="text-sm font-black text-indigo-700 mt-0.5 font-mono">
                    {docData.receiptNo || `#${docData.id.substring(0, 10).toUpperCase()}`}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-gray-400">
                    <User className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-xs font-bold text-gray-500">Nama Penerima / Pemesan:</span>
                  </div>
                  <span className="text-xs sm:text-sm font-black text-gray-900 text-right">
                    {docData.customerName || docData.source || `Warga ${BRAND_NAME}`}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-gray-400">
                    <Receipt className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-xs font-bold text-gray-500">Keperluan / Acara:</span>
                  </div>
                  <span className="text-xs sm:text-sm font-black text-gray-900 text-right">
                    {docData.purpose || docData.notes || docData.category?.toUpperCase() || '-'}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-gray-400">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-xs font-bold text-gray-500">Tanggal Pelaksanaan:</span>
                  </div>
                  <span className="text-xs sm:text-sm font-black text-gray-900 text-right">
                    {docData.startDate || docData.eventDate || docData.date || '-'}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-gray-400">
                    <Lock className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-xs font-bold text-gray-500">Nominal Transaksi:</span>
                  </div>
                  <span className="text-base sm:text-lg font-black text-emerald-600 text-right">
                    Rp {Math.abs(Number(docData.amount || 0)).toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-gray-400">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-xs font-bold text-gray-500">Status Validasi:</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-black uppercase tracking-wider">
                    {docData.paymentStatus === 'paid' || docData.status === 'completed'
                      ? 'Lunas / Sah'
                      : docData.paymentStatus === 'dp_paid'
                        ? 'DP 50% Masuk (Belum Lunas)'
                        : 'Terdaftar (Pending)'}
                  </span>
                </div>

                {docType === 'booking' && (
                  <div className="flex items-start justify-between gap-4 pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-2.5 text-gray-400">
                      <PenTool className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-xs font-bold text-gray-500">Status TTD Pihak Kedua:</span>
                    </div>
                    {docData.tenantSignedAt ? (
                      <div className="text-right">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-black uppercase tracking-wider">
                          Ditandatangani Elektronik
                        </span>
                        <p className="text-[11px] text-gray-500 font-medium mt-1">
                          Oleh {docData.tenantSignedName || docData.customerName} •{' '}
                          {formatWitaDateTime(docData.tenantSignedAt, 'short')}
                        </p>
                      </div>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold">
                        Menunggu TTD Pihak Kedua
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Security Seal Note */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-100 rounded-2xl flex items-start gap-3 mt-6">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-emerald-800 leading-relaxed font-medium">
                  Dokumen ini telah divalidasi keasliannya melalui tanda tangan elektronik terdaftar. Pihak penyewa dan pengurus berhak menggunakan dokumen ini sebagai tanda bukti sah.
                </p>
              </div>
            </div>
            )}
          </div>
        ) : isSearched ? (
          <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-rose-100 text-center space-y-4">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-2">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-gray-900">Dokumen Tidak Ditemukan</h2>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
              Nomor dokumen atau ID registrasi <span className="font-mono font-bold text-rose-600">{searchId}</span> tidak ditemukan pada pangkalan data resmi {OFFICIAL_LEGAL_NAME}.
            </p>
            <div className="pt-2">
              <button 
                onClick={() => setSearchId('')} 
                className="text-xs font-bold text-primary hover:underline"
              >
                Coba nomor lain
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-[2.5rem] p-8 sm:p-12 shadow-xl border border-gray-100 text-center space-y-6">
            <div className="w-16 h-16 bg-blue-50 text-primary rounded-full flex items-center justify-center mx-auto">
              <Receipt className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900">Verifikasi Dokumen Resmi</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-md mx-auto">
                Masukkan Nomor Kuitansi atau ID Registrasi Booking yang tertera pada lembar dokumen Anda.
              </p>
            </div>

            <form onSubmit={handleManualSearch} className="flex gap-2 max-w-md mx-auto">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" 
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  placeholder="Contoh: KWT-2026-10-001..." 
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3.5 text-xs font-bold focus:border-primary outline-none transition-all uppercase"
                />
              </div>
              <button 
                type="submit" 
                className="px-6 py-3.5 bg-primary text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
              >
                Cek
              </button>
            </form>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-gray-400 border-t border-gray-100 bg-white">
        <p>© {new Date().getFullYear()} Gedung Serbaguna Huntap Tondo 2. Validasi Dokumen Digital & Transparansi Aset Warga.</p>
      </footer>
    </div>
  );
}
