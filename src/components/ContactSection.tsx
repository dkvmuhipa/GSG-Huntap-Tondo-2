import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Phone, Mail, Clock, Navigation, MessageSquare, Copy, Check, ChevronDown, Calendar, User, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_ADMIN_WA_PHONE, formatWaNumber } from '../lib/whatsapp';
import { DEFAULT_CONTACT_EMAIL } from '../lib/brand';

export default function ContactSection() {
  const config = useAppStore((state) => state.config);
  const facilities = useAppStore((state) => state.facilities);

  const [activeTab, setActiveTab] = useState<'map' | 'template'>('template');
  const [copied, setCopied] = useState(false);

  const packageOptions = useMemo(() => {
    if (Array.isArray(facilities) && facilities.length > 0) {
      return facilities.map((f) => `${f.title} (${f.price || 'Tarif Standar'})`);
    }
    return [
      'Paket Pernikahan Lengkap',
      'Paket Acara Umum / Komersil',
      'Paket Kegiatan Kemasyarakatan',
      'Sewa Gedung Saja (Harian)'
    ];
  }, [facilities]);

  // Interactive template states
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [purpose, setPurpose] = useState('');
  const [selectedPkg, setSelectedPkg] = useState(packageOptions[0]);

  useEffect(() => {
    if (packageOptions.length > 0 && !packageOptions.includes(selectedPkg)) {
      setSelectedPkg(packageOptions[0]);
    }
  }, [packageOptions, selectedPkg]);

  const displayPhone = config?.contactPhone || DEFAULT_ADMIN_WA_PHONE;
  const waNumber = formatWaNumber(displayPhone);
  const displayEmail = config?.contactEmail || DEFAULT_CONTACT_EMAIL;
  const displayHours = config?.contactHours || 'Setiap Hari, 08:00 - 22:00 WITA';
  const displayAddress = config?.contactAddress || 'Komplek Huntap Tondo 2, Kel. Tondo, Kec. Mantikulore, Kota Palu';
  const mapsUrl = config?.contactMapsUrl || 'https://maps.app.goo.gl/Zrm7XZ8GyRvqHK9o8';

  const contactInfo = [
    {
      icon: Phone,
      label: 'WhatsApp Pengelola Resmi',
      value: displayPhone,
      href: `https://wa.me/${waNumber}`
    },
    {
      icon: Mail,
      label: 'Email Layanan Resmi',
      value: displayEmail,
      href: `mailto:${displayEmail}`
    },
    {
      icon: Clock,
      label: 'Jam Operasional Layanan',
      value: displayHours,
      href: '#jadwal'
    }
  ];

  const generatePublicMessage = () => {
    const dispName = name.trim() || '[Nama Lengkap Anda]';
    const dispDate = date || '[Tanggal Acara]';
    const dispPurpose = purpose.trim() || '[Jenis Acara, misal: Resepsi Pernikahan]';
    const dispPkg = selectedPkg || '[Paket Pilihan]';

    return `Yth. Pengelola Gedung Serbaguna Huntap Tondo 2,

Saya ingin mengajukan permohonan booking / menyewa gedung dengan rincian berikut:

*IDENTITAS & ACARA*
- Nama Lengkap: ${dispName}
- Rencana Tanggal: ${dispDate}
- Jenis/Tujuan Acara: ${dispPurpose}
- Paket Pilihan: ${dispPkg}

Mohon informasi mengenai ketersediaan jadwal pada tanggal tersebut serta panduan verifikasi selanjutnya. Terima kasih.`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatePublicMessage());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getWALink = () => {
    const text = encodeURIComponent(generatePublicMessage());
    return `https://wa.me/${waNumber}?text=${text}`;
  };

  return (
    <section id="kontak" className="py-20 sm:py-28 bg-[#F7F7F5] overflow-hidden scroll-mt-24">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
          
          {/* Left: Info & Contacts */}
          <div>
            <h2 className="font-display text-[clamp(2rem,3.6vw,3.25rem)] font-medium text-[#111827] leading-[1.02] tracking-[-0.025em] mb-4">
              Hubungi &amp; Kunjungi Gedung
            </h2>
            <p className="text-[#374151] text-base leading-relaxed mb-8 max-w-lg">
              Gedung Serbaguna Huntap Tondo 2 siap melayani acara sosial, pernikahan, keagamaan, dan pertemuan umum warga.
            </p>

            <div className="grid gap-3 mb-8">
              {contactInfo.map((info, idx) => (
                <a 
                  key={idx}
                  href={info.href}
                  target={info.href.startsWith('http') ? '_blank' : undefined}
                  rel={info.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="flex items-center gap-4 p-4 min-h-[56px] bg-[#EFEFEC] rounded-sm hover:bg-[#E7E7E2] transition-colors group"
                >
                  <div className="w-11 h-11 bg-[#FFFFFF] text-[#1E40AF] rounded-sm flex items-center justify-center group-hover:bg-[#1E40AF] group-hover:text-white transition-colors shrink-0">
                    <info.icon className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-[#52525B] mb-0.5">{info.label}</p>
                    <p className="font-semibold text-base text-[#111827] tabular-nums truncate">{info.value}</p>
                  </div>
                </a>
              ))}
            </div>

            <div className="p-6 sm:p-7 bg-[#1E3A8A] rounded-sm text-white">
              <h4 className="font-display text-2xl font-medium mb-2">Buku Saku &amp; Prosedur Lengkap</h4>
              <p className="text-blue-100 text-sm sm:text-base mb-5 leading-relaxed">
                Pelajari syarat ketetapan, tata cara pembayaran, aturan kebersihan, dan unduh dokumen panduan sewa resmi.
              </p>
              <Link
                to="/rules"
                className="inline-flex items-center justify-center min-h-[46px] gap-2 bg-white text-[#1E40AF] px-5 py-2.5 rounded-sm font-semibold text-sm hover:bg-[#EFF6FF] transition-colors"
              >
                Baca Aturan &amp; Prosedur
                <ChevronDown className="w-4 h-4 -rotate-90 text-[#1E40AF]" />
              </Link>
            </div>
          </div>

          {/* Right: Tabbed Card Layout (Interactive Generator vs Map) */}
          <div className="w-full">
            {/* Tabs Selector */}
            <div className="flex bg-[#EFEFEC] p-1 rounded-sm mb-5 w-full sm:max-w-sm">
              <button
                type="button"
                onClick={() => setActiveTab('template')}
                className={`flex-1 min-h-[44px] py-2.5 px-3 rounded-sm text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'template'
                    ? 'bg-[#FFFFFF] text-[#111827]'
                    : 'text-[#374151] hover:text-[#111827]'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-[#1E40AF]" />
                Template Pesan
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('map')}
                className={`flex-1 min-h-[44px] py-2.5 px-3 rounded-sm text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'map'
                    ? 'bg-[#FFFFFF] text-[#111827]'
                    : 'text-[#374151] hover:text-[#111827]'
                }`}
              >
                <MapPin className="w-4 h-4 text-[#15803D]" />
                Peta Lokasi
              </button>
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 'template' ? (
                <motion.div
                  key="tab-template"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="bg-[#EFEFEC] rounded-sm p-5 sm:p-7"
                >
                  <div className="mb-5">
                    <h3 className="font-display font-medium text-[#111827] text-2xl">Template pesan WhatsApp</h3>
                    <p className="text-sm text-[#374151] mt-1">Lengkapi rincian singkat berikut untuk menyusun pesan resmi ke pengelola gedung.</p>
                  </div>

                  {/* Form Fields */}
                  <div className="space-y-4 mb-5">
                    <div>
                      <label htmlFor="wa-template-name" className="block text-xs font-medium text-[#4B5563] mb-1.5 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#6B7280]" /> Nama Lengkap Anda
                      </label>
                      <input
                        id="wa-template-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Budi Susanto"
                        className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#FCFCFD] border border-[#D1D5DB] rounded-lg focus:border-[#1E40AF] text-xs font-medium transition-colors outline-none text-[#111827] placeholder:text-[#6B7280]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="wa-template-date" className="block text-xs font-medium text-[#4B5563] mb-1.5 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#6B7280]" /> Tanggal Rencana
                        </label>
                        <input
                          id="wa-template-date"
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D1D5DB] rounded-sm focus:border-[#1E40AF] text-sm tabular-nums font-medium transition-colors outline-none text-[#111827]"
                        />
                      </div>

                      <div>
                        <label htmlFor="wa-template-purpose" className="block text-xs font-medium text-[#4B5563] mb-1.5 flex items-center gap-1">
                          Jenis/Tujuan Acara
                        </label>
                        <input
                          id="wa-template-purpose"
                          type="text"
                          value={purpose}
                          onChange={(e) => setPurpose(e.target.value)}
                          placeholder="Contoh: Walimatul Ursy (Pernikahan)"
                          className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#FCFCFD] border border-[#D1D5DB] rounded-lg focus:border-[#1E40AF] text-xs font-medium transition-colors outline-none text-[#111827] placeholder:text-[#6B7280]"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="wa-template-pkg" className="block text-xs font-medium text-[#4B5563] mb-1.5">
                        Pilihan Paket Sewa (Tersinkronisasi)
                      </label>
                      <div className="relative">
                        <select
                          id="wa-template-pkg"
                          value={selectedPkg}
                          onChange={(e) => setSelectedPkg(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#FCFCFD] border border-[#D1D5DB] rounded-lg focus:border-[#1E40AF] text-xs font-medium transition-colors outline-none text-[#111827] appearance-none cursor-pointer pr-10"
                        >
                          {packageOptions.map((pkg, idx) => (
                            <option key={idx} value={pkg}>
                              {pkg}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280] pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Message Bubble Preview */}
                  <div className="bg-[#F0FDF4] rounded-sm p-4 sm:p-5 mb-5">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-[13px] font-semibold text-[#15803D]">Preview pesan WhatsApp</span>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="min-h-[34px] bg-white hover:bg-[#DCFCE7] text-[#15803D] px-2.5 py-1 rounded-sm text-[13px] flex items-center gap-1.5 transition-colors font-medium cursor-pointer shrink-0"
                        title="Salin Template"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-[13px] text-[#1E293B] font-sans whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto scrollbar-none">
                      {generatePublicMessage()}
                    </pre>
                  </div>

                  {/* Send Button */}
                  <a
                    href={getWALink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] py-3 bg-[#16A34A] hover:bg-[#15803D] text-white font-medium text-xs rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                    Kirim via WhatsApp Sekarang
                  </a>
                </motion.div>
              ) : (
                <motion.div
                  key="tab-map"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full min-h-[320px] sm:min-h-[360px] bg-[#F8F9FA] rounded-2xl p-6 sm:p-8 border border-[#E5E7EB] flex flex-col items-center justify-center text-center gap-5"
                >
                  <div className="w-14 h-14 bg-[#1E40AF] text-white rounded-sm flex items-center justify-center">
                    <MapPin className="w-7 h-7" strokeWidth={1.75} />
                  </div>
                  <div className="max-w-sm space-y-1.5">
                    <h4 className="font-semibold text-base text-[#111827]">
                      Gedung Serbaguna Huntap Tondo 2
                    </h4>
                    <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                      {displayAddress}
                    </p>
                  </div>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Buka Petunjuk Arah di Google Maps</span>
                  </a>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>
    </section>
  );
}
