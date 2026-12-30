import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PartyPopper, 
  Dumbbell, 
  Users2, 
  Music, 
  Check, 
  Info, 
  Building2, 
  Calendar, 
  Heart, 
  Utensils, 
  Clock,
  Calculator,
  Plus,
  Minus,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowRight
} from 'lucide-react';
import { checkCurrentAvailability } from '../lib/db';
import { useAppStore } from '../store/useAppStore';

import { formatWaNumber } from '../lib/whatsapp';

const ICON_MAP: { [key: string]: any } = {
  PartyPopper,
  Dumbbell,
  Users2,
  Music,
  Building2,
  Calendar,
  Heart,
  Utensils
};

interface AddonItem {
  id: string;
  name: string;
  unitPrice: number;
  min: number;
  max: number;
  step: number;
  unitLabel: string;
}

interface FacilityCardProps {
  fac: any;
  index: number;
  bookings: any[];
  config: any;
  onOpenBooking: (pkg?: string) => void;
}

const FacilityCard: React.FC<FacilityCardProps> = ({ fac, index, bookings, config, onOpenBooking }) => {
  const IconComponent = ICON_MAP[fac.iconName] || Users2;
  const availability = checkCurrentAvailability(bookings, config, fac.title);
  const isBusy = availability.isBusy;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      viewport={{ once: true }}
      className={`rounded-2xl border overflow-hidden relative group flex flex-col justify-between transition-colors ${
        fac.highlight 
          ? 'bg-[#FCFCFD] border-[#1E40AF] ring-1 ring-[#1E40AF]/15' 
          : 'bg-[#F8F9FA] border-[#E5E7EB] hover:bg-[#FCFCFD] hover:border-[#1E40AF]/35'
      }`}
    >
      {/* Image Section */}
      <div>
        <div className="h-48 relative overflow-hidden bg-[#F1F3F5]">
          {fac.imageUrl ? (
            <img 
              src={fac.imageUrl} 
              alt={fac.title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" 
            />
          ) : (
            <div className={`w-full h-full flex items-center justify-center ${fac.highlight ? 'bg-[#EFF6FF]' : 'bg-[#F1F3F5]'}`}>
              <IconComponent className={`w-12 h-12 ${fac.highlight ? 'text-[#1E40AF]' : 'text-[#6B7280]'}`} strokeWidth={1.5} />
            </div>
          )}
          <div className="absolute inset-0 bg-[#111827]/55 flex items-end p-5 z-10">
            <div className="flex flex-col text-left">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${fac.highlight ? 'bg-[#1E40AF] text-white' : 'bg-white/95 text-[#1E40AF] border border-white/40'}`}>
                <IconComponent className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-semibold text-white tracking-tight">{fac.title}</h3>
            </div>
          </div>

          {/* Status Badge */}
          <div className={`absolute top-3.5 right-3.5 px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 z-10 border ${
            isBusy ? 'bg-[#DC2626] text-white border-[#B91C1C]' : 'bg-[#FCFCFD]/95 text-[#15803D] border-[#BBF7D0]'
          }`}>
            <span className={`inline-flex rounded-full h-2 w-2 ${isBusy ? 'bg-white' : 'bg-[#16A34A]'}`} />
            {isBusy ? 'Terpakai Hari Ini' : 'Tersedia'}
          </div>
        </div>
        
        <div className="p-5 sm:p-6 text-left">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {fac.capacity && (
              <div className="px-2.5 py-1 bg-[#F1F3F5] text-[11px] font-medium text-[#4B5563] rounded-md border border-[#E5E7EB]">
                Kapasitas: {fac.capacity}
              </div>
            )}
            {fac.highlight && (
              <div className="px-2.5 py-1 bg-[#1E40AF] text-[11px] font-medium text-white rounded-md">
                Terfavorit
              </div>
            )}
          </div>

          <div className="flex items-baseline gap-1.5 mb-5">
            <span className="text-2xl sm:text-3xl tabular-nums font-semibold text-[#111827] tracking-tight">{fac.price}</span>
            <span className="text-xs text-[#6B7280]">/ {fac.duration}</span>
          </div>

          <div className="space-y-2.5 mb-4">
            {(fac.features || []).slice(0, 4).map((feat: string, i: number) => (
              <div key={`${feat}-${i}`} className="flex items-center gap-2.5 text-xs text-[#4B5563]">
                <div className="w-4 h-4 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 text-[#16A34A] stroke-[2.5px]" />
                </div>
                <span className="line-clamp-1">{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 pt-0 z-10">
        <button 
          type="button"
          onClick={() => onOpenBooking(fac.title)}
          className={`w-full min-h-[44px] py-3 px-4 rounded-lg font-medium text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            fac.highlight 
              ? 'bg-[#1E40AF] text-white hover:bg-[#1D3A8A]' 
              : 'bg-[#FCFCFD] border border-[#D1D5DB] text-[#111827] hover:bg-[#F1F3F5]'
          }`}
        >
          <span>{isBusy ? 'Ajukan untuk Tanggal Lain' : 'Ajukan Paket Ini'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

interface FacilitiesGridProps {
  onOpenBooking: (pkg?: string) => void;
}

export default function FacilitiesGrid({ onOpenBooking }: FacilitiesGridProps) {
  const facilities = useAppStore(state => state.facilities);
  const bookings = useAppStore(state => state.bookings);
  const config = useAppStore(state => state.config);

  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [addonCounts, setAddonCounts] = useState<{ [id: string]: number }>({
    kursi: 50,
    meja: 6,
    sound: 0,
    ac: 0,
    genset: 0,
    tenda: 0
  });

  const displayFacilities = facilities;

  // Set default package if not selected
  useEffect(() => {
    if (!selectedPackageId && displayFacilities.length > 0) {
      setSelectedPackageId(displayFacilities[0].id);
    }
  }, [displayFacilities, selectedPackageId]);

  const selectedFacility = useMemo(() => {
    return displayFacilities.find(f => f.id === selectedPackageId) || displayFacilities[0];
  }, [displayFacilities, selectedPackageId]);

  const packagePriceNumber = useMemo(() => {
    return Number(String(selectedFacility?.price || '').replace(/\D/g, '')) || 0;
  }, [selectedFacility]);

  const addons = useMemo(() => {
    const cfg = config?.receiptInventoryItems || {};
    const list: AddonItem[] = [];
    if (cfg.chair && Number(cfg.chair.unitPrice) > 0) {
      list.push({
        id: 'kursi',
        name: cfg.chair.label || 'Tambahan Kursi',
        unitPrice: Number(cfg.chair.unitPrice),
        min: 0,
        max: 500,
        step: 10,
        unitLabel: 'kursi',
      });
    }
    if (cfg.table && Number(cfg.table.unitPrice) > 0) {
      list.push({
        id: 'meja',
        name: cfg.table.label || 'Tambahan Meja',
        unitPrice: Number(cfg.table.unitPrice),
        min: 0,
        max: 60,
        step: 2,
        unitLabel: 'meja',
      });
    }
    if (cfg.sound && Number(cfg.sound.unitPrice) > 0) {
      list.push({
        id: 'sound',
        name: cfg.sound.label || 'Sound System',
        unitPrice: Number(cfg.sound.unitPrice),
        min: 0,
        max: 2,
        step: 1,
        unitLabel: 'set',
      });
    }
    if (cfg.stage && Number(cfg.stage.unitPrice) > 0) {
      list.push({
        id: 'stage',
        name: cfg.stage.label || 'Panggung / Dekorasi',
        unitPrice: Number(cfg.stage.unitPrice),
        min: 0,
        max: 2,
        step: 1,
        unitLabel: 'set',
      });
    }
    return list;
  }, [config?.receiptInventoryItems]);

  const addonsTotal = useMemo(() => {
    return addons.reduce((sum, item) => {
      const count = addonCounts[item.id] || 0;
      return sum + (count * item.unitPrice);
    }, 0);
  }, [addons, addonCounts]);

  const cleaningFee = Number(config?.cleaningFee) > 0 ? Number(config.cleaningFee) : 0;
  const grandTotal = packagePriceNumber + addonsTotal + cleaningFee;

  const updateAddon = (id: string, delta: number, step: number, min: number, max: number) => {
    setAddonCounts(prev => {
      const current = prev[id] || 0;
      const next = Math.max(min, Math.min(max, current + (delta * step)));
      return { ...prev, [id]: next };
    });
  };

  const resetAddons = () => {
    setAddonCounts({
      kursi: 0,
      meja: 0,
      sound: 0,
      ac: 0,
      genset: 0,
      tenda: 0
    });
  };

  return (
    <section id="fasilitas" className="py-20 sm:py-28 bg-[#F7F7F5] scroll-mt-24">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 sm:mb-14 gap-6 text-left">
          <div className="max-w-2xl">
            <h2 className="font-display text-[clamp(2rem,3.8vw,3.5rem)] font-medium text-[#111827] mb-3 leading-[1.02] tracking-[-0.025em]">
              Fasilitas &amp; Tarif Sewa
            </h2>
            <p className="text-[#374151] text-base leading-relaxed">
              Pilih paket penggunaan sesuai kebutuhan acara Anda. Harga flat, terjangkau, dan transparan untuk seluruh warga.
            </p>
          </div>
          {cleaningFee > 0 && (
            <div className="bg-[#EFEFEC] px-4 py-3 rounded-sm flex items-center gap-2 text-sm text-[#111827] w-full md:w-auto">
              <Info className="w-4 h-4 shrink-0 text-[#1E40AF]" />
              <span className="tabular-nums">Di luar iuran kebersihan Rp {cleaningFee.toLocaleString('id-ID')}</span>
            </div>
          )}
        </div>

        {/* Facilities Sheet */}
        {displayFacilities.length === 0 ? (
          <div className="bg-[#EFEFEC] rounded-sm p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-lg font-medium text-[#111827]">Daftar paket &amp; tarif resmi sedang diperbarui pengurus</p>
              <p className="text-sm sm:text-base text-[#374151] mt-1.5 leading-relaxed">
                Hubungi pengelola gedung melalui WhatsApp untuk rincian tarif terkini dan ketersediaan fasilitas.
              </p>
            </div>
            <a
              href={`https://wa.me/${formatWaNumber(config?.contactPhone)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto shrink-0 min-h-[46px] inline-flex items-center justify-center gap-2 bg-[#1E40AF] hover:bg-[#1D3A8A] text-white px-6 py-3 rounded-sm font-medium text-sm transition-colors"
            >
              <span>Tanya tarif via WhatsApp</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {displayFacilities.map((fac, index) => (
            <FacilityCard
              key={fac.id || `fac-${index}`}
              fac={fac}
              index={index}
              bookings={bookings}
              config={config}
              onOpenBooking={onOpenBooking}
            />
          ))}
        </div>
        )}

        {/* INTEGRATED COST CALCULATOR DRAWER (only shown when real facilities & addons exist) */}
        {displayFacilities.length > 0 && addons.length > 0 && (
        <div className="mt-10 sm:mt-12">
          <button
            type="button"
            onClick={() => setIsCalculatorOpen(!isCalculatorOpen)}
            className="w-full min-h-[44px] bg-[#F8F9FA] hover:bg-[#F1F3F5] border border-[#E5E7EB] p-4 sm:p-5 rounded-2xl transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 text-left group cursor-pointer"
          >
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] rounded-xl flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <h4 className="font-semibold text-sm sm:text-base text-[#111827] leading-snug">
                  Butuh Tambahan Kursi, Meja, AC, atau Sound System?
                </h4>
                <p className="text-xs text-[#4B5563] mt-0.5">
                  Klik untuk membuka simulasi perhitungan biaya perlengkapan tambahan secara transparan.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-[#1E40AF] shrink-0 self-end sm:self-center sm:ml-4">
              <span>{isCalculatorOpen ? 'Tutup Simulasi' : 'Buka Kalkulator Biaya'}</span>
              {isCalculatorOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          {/* Expandable Calculator Body */}
          <AnimatePresence>
            {isCalculatorOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="bg-[#FCFCFD] rounded-2xl border border-[#E5E7EB] p-4 sm:p-8 mt-4 text-left">
                  <div className="flex flex-col lg:flex-row justify-between items-start gap-6 sm:gap-8">
                    
                    {/* Left: Controls */}
                    <div className="flex-1 w-full min-w-0 space-y-6">
                      <div>
                        <label className="text-xs font-medium text-[#6B7280] block mb-2">
                          1. Pilih Paket Dasar Gedung
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {displayFacilities.map(f => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setSelectedPackageId(f.id)}
                              className={`min-h-[44px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                                selectedPackageId === f.id
                                  ? 'border-[#1E40AF] bg-[#EFF6FF]'
                                  : 'border-[#E5E7EB] bg-[#F8F9FA] hover:border-[#D1D5DB]'
                              }`}
                            >
                              <span className="font-semibold text-xs text-[#111827] block truncate">{f.title}</span>
                              <span className="tabular-nums font-semibold text-xs text-[#1E40AF]">{f.price}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-xs font-medium text-[#6B7280]">
                            2. Tambahan Inventaris &amp; Fasilitas
                          </label>
                          <button
                            type="button"
                            onClick={resetAddons}
                            className="min-h-[36px] px-2 text-xs font-medium text-[#6B7280] hover:text-[#111827] flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Reset
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {addons.map(item => {
                            const count = addonCounts[item.id] || 0;
                            return (
                              <div 
                                key={item.id}
                                className="p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="font-semibold text-xs text-[#111827] block truncate">{item.name}</span>
                                  <span className="text-[11px] tabular-nums text-[#4B5563]">
                                    Rp {item.unitPrice.toLocaleString('id-ID')} / {item.unitLabel}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => updateAddon(item.id, -1, item.step, item.min, item.max)}
                                    disabled={count <= item.min}
                                    aria-label={`Kurangi ${item.name}`}
                                    className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-[#FCFCFD] border border-[#D1D5DB] flex items-center justify-center text-[#111827] hover:bg-[#F1F3F5] disabled:opacity-30 transition-colors cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="w-8 text-center tabular-nums font-semibold text-xs text-[#111827]">
                                    {count}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateAddon(item.id, 1, item.step, item.min, item.max)}
                                    disabled={count >= item.max}
                                    aria-label={`Tambah ${item.name}`}
                                    className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-[#FCFCFD] border border-[#D1D5DB] flex items-center justify-center text-[#111827] hover:bg-[#F1F3F5] disabled:opacity-30 transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Right: Summary Card */}
                    <div className="w-full lg:w-80 bg-[#1E3A8A] text-white rounded-2xl p-5 sm:p-6 flex flex-col justify-between shrink-0">
                      <div>
                        <span className="text-xs font-medium text-blue-200">
                          Estimasi biaya transparan
                        </span>
                        <h4 className="font-display font-bold text-lg text-white mt-1 mb-4">Ringkasan Simulasi</h4>

                        <div className="space-y-3 text-xs border-b border-white/15 pb-4">
                          <div className="flex justify-between gap-3">
                            <span className="text-blue-100 min-w-0 flex-1 truncate">{selectedFacility?.title}</span>
                            <span className="tabular-nums font-medium shrink-0">Rp {packagePriceNumber.toLocaleString('id-ID')}</span>
                          </div>
                          <div className="flex justify-between gap-3">
                            <span className="text-blue-100">Total Fasilitas Tambahan</span>
                            <span className="tabular-nums font-medium shrink-0">Rp {addonsTotal.toLocaleString('id-ID')}</span>
                          </div>
                          {cleaningFee > 0 && (
                            <div className="flex justify-between gap-3">
                              <span className="text-blue-100">Iuran Kebersihan</span>
                              <span className="tabular-nums font-medium shrink-0">Rp {cleaningFee.toLocaleString('id-ID')}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-4 mb-6">
                          <span className="text-xs text-blue-200 block">Total Estimasi</span>
                          <span className="text-2xl tabular-nums font-bold text-[#FCD34D]">
                            Rp {grandTotal.toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenBooking(selectedFacility?.title)}
                        className="w-full min-h-[44px] py-3 rounded-lg bg-white hover:bg-[#EFF6FF] text-[#1E40AF] font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Lanjutkan Reservasi</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>

                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )}

      </div>
    </section>
  );
}
