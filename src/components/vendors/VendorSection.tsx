import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Store, 
  Search, 
  Filter, 
  Home, 
  PlusCircle, 
  Sparkles, 
  CheckCircle2, 
  Layers, 
  X,
  Building2,
  Utensils,
  Camera,
  Crown,
  Volume2,
  Tent,
  Cookie,
  Gift
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { Vendor, VENDOR_CATEGORIES, VendorCategory } from '../../types/vendor';
import VendorCard from './VendorCard';
import VendorDetailModal from './VendorDetailModal';
import VendorRegistrationModal from './VendorRegistrationModal';

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  all: Layers,
  catering: Utensils,
  decoration: Sparkles,
  photography: Camera,
  mua: Crown,
  sound_genset: Volume2,
  tent_chairs: Tent,
  snack_umkm: Cookie,
  souvenir_invitation: Gift
};

export default function VendorSection() {
  const vendors = useAppStore(state => state.vendors);
  const [selectedCategory, setSelectedCategory] = useState<VendorCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyHuntapResidents, setOnlyHuntapResidents] = useState(false);

  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);

  // Filter only active vendors for the public view
  const activeVendors = useMemo(() => {
    return (vendors || []).filter(v => v.status !== 'inactive' && v.status !== 'pending');
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    return activeVendors.filter(vendor => {
      // Category filter
      if (selectedCategory !== 'all' && vendor.category !== selectedCategory) {
        return false;
      }

      // Huntap resident filter
      if (onlyHuntapResidents && !vendor.isHuntapResident) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = vendor.name.toLowerCase().includes(query);
        const matchOwner = vendor.ownerName.toLowerCase().includes(query);
        const matchDesc = vendor.description.toLowerCase().includes(query);
        const matchServices = vendor.services.some(s => s.toLowerCase().includes(query));
        const matchAddress = vendor.address.toLowerCase().includes(query);
        if (!matchName && !matchOwner && !matchDesc && !matchServices && !matchAddress) {
          return false;
        }
      }

      return true;
    });
  }, [activeVendors, selectedCategory, onlyHuntapResidents, searchQuery]);

  const handleOpenDetail = (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setIsDetailOpen(true);
  };

  return (
    <section id="mitra-vendor" className="py-20 sm:py-28 scroll-mt-24 bg-[#EFEFEC]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 text-left">
          <div className="max-w-2xl">
            <h2 className="font-display text-[clamp(2rem,3.6vw,3.25rem)] font-medium text-[#111827] leading-[1.02] tracking-[-0.025em]">
              Mitra &amp; Rekomendasi Acara
            </h2>
            <p className="text-[#374151] text-base mt-3 leading-relaxed">
              Katering, pelaminan, foto, rias, dan sound system dari warga Huntap Tondo 2 dan Kota Palu.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsRegisterOpen(true)}
            className="w-full md:w-auto min-h-[46px] px-5 py-3 rounded-sm bg-[#FFFFFF] hover:bg-[#F7F7F5] text-[#111827] text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <PlusCircle className="w-4 h-4 text-[#1E40AF]" />
            <span>Daftarkan usaha Anda</span>
          </button>
        </div>

        {/* Show filters & directory only when at least one active vendor exists */}
        {activeVendors.length > 0 && (
          <>
            <div className="bg-[#FFFFFF] p-4 sm:p-5 rounded-sm mb-6 sm:mb-8 space-y-4">
              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52525B]" />
                  <input
                    type="text"
                    placeholder="Cari katering, dekorasi, tenda, sound system..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[46px] bg-[#F7F7F5] rounded-sm pl-10 pr-10 py-2.5 text-sm font-medium text-[#111827] placeholder:text-[#52525B] outline-none focus:ring-2 focus:ring-[#1E40AF]/30 transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Hapus pencarian vendor"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-[#52525B] hover:text-[#111827] rounded-sm cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-start gap-3 bg-[#F7F7F5] min-h-[46px] px-4 py-2 rounded-sm shrink-0">
                  <div className="flex items-center gap-2">
                    <Home className={`w-4 h-4 ${onlyHuntapResidents ? 'text-[#15803D]' : 'text-[#52525B]'}`} />
                    <span className="text-sm font-medium text-[#111827]">Warga Huntap Saja</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={onlyHuntapResidents}
                    onClick={() => setOnlyHuntapResidents(!onlyHuntapResidents)}
                    className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none cursor-pointer ${onlyHuntapResidents ? 'bg-[#15803D]' : 'bg-[#D1D5DB]'}`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transform transition-transform ${onlyHuntapResidents ? 'translate-x-6' : 'translate-x-1'}`}
                    />
                  </button>
                </div>
              </div>

              {/* Wrapped category pills (no horizontal clipping) */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {VENDOR_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.id] || Layers;
                  const isSelected = selectedCategory === cat.id;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id as VendorCategory)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-sm font-medium text-[13px] transition-colors flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-[#1E40AF] text-white'
                          : 'bg-[#F7F7F5] hover:bg-[#E7E7E2] text-[#374151]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredVendors.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-10">
                {filteredVendors.map((vendor) => (
                  <VendorCard
                    key={vendor.id}
                    vendor={vendor}
                    onSelect={handleOpenDetail}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-[#FFFFFF] rounded-sm p-8 text-center max-w-lg mx-auto mb-10">
                <h3 className="text-lg font-medium text-[#111827] mb-1">Tidak ada mitra sesuai filter</h3>
                <p className="text-sm text-[#374151] mb-5 leading-relaxed">
                  Coba ubah kategori atau kata kunci pencarian Anda.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                    setOnlyHuntapResidents(false);
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-sm bg-[#1E40AF] text-white text-sm font-medium hover:bg-[#1D3A8A] transition-colors cursor-pointer"
                >
                  Reset filter
                </button>
              </div>
            )}
          </>
        )}

        {/* Bottom Banner Callout */}
        <div className="p-6 sm:p-10 rounded-sm bg-[#1E3A8A] text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-display font-medium tracking-tight mb-2">
              Punya usaha katering, tenda, sound, atau rias?
            </h3>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
              Seluruh warga dan pelaku UMKM lokal Huntap Tondo 2 dapat mempromosikan layanan di sini secara gratis tanpa biaya perantara.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsRegisterOpen(true)}
            className="w-full md:w-auto shrink-0 min-h-[48px] px-6 py-3 bg-[#F59E0B] hover:bg-[#D97706] text-[#0F172A] font-semibold text-sm rounded-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Gabung jadi mitra</span>
          </button>
        </div>
      </div>

      {/* Modals */}
      <VendorDetailModal
        vendor={selectedVendor}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedVendor(null);
        }}
      />

      <VendorRegistrationModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
      />
    </section>
  );
}
