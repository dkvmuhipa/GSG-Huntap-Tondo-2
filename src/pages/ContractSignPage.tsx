import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getGlobalConfig, PROFESSIONAL_SIGN_CODE_REGEX, submitTenantContractSignature } from '../lib/db';
import { parseLocalDate, formatWitaDateTime } from '../lib/dateUtils';
import { generateContract, resolveReceiptTemplate, resolveContractClauses } from '../services/contractService';
import SignaturePad from '../components/ui/SignaturePad';
import {
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  PenTool,
  ShieldAlert,
  ShieldCheck,
  Calendar,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';

export default function ContractSignPage() {
  const { bookingId, signCode } = useParams<{ bookingId?: string; signCode?: string }>();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();
  const normalizedSignCode = (signCode || '').trim().toUpperCase();

  const [booking, setBooking] = useState<any>(null);
  const [config, setConfig] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [signerName, setSignerName] = useState('');
  const [phoneDigitsInput, setPhoneDigitsInput] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [loadedViaSignLink, setLoadedViaSignLink] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      if (!normalizedSignCode && !bookingId) {
        if (mounted) {
          setErrorMsg('Kode atau ID kontrak tidak ditemukan pada tautan.');
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      try {
        if (normalizedSignCode) {
          if (!PROFESSIONAL_SIGN_CODE_REGEX.test(normalizedSignCode)) {
            const globalCfg = await getGlobalConfig();
            if (!mounted) return;
            setConfig(globalCfg);
            setBooking(null);
            setErrorMsg('Format kode tautan tanda tangan tidak valid.');
            return;
          }

          const [linkSnap, globalCfg] = await Promise.all([
            getDoc(doc(db, 'contract_sign_links', normalizedSignCode)),
            getGlobalConfig(),
          ]);

          if (!mounted) return;
          setConfig(globalCfg);

          if (linkSnap.exists()) {
            const linkData: any = linkSnap.data();
            if (linkData?.active === true && linkData?.bookingId) {
              const bookingSnap = await getDoc(doc(db, 'bookings', linkData.bookingId));
              if (!mounted) return;
              if (bookingSnap.exists()) {
                const data: any = { id: bookingSnap.id, ...bookingSnap.data() };
                setBooking(data);
                setSignerName(data.tenantSignedName || data.customerName || '');
                setLoadedViaSignLink(true);
                setErrorMsg(null);
              } else {
                setBooking(null);
                setLoadedViaSignLink(false);
                setErrorMsg('Data reservasi tidak ditemukan.');
              }
            } else {
              setBooking(null);
              setLoadedViaSignLink(false);
              setErrorMsg(
                'Tautan tanda tangan ini tidak valid, sudah diganti, atau telah kedaluwarsa.'
              );
            }
            return;
          }

          // Fallback kompatibilitas link lama berbasis signToken pada dokumen bookings (hanya untuk staf; publik memakai contract_sign_links)
          try {
            const querySnap = await getDocs(
              query(
                collection(db, 'bookings'),
                where('signToken', '==', normalizedSignCode),
                limit(1)
              )
            );

            if (!mounted) return;

            if (querySnap.empty) {
              setBooking(null);
              setLoadedViaSignLink(false);
              setErrorMsg(
                'Tautan tanda tangan ini tidak valid, sudah diganti, atau telah kedaluwarsa.'
              );
            } else {
              const matchedDoc = querySnap.docs[0];
              const data: any = { id: matchedDoc.id, ...matchedDoc.data() };
              setBooking(data);
              setSignerName(data.tenantSignedName || data.customerName || '');
              setLoadedViaSignLink(false);
              setErrorMsg(null);
            }
          } catch {
            if (!mounted) return;
            setBooking(null);
            setLoadedViaSignLink(false);
            setErrorMsg(
              'Tautan tanda tangan ini tidak valid, sudah diganti, atau telah kedaluwarsa.'
            );
          }
          return;
        }

        const [bookingSnap, globalCfg] = await Promise.all([
          getDoc(doc(db, 'bookings', bookingId!)),
          getGlobalConfig(),
        ]);

        if (!mounted) return;
        setConfig(globalCfg);

        if (!bookingSnap.exists()) {
          setBooking(null);
          setErrorMsg('Data reservasi tidak ditemukan.');
        } else {
          const data: any = { id: bookingSnap.id, ...bookingSnap.data() };
          const storedToken = String(data.signToken || '').trim();
          const tokenMatches =
            Boolean(storedToken) &&
            Boolean(token) &&
            (token === storedToken ||
              (PROFESSIONAL_SIGN_CODE_REGEX.test(storedToken.toUpperCase()) &&
                token.toUpperCase() === storedToken.toUpperCase()));
          if (!tokenMatches) {
            setBooking(null);
            setErrorMsg(
              'Tautan tanda tangan ini tidak valid, sudah diganti, atau telah kedaluwarsa.'
            );
          } else {
            setBooking(data);
            setSignerName(data.tenantSignedName || data.customerName || '');
            setLoadedViaSignLink(false);
            setErrorMsg(null);
          }
        }
      } catch (err) {
        console.error('Gagal memuat kontrak untuk tanda tangan:', err);
        if (mounted) {
          setErrorMsg('Terjadi gangguan saat memuat data surat perjanjian.');
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      mounted = false;
    };
  }, [bookingId, token, normalizedSignCode]);

  const cleanedPhoneDigits = String(booking?.phone || '').replace(/\D/g, '');
  const requiresPhoneChallenge = cleanedPhoneDigits.length >= 4;
  const expectedLast4 = requiresPhoneChallenge ? cleanedPhoneDigits.slice(-4) : '';

  const receiptTpl = resolveReceiptTemplate(config);
  const contractClauses = resolveContractClauses(config, booking);
  const packageDisplay =
    booking?.receiptItemDescription?.trim() ||
    booking?.packageTitle ||
    booking?.packageName ||
    receiptTpl.defaultPackageName;

  const formattedEventDate = booking?.startDate
    ? parseLocalDate(booking.startDate).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';

  const handleSubmitSignature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    setFormError(null);

    const trimmedName = signerName.trim();
    if (trimmedName.length < 2) {
      setFormError('Mohon masukkan nama lengkap penandatangan minimal 2 karakter.');
      return;
    }

    if (requiresPhoneChallenge && phoneDigitsInput.replace(/\D/g, '') !== expectedLast4) {
      setFormError('4 digit terakhir nomor WhatsApp tidak sesuai dengan data pemohon.');
      return;
    }

    if (!signatureDataUrl) {
      setFormError('Silakan coretkan tanda tangan Anda terlebih dahulu pada kotak yang tersedia.');
      return;
    }

    if (!consentAccepted) {
      setFormError('Centang kotak persetujuan pasal perjanjian sebelum mengirim.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { tenantSignedAt } = await submitTenantContractSignature(booking.id, {
        tenantSignatureDataUrl: signatureDataUrl,
        tenantSignedName: trimmedName,
        tenantConsentAccepted: true,
        signedContractClauses: contractClauses,
        ...(loadedViaSignLink && normalizedSignCode ? { signedWithCode: normalizedSignCode } : {}),
      });

      setBooking((prev: any) => ({
        ...prev,
        tenantSignatureDataUrl: signatureDataUrl,
        tenantSignedName: trimmedName,
        tenantSignedAt,
        tenantConsentAccepted: true,
        signedContractClauses: contractClauses,
        ...(loadedViaSignLink && normalizedSignCode ? { signedWithCode: normalizedSignCode } : {}),
      }));
    } catch (err: any) {
      console.error('Submit tanda tangan error:', err);
      const code = err?.code || '';
      if (code === 'permission-denied') {
        setFormError(
          'Akses penandatanganan ditolak (kemungkinan surat ini sudah pernah ditandatangani atau aturan server perlu diperbarui oleh pengurus).'
        );
      } else {
        setFormError('Gagal menyimpan tanda tangan. Mohon periksa koneksi internet dan coba lagi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadContract = async () => {
    if (!booking) return;
    setIsDownloadingPdf(true);
    try {
      await generateContract(booking);
    } catch (err) {
      console.error('Gagal mengunduh PDF surat perjanjian:', err);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1E293B] flex flex-col">
      {/* Header */}
      <header className="bg-[#FCFCFD] border-b border-[#E5E7EB]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 bg-[#1E40AF] rounded-lg flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-white" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold text-[#1E293B] truncate leading-tight">
                GSG Huntap Tondo 2
              </p>
              <p className="text-[11px] text-[#64748B] truncate">
                Penandatanganan Elektronik Perjanjian Sewa
              </p>
            </div>
          </Link>

          <Link
            to="/"
            className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F1F3F5] text-xs font-medium text-[#475569] inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Beranda</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {isLoading ? (
          <div className="bg-[#FCFCFD] rounded-2xl border border-[#E5E7EB] p-10 text-center space-y-3">
            <div className="w-9 h-9 border-2 border-[#1E40AF]/25 border-t-[#1E40AF] rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-[#475569]">
              Memuat surat perjanjian sewa...
            </p>
          </div>
        ) : errorMsg || !booking ? (
          <div className="bg-[#FCFCFD] rounded-2xl border border-[#FECACA] p-6 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-[#1E293B]">
              Tautan Tanda Tangan Tidak Valid atau Kedaluwarsa
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] max-w-md mx-auto leading-relaxed">
              {errorMsg ||
                'Silakan hubungi pengurus Gedung Serbaguna Huntap Tondo 2 untuk meminta tautan penandatanganan terbaru.'}
            </p>
            <div className="pt-2">
              <Link
                to="/"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-xs font-semibold inline-flex items-center justify-center transition-colors"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        ) : booking.tenantSignedAt && booking.tenantSignatureDataUrl ? (
          /* SUDAH DITANDATANGANI */
          <div className="space-y-6">
            <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-2xl p-5 sm:p-7 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-xl font-bold text-[#14532D] leading-snug">
                    Surat Perjanjian Telah Ditandatangani Kedua Pihak
                  </h1>
                  <p className="text-xs sm:text-sm text-[#166534] mt-1 leading-relaxed">
                    Persetujuan elektronik dari Pihak Kedua telah tersimpan permanen bersama tanda tangan &amp; stempel Pengelola.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#BBF7D0] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="space-y-1.5 text-xs">
                  <p className="text-[#64748B] font-medium">Penandatangan (Pihak Kedua)</p>
                  <p className="font-bold text-sm text-[#1E293B]">
                    {booking.tenantSignedName || booking.customerName}
                  </p>
                  <p className="text-[11px] text-[#15803D] font-medium">
                    Waktu sah: {formatWitaDateTime(booking.tenantSignedAt, 'long')}
                  </p>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg p-3 flex flex-col items-center justify-center">
                  <img
                    src={booking.tenantSignatureDataUrl}
                    alt="Tanda Tangan Pihak Kedua"
                    className="h-20 object-contain"
                  />
                  <span className="text-[10px] text-[#64748B] mt-1">Arsip TTD Elektronik</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadContract}
                  disabled={isDownloadingPdf}
                  className="flex-1 min-h-[44px] px-5 py-3 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isDownloadingPdf
                      ? 'Menyiapkan PDF...'
                      : 'Unduh PDF Surat Perjanjian Resmi'}
                  </span>
                </button>

                <Link
                  to={`/verifikasi?id=${encodeURIComponent(booking.id)}&type=contract`}
                  className="min-h-[44px] px-5 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#1E40AF] border border-[#BFDBFE] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Lihat Halaman Verifikasi Keaslian</span>
                </Link>
              </div>
            </div>

            {/* Ringkasan Perjanjian */}
            <div className="bg-[#FCFCFD] rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 space-y-3 text-xs sm:text-sm">
              <h2 className="font-bold text-[#1E293B] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#1E40AF]" />
                <span>Ringkasan Surat Perjanjian</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-xs text-[#64748B] block">Keperluan Acara</span>
                  <span className="font-semibold text-[#1E293B]">{booking.purpose || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-[#64748B] block">Paket Fasilitas</span>
                  <span className="font-semibold text-[#1E293B]">{packageDisplay}</span>
                </div>
                <div>
                  <span className="text-xs text-[#64748B] block">Tanggal Pelaksanaan</span>
                  <span className="font-semibold text-[#1E293B]">{formattedEventDate}</span>
                </div>
                <div>
                  <span className="text-xs text-[#64748B] block">Total Biaya Sewa</span>
                  <span className="font-bold text-[#1E40AF] tabular-nums">
                    Rp {Number(booking.amount || 0).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* FORMULIR PENANDATANGANAN */
          <div className="space-y-6">
            {/* Banner Judul */}
            <div className="bg-[#1E3A8A] text-white rounded-2xl p-5 sm:p-7 space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-blue-100 text-[11px] font-semibold">
                <PenTool className="w-3.5 h-3.5" />
                <span>Menunggu Tanda Tangan Pihak Kedua</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Surat Perjanjian Sewa-Menyewa Fasilitas Gedung
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                Silakan periksa rincian penyewaan dan ketentuan pasal di bawah ini, lalu bubuhkan tanda tangan elektronik Anda sebagai Pihak Kedua.
              </p>
            </div>

            {/* Rincian Pihak & Acara */}
            <div className="bg-[#FCFCFD] rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
              <h2 className="text-sm font-bold text-[#1E293B] flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
                <Calendar className="w-4 h-4 text-[#1E40AF]" />
                <span>Rincian Para Pihak &amp; Jadwal Sewa</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB]">
                  <span className="text-[11px] font-bold text-[#1E40AF] uppercase block mb-1">
                    Pihak Pertama (Pengelola)
                  </span>
                  <p className="font-semibold text-[#1E293B]">
                    Pengelola Gedung Serbaguna Huntap Tondo 2
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Huntap Tondo 2, Kel. Tondo, Kota Palu
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB]">
                  <span className="text-[11px] font-bold text-[#1E40AF] uppercase block mb-1">
                    Pihak Kedua (Penyewa)
                  </span>
                  <p className="font-semibold text-[#1E293B]">
                    {booking.customerName || '-'}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {booking.organizerName || booking.organization || booking.organizerType || 'Perorangan'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 text-xs sm:text-sm">
                <div>
                  <span className="text-xs text-[#64748B] block">Keperluan Acara</span>
                  <span className="font-semibold text-[#1E293B]">{booking.purpose || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-[#64748B] block">Paket Fasilitas</span>
                  <span className="font-semibold text-[#1E293B]">{packageDisplay}</span>
                </div>
                <div>
                  <span className="text-xs text-[#64748B] block">Tanggal Pelaksanaan</span>
                  <span className="font-semibold text-[#1E293B]">{formattedEventDate}</span>
                </div>
                <div>
                  <span className="text-xs text-[#64748B] block">Total Biaya Sewa Resmi</span>
                  <span className="font-bold text-[#1E40AF] tabular-nums">
                    Rp {Number(booking.amount || 0).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            {/* Pasal Perjanjian */}
            <div className="bg-[#FCFCFD] rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 space-y-4">
              <h2 className="text-sm font-bold text-[#1E293B] flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
                <FileText className="w-4 h-4 text-[#1E40AF]" />
                <span>Ketentuan &amp; Pasal Perjanjian</span>
              </h2>

              <div className="space-y-3.5">
                {contractClauses.map((clause, idx) => (
                  <div
                    key={`${idx}-${clause.title}`}
                    className="p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB]"
                  >
                    <h3 className="text-xs font-bold text-[#1E293B] mb-1">{clause.title}</h3>
                    <p className="text-xs text-[#475569] leading-relaxed">{clause.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Formulir Tanda Tangan */}
            <form
              onSubmit={handleSubmitSignature}
              className="bg-[#FCFCFD] rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#1E40AF] p-5 sm:p-6 space-y-5"
            >
              <div>
                <h2 className="text-base font-bold text-[#1E293B]">
                  Bubuhkan Tanda Tangan Pihak Kedua
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Tanda tangan hanya dapat dikirim satu kali dan langsung tercetak pada PDF perjanjian resmi.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={requiresPhoneChallenge ? '' : 'sm:col-span-2'}>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                    Nama Lengkap Penandatangan <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Nama lengkap sesuai KTP"
                    className="w-full min-h-[44px] bg-[#F8F9FA] border border-[#D1D5DB] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1E293B] focus:bg-white focus:border-[#1E40AF] outline-none transition-colors"
                  />
                </div>

                {requiresPhoneChallenge && (
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      4 Digit Terakhir No. WhatsApp Pemohon{' '}
                      <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={phoneDigitsInput}
                        onChange={(e) =>
                          setPhoneDigitsInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        disabled={isSubmitting}
                        placeholder={`••••${expectedLast4.replace(/./g, 'x')}`}
                        className="w-full min-h-[44px] bg-[#F8F9FA] border border-[#D1D5DB] rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-semibold tabular-nums tracking-widest text-[#1E293B] focus:bg-white focus:border-[#1E40AF] outline-none transition-colors"
                      />
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1">
                      Masukkan 4 angka terakhir nomor WA yang terdaftar saat booking.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Tanda Tangan Digital <span className="text-[#DC2626]">*</span>
                </label>
                <SignaturePad onChange={setSignatureDataUrl} disabled={isSubmitting} />
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  disabled={isSubmitting}
                  className="mt-0.5 w-4 h-4 accent-[#1E40AF] shrink-0 cursor-pointer"
                />
                <span className="text-xs text-[#1E293B] leading-relaxed">
                  Saya telah membaca dan menyetujui seluruh ketentuan{' '}
                  {contractClauses.length > 1
                    ? `Pasal 1 sampai Pasal ${contractClauses.length}`
                    : 'Pasal 1'}{' '}
                  pada Surat Perjanjian Sewa Gedung Serbaguna Huntap Tondo 2 secara sadar tanpa paksaan.
                </span>
              </label>

              {formError && (
                <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] py-3.5 px-5 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Menyimpan Tanda Tangan...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Setujui &amp; Tandatangani Perjanjian</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </main>

      <footer className="py-5 text-center text-xs text-[#64748B] border-t border-[#E5E7EB] bg-[#FCFCFD]">
        <p>© {new Date().getFullYear()} Gedung Serbaguna Huntap Tondo 2, Kota Palu.</p>
      </footer>
    </div>
  );
}
