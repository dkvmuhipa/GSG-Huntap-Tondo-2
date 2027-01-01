import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { 
  AlertCircle, 
  Trash2, 
  Plus, 
  ToggleRight, 
  ToggleLeft, 
  Edit3, 
  CheckCircle2, 
  Save, 
  Settings2, 
  Image as ImageIcon,
  Upload,
  Bell,
  RotateCcw
} from 'lucide-react';
import { updateGlobalConfig, upsertFacility, removeFacility } from '../../lib/db';
import { useAppStore } from '../../store/useAppStore';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { DEFAULT_ANNOUNCEMENTS } from '../../components/AnnouncementTicker';
import WhatsAppGatewaySettingsCard from '../../components/admin/settings/WhatsAppGatewaySettingsCard';
import HeroSettingsCard from '../../components/admin/content/HeroSettingsCard';
import FacilityEditModal from '../../components/admin/content/FacilityEditModal';
import ContactAndGoalSettingsCard from '../../components/admin/content/ContactAndGoalSettingsCard';
import ReceiptTemplateSettingsCard from '../../components/admin/content/ReceiptTemplateSettingsCard';
import GallerySettingsCard from '../../components/admin/content/GallerySettingsCard';
import FeedbackModerationCard from '../../components/admin/content/FeedbackModerationCard';

import { useOutletContext } from 'react-router-dom';

export default function ContentManager() {
  const { userRole } = useOutletContext<{ userRole: string }>();
  const isAuthorized = ['owner', 'admin', 'editor', 'bendahara'].includes(userRole);
  const canEditFinancials = ['owner', 'admin', 'bendahara'].includes(userRole);

  const storeConfig = useAppStore(state => state.config);
  const facilities = useAppStore(state => state.facilities);
  const [config, setConfig] = useState<any>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success'>('idle');

  // Announcement Ticker States
  const [newAnnouncementText, setNewAnnouncementText] = useState('');
  const [newAnnouncementType, setNewAnnouncementType] = useState<'info' | 'warning' | 'success'>('info');

  // Confirm Modal State
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type?: 'danger' | 'info' | 'success';
    isAlert?: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    facilityId: string;
    facilityTitle: string;
  }>({
    isOpen: false,
    facilityId: '',
    facilityTitle: ''
  });

  useEffect(() => {
    if (storeConfig) {
      setConfig(storeConfig);
    }
  }, [storeConfig]);

  const hasUnsavedChanges = React.useMemo(() => {
    if (!config || !storeConfig) return false;
    try {
      return JSON.stringify(config) !== JSON.stringify(storeConfig);
    } catch {
      return false;
    }
  }, [config, storeConfig]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleDeleteFacility = (id: string, title: string) => {
    setConfirmModal({
      isOpen: true,
      facilityId: id,
      facilityTitle: title
    });
  };

  const confirmDeleteFacility = async () => {
    try {
      await removeFacility(confirmModal.facilityId);
    } catch (err) {
      console.error("Delete facility error:", err);
    }
  };

  const handleSave = async () => {
    setSaveStatus('saving');
    try {
      await updateGlobalConfig(config);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (err) {
      setSaveStatus('idle');
    }
  };

  const [isUploading, setIsUploading] = useState<string | null>(null);

  const handleImageUpload = async (id: string, file: File) => {
    setIsUploading(id);
    try {
      const { url } = await uploadToCloudinary(file);
      await handleUpdateFacility(id, 'imageUrl', url);
    } catch (err: any) {
      setConfirmConfig({
        isOpen: true,
        title: 'Gagal Upload',
        message: err.message || 'Terjadi kesalahan saat mengupload gambar.',
        onConfirm: () => {},
        type: 'danger',
        isAlert: true
      });
    } finally {
      setIsUploading(null);
    }
  };
  const handleUpdateFacility = async (id: string, field: string, value: any) => {
    const updated = facilities.find(f => f.id === id);
    if (updated) {
      await upsertFacility(id, { ...updated, [field]: value });
    }
  };

  const [editingFacility, setEditingFacility] = useState<any>(null);

  const handleUpdateEditing = (field: string, value: any) => {
    setEditingFacility((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleToggleFeature = (feature: string) => {
    const currentFeatures = editingFacility.features || [];
    if (currentFeatures.includes(feature)) {
      handleUpdateEditing('features', currentFeatures.filter((f: string) => f !== feature));
    } else {
      handleUpdateEditing('features', [...currentFeatures, feature]);
    }
  };

  const handleAddCustomFeature = (e: React.FormEvent) => {
    e.preventDefault();
    const input = (e.target as any).querySelector('input');
    const value = input.value.trim();
    const current = editingFacility.features || [];
    if (value && !current.includes(value)) {
      handleUpdateEditing('features', [...current, value]);
    }
    input.value = '';
  };

  const saveFacilityUpdate = async () => {
    if (!editingFacility) return;
    setSaveStatus('saving');
    try {
      await upsertFacility(editingFacility.id, editingFacility);
      setEditingFacility(null);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (err) {
      setSaveStatus('idle');
    }
  };

  const handleAddFacility = async () => {
    const newFac = {
      title: 'Nama Paket Baru',
      price: 'Rp 0',
      duration: 'Per Acara',
      iconName: 'Users2',
      features: ['Kapasitas 100 Orang'],
      capacity: '100 Orang',
      highlight: false,
      description: 'Deskripsi paket penggunaan gedung.',
      order: facilities.length
    };
    await upsertFacility(null, newFac);
  };

  // Announcement Handlers
  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncementText.trim()) return;
    const currentList = config?.announcements || DEFAULT_ANNOUNCEMENTS;
    const newItem = {
      id: `ann-${Date.now()}`,
      text: newAnnouncementText.trim(),
      type: newAnnouncementType,
      active: true
    };
    setConfig({
      ...config,
      announcements: [...currentList, newItem]
    });
    setNewAnnouncementText('');
  };

  const handleToggleAnnouncementActive = (id: string) => {
    const currentList = config?.announcements || DEFAULT_ANNOUNCEMENTS;
    setConfig({
      ...config,
      announcements: currentList.map((item: any) =>
        item.id === id ? { ...item, active: item.active === false ? true : false } : item
      )
    });
  };

  const handleDeleteAnnouncement = (id: string) => {
    const currentList = config?.announcements || DEFAULT_ANNOUNCEMENTS;
    setConfig({
      ...config,
      announcements: currentList.filter((item: any) => item.id !== id)
    });
  };

  const handleResetToDefaultAnnouncements = () => {
    setConfig({
      ...config,
      announcements: DEFAULT_ANNOUNCEMENTS
    });
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-white p-10 rounded-2xl border border-[#E4E4E7] max-w-lg w-full text-center">
          <div className="w-14 h-14 bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] rounded-xl flex items-center justify-center mx-auto mb-6">
            <ToggleRight className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-semibold text-[#171717] mb-3 tracking-tight">Akses Terbatas</h2>
          <p className="text-[#525252] text-sm leading-relaxed mb-6">
            Maaf, anda tidak memiliki izin untuk mengakses modul Pengaturan Gedung. 
            Modul ini hanya dapat diakses oleh Owner, Admin, atau Editor Konten.
          </p>
          <div className="p-3 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg text-xs font-medium text-[#525252]">
            Level akses Anda: {
              userRole === 'owner' ? 'System Owner' :
              userRole === 'admin' ? 'Administrator' :
              userRole === 'bendahara' ? 'Bendahara Gedung Serbaguna' :
              userRole === 'finance' ? 'Administrasi Keuangan' :
              userRole === 'editor' ? 'Editor Konten' : userRole
            }
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#171717] tracking-tight">Pengaturan Konten Publik</h2>
          <p className="text-[#737373] text-sm mt-0.5">Kelola informasi yang tampil pada halaman depan website.</p>
        </div>
        <button 
          onClick={handleSave}
          className="bg-[#1E40AF] text-white px-5 py-2.5 rounded-lg font-medium text-xs flex items-center gap-2 hover:bg-[#1D3A8A] transition-colors cursor-pointer"
        >
          {saveStatus === 'saving' ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : saveStatus === 'success' ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {saveStatus === 'saving' ? 'Menyimpan...' : saveStatus === 'success' ? 'Tersimpan' : 'Update Tampilan Publik'}
        </button>
      </div>

      {/* Checklist Kelengkapan Portal Publik */}
      {(() => {
        const checklist = [
          {
            label: config?.contactPhone?.trim() && !config?.contactEmail?.trim()
              ? 'Email Resmi (WA OK)'
              : 'Kontak WA & Email Resmi',
            ok: Boolean(config?.contactPhone?.trim() && config?.contactEmail?.trim()),
          },
          {
            label: 'Rekening Resmi Transfer Sewa',
            ok: Boolean(config?.bankAccountNumber?.trim()),
          },
          {
            label: 'Daftar Paket & Tarif',
            ok: facilities.length > 0,
          },
          {
            label: 'Foto Asli Galeri',
            ok: Array.isArray(config?.galleryImages) && config.galleryImages.length > 0,
          },
          {
            label: 'Target Pembangunan',
            ok: Boolean(config?.devGoalTitle?.trim() && Number(config?.devGoalTargetAmount) > 0),
          },
        ];
        const doneCount = checklist.filter((c) => c.ok).length;
        return (
          <div className="bg-white p-5 rounded-xl border border-[#E4E4E7]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h3 className="text-sm font-semibold text-[#171717]">Checklist Kelengkapan Portal</h3>
                <p className="text-xs text-[#737373]">
                  Bagian yang belum diisi akan otomatis disembunyikan dari halaman publik (tanpa data dummy).
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold border ${
                  doneCount === checklist.length
                    ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                    : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                }`}
              >
                {doneCount}/{checklist.length} lengkap
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {checklist.map((item) => (
                <div
                  key={item.label}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                    item.ok
                      ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                      : 'bg-[#FAFAFA] text-[#737373] border-[#E4E4E7]'
                  }`}
                >
                  {item.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  )}
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* PENGATURAN HERO SECTION (BANNER BERANDA) */}
        <HeroSettingsCard
          config={config}
          setConfig={setConfig}
          onErrorAlert={(title, message) => setConfirmConfig({ isOpen: true, title, message, onConfirm: () => {}, type: 'danger', isAlert: true })}
        />

        {/* Status Ketersediaan (Peningkatan) */}
        <div className="bg-white p-6 rounded-xl border border-[#E4E4E7]">
          <div className="flex items-center gap-3 mb-6">
            <ToggleRight className="w-5 h-5 text-[#1E40AF]" />
            <h3 className="font-semibold text-[#171717] leading-none">Status Operasional Gedung</h3>
          </div>
          
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-[#737373] mb-3 flex items-center justify-between">
                <span>Mode Kontrol</span>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${config?.manualStatus === 'maintenance' ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]' : 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'}`}>
                  {config?.manualStatus === 'maintenance' ? 'Gedung Tutup / Renovasi' : 'Otomatis: Berdasarkan Booking'}
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setConfig({...config, manualStatus: 'auto', isAvailable: true})}
                  className={`p-4 rounded-xl border transition-colors flex flex-col items-center gap-2 cursor-pointer ${config?.manualStatus !== 'maintenance' ? 'border-[#1E40AF] bg-[#EFF6FF]' : 'border-[#E4E4E7] bg-white hover:bg-[#FAFAFA]'}`}
                >
                  <ToggleRight className={`w-5 h-5 ${config?.manualStatus !== 'maintenance' ? 'text-[#1E40AF]' : 'text-[#A1A1AA]'}`} />
                  <span className="text-xs font-medium text-[#171717]">Otomatis / Normal</span>
                </button>
                
                <button 
                  onClick={() => setConfig({...config, manualStatus: 'maintenance', isAvailable: false})}
                  className={`p-4 rounded-xl border transition-colors flex flex-col items-center gap-2 cursor-pointer ${config?.manualStatus === 'maintenance' ? 'border-[#D97706] bg-[#FFFBEB]' : 'border-[#E4E4E7] bg-white hover:bg-[#FAFAFA]'}`}
                >
                  <AlertCircle className={`w-5 h-5 ${config?.manualStatus === 'maintenance' ? 'text-[#B45309]' : 'text-[#A1A1AA]'}`} />
                  <span className="text-xs font-medium text-[#171717]">Gedung Tutup / Renovasi</span>
                </button>
              </div>
            </div>

            {config?.manualStatus === 'maintenance' ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 bg-amber-50 rounded-2xl border border-amber-100"
              >
                <label className="block text-xs font-bold text-amber-900 mb-2">Alasan / Catatan Publik</label>
                <input 
                  type="text"
                  placeholder="Contoh: Pembersihan Gedung Mingguan"
                  value={config?.manualStatusNote || ''}
                  onChange={(e) => setConfig({ ...config, manualStatusNote: e.target.value })}
                  className="w-full bg-white border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-amber-200 outline-none transition-all shadow-sm"
                />
              </motion.div>
            ) : (
              <div className="p-5 bg-blue-50 rounded-2xl border border-blue-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-primary">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-blue-900">Sistem Berjalan Otomatis</p>
                    <p className="text-[10px] text-blue-700 opacity-70">Status "Tersedia" akan berubah otomatis jika ada booking yang disetujui (Approved) sesuai tanggal hari ini.</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mode Pengembangan / Pemeliharaan Website */}
          <div className="mt-6 pt-6 border-t border-[#E4E4E7] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#171717]">Mode Pengembangan Web</h4>
                <p className="text-[11px] text-[#737373]">
                  Saat aktif, pengunjung melihat halaman info pengembangan. Admin tetap bisa akses <code className="font-mono">/login</code> &amp; <code className="font-mono">/admin</code>.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(config?.webMaintenanceMode)}
                aria-label="Aktifkan mode pengembangan web"
                onClick={() =>
                  setConfig({ ...config, webMaintenanceMode: !config?.webMaintenanceMode })
                }
                className={`w-12 h-7 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                  config?.webMaintenanceMode ? 'bg-[#D97706]' : 'bg-[#D4D4D8]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
                    config?.webMaintenanceMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {config?.webMaintenanceMode && (
              <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-3">
                <div>
                  <label htmlFor="web-maint-title" className="block text-[11px] font-bold text-[#92400E] mb-1">
                    Judul Informasi
                  </label>
                  <input
                    id="web-maint-title"
                    type="text"
                    value={config?.webMaintenanceTitle ?? ''}
                    onChange={(e) => setConfig({ ...config, webMaintenanceTitle: e.target.value })}
                    placeholder="Website Sedang Dalam Pengembangan"
                    className="w-full bg-white border border-[#FCD34D] rounded-lg px-3 py-2 text-xs font-medium text-[#171717] outline-none focus:border-[#D97706]"
                  />
                </div>
                <div>
                  <label htmlFor="web-maint-msg" className="block text-[11px] font-bold text-[#92400E] mb-1">
                    Pesan untuk Pengunjung
                  </label>
                  <textarea
                    id="web-maint-msg"
                    rows={2}
                    value={config?.webMaintenanceMessage ?? ''}
                    onChange={(e) => setConfig({ ...config, webMaintenanceMessage: e.target.value })}
                    placeholder="Portal sedang dalam pembaruan sistem. Hubungi pengurus via WhatsApp untuk info jadwal..."
                    className="w-full bg-white border border-[#FCD34D] rounded-lg px-3 py-2 text-xs text-[#171717] outline-none focus:border-[#D97706] resize-none"
                  />
                </div>
                <div>
                  <label htmlFor="web-maint-eta" className="block text-[11px] font-bold text-[#92400E] mb-1">
                    Perkiraan Selesai (Opsional)
                  </label>
                  <input
                    id="web-maint-eta"
                    type="text"
                    value={config?.webMaintenanceEta ?? ''}
                    onChange={(e) => setConfig({ ...config, webMaintenanceEta: e.target.value })}
                    placeholder="Contoh: Hari ini pukul 21.00 WITA"
                    className="w-full bg-white border border-[#FCD34D] rounded-lg px-3 py-2 text-xs text-[#171717] outline-none focus:border-[#D97706]"
                  />
                </div>
                <p className="text-[11px] text-[#B45309]">
                  Klik tombol <strong>Update Tampilan Publik</strong> di atas untuk menerapkan perubahan.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Transparency Data */}
        <div className="bg-white p-5 sm:p-6 rounded-xl border border-[#E4E4E7]">
          <div className="flex items-center gap-3 mb-8">
            <AlertCircle className="w-6 h-6 text-primary" />
            <h3 className="font-bold text-gray-900">Data Transparansi (Public Counter)</h3>
          </div>
          
          <div className="grid gap-6">
            <div className={!canEditFinancials ? 'opacity-60 cursor-not-allowed' : ''}>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                Tabungan Gedung ({Math.round((config?.devFundRate ?? 0.2) * 100)}%)
              </label>
              <div className="relative">
                <input 
                  type="text" 
                  value={config?.devFund || ''}
                  onChange={(e) => canEditFinancials && setConfig({...config, devFund: e.target.value})}
                  readOnly={!canEditFinancials}
                  className={`w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 font-bold text-gray-900 outline-none focus:border-primary transition-colors text-sm ${!canEditFinancials ? 'cursor-not-allowed' : ''}`}
                />
                <Edit3 className="absolute right-4 top-3.5 w-4 h-4 text-gray-300" />
              </div>
              {!canEditFinancials && <p className="text-[10px] text-red-400 font-bold mt-1">Hanya Owner/Admin yang dapat mengubah angka ini</p>}
            </div>
            <div className={!canEditFinancials ? 'opacity-60 cursor-not-allowed' : ''}>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Biaya Operasional (Bulan Ini)</label>
              <div className="relative">
                <input 
                  type="text" 
                  value={config?.opsFund || ''}
                  onChange={(e) => canEditFinancials && setConfig({...config, opsFund: e.target.value})}
                  readOnly={!canEditFinancials}
                  className={`w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 font-bold text-gray-900 outline-none focus:border-primary transition-colors text-sm ${!canEditFinancials ? 'cursor-not-allowed' : ''}`}
                />
                <Edit3 className="absolute right-4 top-3.5 w-4 h-4 text-gray-300" />
              </div>
              {!canEditFinancials && <p className="text-[10px] text-red-400 font-bold mt-1">Hanya Owner/Admin yang dapat mengubah angka ini</p>}
            </div>
          </div>
        </div>

        {/* Info Warga / Announcement Ticker Manager */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-[#E4E4E7]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-[#E4E4E7]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-[#171717] leading-tight">Pengumuman Berjalan (Info Warga)</h3>
                <p className="text-xs text-[#737373] mt-0.5">Kelola pesan teks berputar yang tampil di baris teratas website publik.</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setConfig({
                  ...config,
                  showAnnouncementTicker: config?.showAnnouncementTicker === false ? true : false
                })}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors border cursor-pointer ${
                  config?.showAnnouncementTicker !== false
                    ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                    : 'bg-[#F4F4F5] text-[#525252] border-[#E4E4E7]'
                }`}
              >
                {config?.showAnnouncementTicker !== false ? (
                  <>
                    <ToggleRight className="w-4 h-4 text-[#16A34A]" />
                    <span>Status: Aktif Tayang</span>
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-4 h-4 text-[#737373]" />
                    <span>Status: Disembunyikan</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetToDefaultAnnouncements}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-[#171717] bg-[#FAFAFA] hover:bg-[#F4F4F5] border border-[#E4E4E7] transition-colors cursor-pointer"
                title="Muat teks default awal"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
            </div>
          </div>

          {/* Form Tambah Pengumuman */}
          <form onSubmit={handleAddAnnouncement} className="mb-6 p-4 sm:p-5 bg-[#FAFAFA] rounded-xl border border-[#E4E4E7] space-y-4">
            <div className="text-xs font-semibold text-[#171717] flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-[#1E40AF]" /> Tambah Pengumuman Baru
            </div>
            
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Ketik isi pengumuman untuk warga (contoh: Kerja bakti hari Minggu jam 07.00...)"
                  value={newAnnouncementText}
                  onChange={(e) => setNewAnnouncementText(e.target.value)}
                  className="w-full bg-white border border-[#E4E4E7] rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#171717] placeholder:text-[#737373] outline-none focus:border-[#1E40AF] transition-colors"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={newAnnouncementType}
                  onChange={(e: any) => setNewAnnouncementType(e.target.value)}
                  className="bg-white border border-[#E4E4E7] rounded-lg px-3 py-2.5 text-xs font-medium text-[#171717] outline-none focus:border-[#1E40AF] transition-colors"
                >
                  <option value="info">Tipe: Informasi (Normal)</option>
                  <option value="warning">Tipe: Perhatian / Penting</option>
                  <option value="success">Tipe: Sukses / Agenda</option>
                </select>

                <button
                  type="submit"
                  disabled={!newAnnouncementText.trim()}
                  className="px-4 py-2.5 bg-[#1E40AF] text-white rounded-lg text-xs font-medium hover:bg-[#1D3A8A] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>
          </form>

          {/* Daftar Pengumuman Saat Ini */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-[#737373] mb-2">
              Daftar Pesan Berputar (<span className="font-mono tabular-nums">{((config?.announcements || DEFAULT_ANNOUNCEMENTS) as any[]).length}</span> Pesan)
            </label>

            {((config?.announcements || DEFAULT_ANNOUNCEMENTS) as any[]).length === 0 ? (
              <div className="p-8 text-center bg-[#FAFAFA] rounded-xl border border-dashed border-[#E4E4E7] text-[#737373] text-xs">
                Belum ada pengumuman. Ketik di atas atau klik "Reset Default" untuk memuat contoh pengumuman.
              </div>
            ) : (
              ((config?.announcements || DEFAULT_ANNOUNCEMENTS) as any[]).map((ann: any, index: number) => {
                const isActive = ann.active !== false;
                return (
                  <div 
                    key={ann.id || index}
                    className={`p-3.5 rounded-xl border transition-colors flex items-start sm:items-center justify-between gap-3 ${
                      isActive 
                        ? 'bg-white border-[#E4E4E7] hover:border-[#D4D4D8]' 
                        : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-60'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                      <span className="w-6 h-6 rounded-full bg-[#F4F4F5] text-[#525252] font-mono tabular-nums font-semibold text-[11px] flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>

                      <span className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                        ann.type === 'warning' ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]' :
                        ann.type === 'success' ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]' :
                        'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]'
                      }`}>
                        {ann.type === 'warning' ? 'Perhatian' : ann.type === 'success' ? 'Agenda' : 'Info'}
                      </span>

                      <p className={`text-xs sm:text-sm font-medium ${isActive ? 'text-[#171717]' : 'text-[#737373] line-through'}`}>
                        {ann.text}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleAnnouncementActive(ann.id)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                          isActive 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' 
                            : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
                        }`}
                      >
                        {isActive ? 'Aktif' : 'Nonaktif'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncement(ann.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                        title="Hapus pengumuman ini"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Facilities Editor */}
        <div className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-xl border border-[#E4E4E7]">
          <div className="flex items-center justify-between mb-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <Settings2 className="w-6 h-6 text-primary" />
              <h3 className="font-bold text-gray-900">Kelola Fasilitas &amp; Tarif</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                Tersimpan otomatis
              </span>
            </div>
            <button 
              onClick={handleAddFacility}
              className="flex items-center gap-2 text-primary font-bold text-sm bg-blue-50 px-4 py-2 rounded-xl hover:bg-blue-100 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Tambah Paket
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-50 text-[10px] uppercase font-bold text-gray-400 tracking-widest">
                  <th className="pb-4 px-2">Visual</th>
                  <th className="pb-4 px-2">Nama Fasilitas/Paket</th>
                  <th className="pb-4 px-2">Tarif Publik</th>
                  <th className="pb-4 px-2">Durasi</th>
                  <th className="pb-4 px-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {facilities.map((fac) => (
                  <tr key={fac.id} className="group hover:bg-gray-50/50 transition-colors">
                    <td className="py-6 px-2">
                       <div className="relative w-12 h-12 rounded-xl bg-gray-100 overflow-hidden group/img">
                         {fac.imageUrl ? (
                           <img src={fac.imageUrl} alt={fac.title} className="w-full h-full object-cover" />
                         ) : (
                           <div className="w-full h-full flex items-center justify-center">
                             <ImageIcon className="w-5 h-5 text-gray-300" />
                           </div>
                         )}
                         <label className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                            <Upload className="w-4 h-4 text-white" />
                            <input 
                              type="file" 
                              className="hidden" 
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleImageUpload(fac.id, file);
                              }}
                            />
                         </label>
                         {isUploading === fac.id && (
                           <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                             <span className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                           </div>
                         )}
                       </div>
                    </td>
                    <td className="py-5 px-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#171717] text-sm">{fac.title}</span>
                        {fac.highlight && <div className="px-2 py-0.5 bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] text-[11px] font-medium rounded-md">Terfavorit</div>}
                      </div>
                    </td>
                    <td className="py-5 px-2">
                      <span className="font-mono tabular-nums font-semibold text-[#171717] text-sm block">{fac.price}</span>
                      {fac.publicPrice && (
                        <span className="text-[11px] font-mono text-[#737373] block mt-0.5">Umum: {fac.publicPrice}</span>
                      )}
                    </td>
                    <td className="py-5 px-2">
                      <span className="text-xs text-[#737373]">{fac.duration}</span>
                    </td>
                    <td className="py-5 px-2 text-right">
                      <div className="flex justify-end gap-2 px-2">
                        <button 
                          onClick={() => setEditingFacility(fac)}
                          className="px-3.5 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs font-medium text-[#171717] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                        >
                          Atur Detail
                        </button>
                        <button 
                          onClick={() => handleDeleteFacility(fac.id, fac.title)}
                          className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pengaturan Kontak Resmi & Target Pembangunan Gedung */}
        <ContactAndGoalSettingsCard
          config={config}
          setConfig={setConfig}
          canEditFinancials={canEditFinancials}
        />

        {/* Template Deskripsi Item Kuitansi & Kontrak PDF */}
        <ReceiptTemplateSettingsCard
          config={config}
          setConfig={setConfig}
          onSave={handleSave}
          saveStatus={saveStatus}
        />

        {/* Kelola Galeri Foto & Kategori */}
        <GallerySettingsCard
          config={config}
          setConfig={setConfig}
          onErrorAlert={(title, message) => setConfirmConfig({ isOpen: true, title, message, onConfirm: () => {}, type: 'danger', isAlert: true })}
        />

        {/* Moderasi Ulasan & Testimoni Warga (Wall of Love) */}
        <FeedbackModerationCard />

        {/* WhatsApp Gateway Integration */}
        <div className="lg:col-span-2">
          <WhatsAppGatewaySettingsCard />
        </div>
      </div>

      {/* Professional Facility Editing Modal */}
      <FacilityEditModal
        editingFacility={editingFacility}
        onClose={() => setEditingFacility(null)}
        onUpdateField={handleUpdateEditing}
        onToggleFeature={handleToggleFeature}
        onAddCustomFeature={handleAddCustomFeature}
        onSave={saveFacilityUpdate}
        saveStatus={saveStatus}
      />

      <ConfirmModal 
        isOpen={confirmConfig.isOpen}
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
        type={confirmConfig.type}
        isAlert={confirmConfig.isAlert}
      />

      {/* Sticky Floating Save Bar — always visible whenever config has unsaved changes */}
      <AnimatePresence>
        {(hasUnsavedChanges || saveStatus === 'saving' || saveStatus === 'success') && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-3 right-3 lg:left-72 lg:right-8 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-6 z-40"
          >
            <div className="max-w-3xl mx-auto bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
                {saveStatus === 'success' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Semua perubahan berhasil disimpan ke website.</span>
                  </>
                ) : (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0 animate-pulse" />
                    <span>Ada perubahan pengaturan yang belum disimpan</span>
                  </>
                )}
              </div>
              {saveStatus !== 'success' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => storeConfig && setConfig(storeConfig)}
                    disabled={saveStatus === 'saving'}
                    className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saveStatus === 'saving'}
                    className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {saveStatus === 'saving' ? (
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{saveStatus === 'saving' ? 'Menyimpan...' : 'Simpan Semua'}</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal 
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDeleteFacility}
        title="Hapus Paket Fasilitas?"
        message={`Apakah Anda yakin ingin menghapus paket "${confirmModal.facilityTitle}"? Paket ini tidak akan muncul lagi di halaman depan.`}
      />
    </div>
  );
}
