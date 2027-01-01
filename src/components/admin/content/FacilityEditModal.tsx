import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Settings2,
  X,
  Plus,
  CheckCircle2,
  Save,
  Sparkles,
  Users2,
  HeartHandshake,
  Dumbbell,
  Building2,
  PartyPopper,
  Calendar,
  Music,
  Utensils,
  Heart,
  Upload,
  Trash2,
  Loader2,
  Check,
  Clock,
  Eye,
} from 'lucide-react';
import { formatRupiahInput } from '../../../lib/financeUtils';
import { uploadToCloudinary } from '../../../lib/cloudinary';

export const FACILITY_ICON_MAP: Record<string, any> = {
  Users2,
  HeartHandshake,
  Sparkles,
  Dumbbell,
  Building2,
  Building: Building2,
  PartyPopper,
  Calendar,
  Music,
  Utensils,
  Heart,
};

export const DEFAULT_FACILITY_ICONS = [
  { name: 'Users2', label: 'Komunitas & Rapat' },
  { name: 'HeartHandshake', label: 'Acara Keluarga' },
  { name: 'Sparkles', label: 'Resepsi & Kegiatan Besar' },
  { name: 'Dumbbell', label: 'Olahraga & Senam' },
  { name: 'PartyPopper', label: 'Syukuran & Perayaan' },
  { name: 'Music', label: 'Seni & Hiburan' },
  { name: 'Utensils', label: 'Kuliner / Ramah Tamah' },
  { name: 'Calendar', label: 'Agenda / Pelatihan' },
  { name: 'Heart', label: 'Sosial & Keagamaan' },
  { name: 'Building2', label: 'Lainnya / Umum' },
];

const PACKAGE_TEMPLATES = [
  {
    id: 'rapat',
    label: 'Rapat & Sosial',
    title: 'Paket Rapat & Sosial',
    iconName: 'Users2',
    duration: 'Per Sesi',
    capacity: '100 Orang',
    highlight: false,
    features: ['Ruang Utama', 'Kursi', 'Kipas / Ventilasi', 'Penerangan', 'Akses Toilet'],
    description: 'Cocok untuk rapat warga, arisan, yasinan, posyandu, dan sosialisasi.',
    scheduleNote: 'Durasi 4-6 jam • Maks. 22:00 WITA',
  },
  {
    id: 'keluarga',
    label: 'Acara Keluarga',
    title: 'Paket Acara Keluarga',
    iconName: 'HeartHandshake',
    duration: 'Per Acara',
    capacity: '150 Orang',
    highlight: true,
    features: ['Ruang Utama', 'Kursi', 'Meja', 'Area Persiapan / Dapur', 'Akses Toilet'],
    description: 'Pilihan utama untuk akikah, syukuran, lamaran, ulang tahun, dan pengajian.',
    scheduleNote: 'Sehari penuh (08:00-17:00 WITA)',
  },
  {
    id: 'resepsi',
    label: 'Resepsi & Besar',
    title: 'Paket Resepsi & Kegiatan Besar',
    iconName: 'Sparkles',
    duration: 'Per Hari',
    capacity: '250 Orang',
    highlight: false,
    features: ['Ruang Utama', 'Area Parkir', 'Daya Listrik Acara', 'Akses H-1 Persiapan', 'Akses Toilet'],
    description: 'Untuk resepsi pernikahan, wisuda, festival, dan acara instansi/komunitas.',
    scheduleNote: 'Full day + akses persiapan H-1',
  },
  {
    id: 'olahraga',
    label: 'Olahraga & Latihan',
    title: 'Paket Olahraga & Latihan Rutin',
    iconName: 'Dumbbell',
    duration: 'Per Sesi',
    capacity: '50 Orang',
    highlight: false,
    features: ['Lantai Aula Kosong', 'Penerangan', 'Kipas / Ventilasi', 'Akses Toilet'],
    description: 'Untuk senam warga, bulu tangkis, dan latihan seni atau sanggar.',
    scheduleNote: 'Durasi 2 jam per sesi',
  },
];

const QUICK_FEATURE_CHIPS = [
  'Ruang Utama',
  'Lantai Aula Kosong',
  'Kursi',
  'Meja',
  'Kipas / Ventilasi',
  'Penerangan',
  'Akses Toilet',
  'Area Parkir',
  'Area Persiapan / Dapur',
  'Daya Listrik Acara',
  'Akses H-1 Persiapan',
];

function formatPriceInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return `Rp ${formatRupiahInput(digits)}`;
}

interface FacilityEditModalProps {
  editingFacility: any;
  onClose: () => void;
  onUpdateField: (field: string, value: any) => void;
  onToggleFeature: (feature: string) => void;
  onAddCustomFeature: (e: React.FormEvent) => void;
  onSave: () => Promise<void>;
  saveStatus: 'idle' | 'saving' | 'success';
  iconOptions?: { name: string; label: string }[];
}

export default function FacilityEditModal({
  editingFacility,
  onClose,
  onUpdateField,
  onToggleFeature,
  onAddCustomFeature,
  onSave,
  saveStatus,
  iconOptions = DEFAULT_FACILITY_ICONS
}: FacilityEditModalProps) {
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!editingFacility) return null;

  const currentFeatures: string[] = Array.isArray(editingFacility.features) ? editingFacility.features : [];
  const PreviewIcon = FACILITY_ICON_MAP[editingFacility.iconName] || Users2;

  const applyTemplate = (tpl: typeof PACKAGE_TEMPLATES[number]) => {
    onUpdateField('title', tpl.title);
    onUpdateField('iconName', tpl.iconName);
    onUpdateField('duration', tpl.duration);
    onUpdateField('capacity', tpl.capacity);
    onUpdateField('highlight', tpl.highlight);
    onUpdateField('features', [...tpl.features]);
    onUpdateField('description', tpl.description);
    onUpdateField('scheduleNote', tpl.scheduleNote);
    // Deliberately does NOT overwrite price — rates are decided by pengurus
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploadingPhoto(true);
    try {
      const { url } = await uploadToCloudinary(file);
      onUpdateField('imageUrl', url);
    } catch (err: any) {
      setUploadError(err?.message || 'Gagal mengunggah foto paket.');
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          className="relative bg-white rounded-3xl sm:rounded-[2rem] w-full max-w-2xl shadow-2xl overflow-y-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)]"
        >
          <div className="px-5 sm:px-8 py-5 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-20 gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 bg-primary/10 text-primary rounded-2xl flex items-center justify-center shrink-0">
                <Settings2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl font-black text-gray-900 leading-tight truncate">Detail Paket Sewa</h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5 truncate">Konfigurasi Fasilitas &amp; Penawaran</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2.5 hover:bg-gray-100 rounded-2xl transition-colors shrink-0">
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="p-5 sm:p-8 space-y-6">
            {/* Quick Template Presets (never fills fake prices) */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                Isi Cepat Template Paket (tarif tetap diisi manual)
              </p>
              <div className="flex flex-wrap gap-2">
                {PACKAGE_TEMPLATES.map((tpl) => {
                  const TplIcon = FACILITY_ICON_MAP[tpl.iconName] || Users2;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-primary hover:text-primary text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      <TplIcon className="w-3.5 h-3.5" />
                      <span>{tpl.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Nama Fasilitas/Paket</label>
                <input
                  type="text"
                  value={editingFacility.title || ''}
                  onChange={(e) => onUpdateField('title', e.target.value)}
                  placeholder="Contoh: Paket Acara Keluarga"
                  className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-primary transition-all font-sans"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Pilih Icon Representatif</label>
                <select
                  value={editingFacility.iconName || 'Users2'}
                  onChange={(e) => onUpdateField('iconName', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-primary transition-all"
                >
                  {iconOptions.map(opt => (
                    <option key={opt.name} value={opt.name}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                  Tarif Utama / Warga Huntap
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editingFacility.price || ''}
                  onChange={(e) => onUpdateField('price', formatPriceInput(e.target.value))}
                  placeholder="Rp 500.000"
                  className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3 text-sm font-mono font-bold text-primary outline-none focus:bg-white focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                  Tarif Umum / Luar <span className="font-normal normal-case">(opsional)</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editingFacility.publicPrice || ''}
                  onChange={(e) => onUpdateField('publicPrice', formatPriceInput(e.target.value))}
                  placeholder="Kosongkan jika 1 tarif"
                  className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3 text-sm font-mono font-bold text-slate-700 outline-none focus:bg-white focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Satuan Durasi</label>
                <input
                  type="text"
                  placeholder="Contoh: Per Acara / Per Sesi"
                  value={editingFacility.duration || ''}
                  onChange={(e) => onUpdateField('duration', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3 text-sm font-bold text-gray-700 outline-none focus:bg-white focus:border-primary transition-all font-sans"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Estimasi Kapasitas</label>
                <input
                  type="text"
                  placeholder="Contoh: 150 Orang"
                  value={editingFacility.capacity || ''}
                  onChange={(e) => onUpdateField('capacity', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                  Catatan Jam / Syarat <span className="font-normal normal-case">(opsional)</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: 08:00-17:00 WITA • DP min. 50%"
                  value={editingFacility.scheduleNote || ''}
                  onChange={(e) => onUpdateField('scheduleNote', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium text-gray-700 outline-none focus:bg-white focus:border-primary transition-all"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => onUpdateField('highlight', !editingFacility.highlight)}
                  className={`w-full min-h-[46px] p-3 rounded-2xl border flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    editingFacility.highlight
                      ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20'
                      : 'bg-gray-50 border-gray-200/80 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {editingFacility.highlight ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span className="font-black text-xs uppercase tracking-widest">Tandai Populer</span>
                </button>
              </div>
            </div>

            {/* Facility Photo Upload (P3) */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Foto Paket <span className="font-normal normal-case">(opsional)</span>
                </p>
                {editingFacility.imageUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateField('imageUrl', '')}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                )}
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {editingFacility.imageUrl ? (
                  <img
                    src={editingFacility.imageUrl}
                    alt={editingFacility.title || 'Foto paket'}
                    className="w-full sm:w-28 h-24 sm:h-18 object-cover rounded-xl border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-full sm:w-28 h-18 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
                    <PreviewIcon className="w-6 h-6" />
                  </div>
                )}
                <label className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-primary text-xs font-bold text-slate-700 hover:text-primary transition-colors cursor-pointer">
                  {isUploadingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>{isUploadingPhoto ? 'Mengunggah foto...' : editingFacility.imageUrl ? 'Ganti Foto Paket' : 'Unggah Foto Asli Gedung'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    disabled={isUploadingPhoto}
                    className="hidden"
                  />
                </label>
              </div>
              {uploadError && <p className="text-[11px] font-semibold text-rose-600">{uploadError}</p>}
            </div>

            {/* Features with 1-click chips */}
            <div className="space-y-3">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Daftar Keunggulan/Fitur</label>
              {currentFeatures.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {currentFeatures.map((feat: string, i: number) => (
                    <div key={`${feat}-${i}`} className="bg-blue-50 text-primary px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-blue-100">
                      {feat}
                      <button
                        type="button"
                        onClick={() => onToggleFeature(feat)}
                        className="p-0.5 hover:bg-white rounded-md text-primary/50 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <p className="text-[10px] font-bold text-slate-400 mb-1.5">Tambah cepat:</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_FEATURE_CHIPS.map((chip) => {
                    const active = currentFeatures.includes(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => onToggleFeature(chip)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-primary hover:text-primary'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}{chip}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={onAddCustomFeature} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Tambah fitur lain (Contoh: Panggung, Karpet)"
                  className="flex-1 bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-2.5 text-sm font-medium outline-none focus:bg-white focus:border-primary transition-all"
                />
                <button type="submit" className="px-3.5 bg-gray-100 text-gray-700 rounded-2xl hover:bg-gray-200 transition-colors cursor-pointer">
                  <Plus className="w-5 h-5" />
                </button>
              </form>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Deskripsi Singkat (Opsional)</label>
              <textarea
                rows={2}
                value={editingFacility.description || ''}
                onChange={(e) => onUpdateField('description', e.target.value)}
                placeholder="Tuliskan penjelasan singkat paket ini..."
                className="w-full bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3 text-sm font-medium text-gray-700 outline-none focus:bg-white focus:border-primary transition-all"
              />
            </div>

            {/* Live Public Card Preview (P3) */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                <Eye className="w-3.5 h-3.5 text-primary" />
                <span>Pratinjau Tampilan di Halaman Publik</span>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4">
                <div className="w-full sm:w-28 h-24 rounded-xl overflow-hidden bg-blue-50 flex items-center justify-center shrink-0">
                  {editingFacility.imageUrl ? (
                    <img src={editingFacility.imageUrl} alt="Pratinjau" className="w-full h-full object-cover" />
                  ) : (
                    <PreviewIcon className="w-8 h-8 text-primary" strokeWidth={1.6} />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-slate-900 text-sm truncate">
                      {editingFacility.title || 'Nama Paket'}
                    </h4>
                    {editingFacility.highlight && (
                      <span className="px-2 py-0.5 rounded-md bg-primary text-white text-[10px] font-bold">
                        Terfavorit
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono font-bold text-base text-slate-900">
                      {editingFacility.price || 'Rp 0'}
                    </span>
                    <span className="text-[11px] text-slate-500">/ {editingFacility.duration || 'Per Acara'}</span>
                    {editingFacility.publicPrice && (
                      <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        Umum: {editingFacility.publicPrice}
                      </span>
                    )}
                  </div>
                  {editingFacility.scheduleNote && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span className="truncate">{editingFacility.scheduleNote}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
                    {currentFeatures.slice(0, 3).map((feat, i) => (
                      <span key={`${feat}-${i}`} className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                        <Check className="w-3 h-3 text-emerald-600" />
                        {feat}
                      </span>
                    ))}
                    {currentFeatures.length > 3 && (
                      <span className="text-[11px] text-slate-400">+{currentFeatures.length - 3} lainnya</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col-reverse sm:flex-row gap-3 sticky bottom-0 bg-white pb-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3.5 bg-gray-100 text-gray-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-200 transition-all cursor-pointer"
              >
                Batalkan
              </button>
              <button
                type="button"
                onClick={onSave}
                disabled={saveStatus === 'saving'}
                className="flex-[2] px-6 py-3.5 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-primary/20 hover:bg-blue-800 transition-all flex items-center justify-center gap-2.5 disabled:opacity-75 cursor-pointer"
              >
                {saveStatus === 'saving' ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Simpan Perubahan Paket
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
