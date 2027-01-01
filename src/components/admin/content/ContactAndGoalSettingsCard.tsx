import React from 'react';
import { Phone, Mail, Clock, MapPin, Target, Landmark } from 'lucide-react';
import { DEFAULT_ADMIN_WA_PHONE } from '../../../lib/whatsapp';
import { DEFAULT_CONTACT_EMAIL } from '../../../lib/brand';

interface ContactAndGoalSettingsCardProps {
  config: any;
  setConfig: React.Dispatch<React.SetStateAction<any>>;
  canEditFinancials?: boolean;
}

export default function ContactAndGoalSettingsCard({
  config,
  setConfig,
  canEditFinancials = true
}: ContactAndGoalSettingsCardProps) {
  return (
    <div className="lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* 1. Pengaturan Kontak Resmi & Jam Operasional */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 leading-tight">Kontak Resmi & Lokasi Gedung</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Nomor WhatsApp, email, dan alamat yang tampil di halaman kontak, footer, serta tombol konfirmasi booking.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
                Nomor WhatsApp Admin Resmi
              </label>
              <input
                type="text"
                value={config?.contactPhone ?? ''}
                onChange={(e) => setConfig({ ...config, contactPhone: e.target.value })}
                placeholder={DEFAULT_ADMIN_WA_PHONE}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
                Email Layanan Resmi
              </label>
              <input
                type="email"
                value={config?.contactEmail ?? ''}
                onChange={(e) => setConfig({ ...config, contactEmail: e.target.value })}
                placeholder={DEFAULT_CONTACT_EMAIL}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
              />
              {!config?.contactEmail?.trim() && (
                <p className="text-[10px] text-amber-700 mt-1">
                  Belum disimpan di database (sementara memakai default).
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Jam Operasional Layanan
            </label>
            <input
              type="text"
              value={config?.contactHours ?? 'Setiap Hari, 08:00 - 22:00 WITA'}
              onChange={(e) => setConfig({ ...config, contactHours: e.target.value })}
              placeholder="Setiap Hari, 08:00 - 22:00 WITA"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Alamat Lengkap Gedung
            </label>
            <input
              type="text"
              value={config?.contactAddress ?? 'Komplek Huntap Tondo 2, Kel. Tondo, Kec. Mantikulore, Kota Palu'}
              onChange={(e) => setConfig({ ...config, contactAddress: e.target.value })}
              placeholder="Komplek Huntap Tondo 2, Kel. Tondo..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Tautan Google Maps
            </label>
            <input
              type="url"
              value={config?.contactMapsUrl ?? 'https://maps.app.goo.gl/Zrm7XZ8GyRvqHK9o8'}
              onChange={(e) => setConfig({ ...config, contactMapsUrl: e.target.value })}
              placeholder="https://maps.app.goo.gl/..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-gray-700 focus:bg-white focus:border-primary outline-none transition-all"
            />
          </div>

          <div className="pt-4 border-t border-gray-100 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
              <Landmark className="w-4 h-4 text-primary" />
              <span>Rekening Resmi Transfer Sewa</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
                  Nama Bank
                </label>
                <input
                  type="text"
                  value={config?.bankName ?? ''}
                  onChange={(e) => {
                    const bankName = e.target.value;
                    const info = config?.bankAccountNumber
                      ? `${bankName || 'Bank'} ${config.bankAccountNumber}${config?.bankAccountName ? ` a.n. ${config.bankAccountName}` : ''}`
                      : '';
                    setConfig({ ...config, bankName, bankAccountInfo: info });
                  }}
                  placeholder="Contoh: Bank Syariah Indonesia (BSI)"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
                  Nomor Rekening
                </label>
                <input
                  type="text"
                  value={config?.bankAccountNumber ?? ''}
                  onChange={(e) => {
                    const bankAccountNumber = e.target.value;
                    const info = bankAccountNumber
                      ? `${config?.bankName || 'Bank'} ${bankAccountNumber}${config?.bankAccountName ? ` a.n. ${config.bankAccountName}` : ''}`
                      : '';
                    setConfig({ ...config, bankAccountNumber, bankAccountInfo: info });
                  }}
                  placeholder="Masukkan nomor rekening resmi"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
                Atas Nama Rekening
              </label>
              <input
                type="text"
                value={config?.bankAccountName ?? ''}
                onChange={(e) => {
                  const bankAccountName = e.target.value;
                  const info = config?.bankAccountNumber
                    ? `${config?.bankName || 'Bank'} ${config.bankAccountNumber}${bankAccountName ? ` a.n. ${bankAccountName}` : ''}`
                    : '';
                  setConfig({ ...config, bankAccountName, bankAccountInfo: info });
                }}
                placeholder="Contoh: Kas Gedung Serbaguna Huntap Tondo 2"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Target Pembangunan Gedung (Visual Goal Tracker di Dashboard Transparansi) */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 leading-tight">Target Pembangunan & Pengadaan Fasilitas</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Tampilkan progres pengumpulan Dana Pembangunan gedung untuk target fasilitas berikutnya secara transparan kepada warga.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Nama Target Pembangunan / Pengadaan Saat Ini
            </label>
            <input
              type="text"
              value={config?.devGoalTitle ?? ''}
              onChange={(e) => setConfig({ ...config, devGoalTitle: e.target.value })}
              placeholder="Contoh: Pengadaan 2 Unit AC Standing & Renovasi Plafon"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
            />
            {!config?.devGoalTitle?.trim() && (
              <p className="text-[10px] text-amber-700 mt-1">
                Belum diisi — wajib diisi bersama Target Dana agar tampil di web &amp; checklist lengkap.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
                Target Dana Dibutuhkan (Rp)
              </label>
              <input
                type="number"
                value={Number(config?.devGoalTargetAmount) > 0 ? config.devGoalTargetAmount : ''}
                onChange={(e) => canEditFinancials && setConfig({ ...config, devGoalTargetAmount: e.target.value === '' ? 0 : Number(e.target.value) })}
                readOnly={!canEditFinancials}
                placeholder="Contoh: 15000000"
                className={`w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all ${!canEditFinancials ? 'opacity-60 cursor-not-allowed' : ''}`}
              />
              {!(Number(config?.devGoalTargetAmount) > 0) && canEditFinancials && (
                <p className="text-[10px] text-amber-700 mt-1">
                  Belum diisi — masukkan nominal lebih dari 0 lalu klik Simpan Semua.
                </p>
              )}
              {!canEditFinancials && (
                <p className="text-[10px] text-red-400 font-bold mt-1">Hanya Owner/Admin/Bendahara yang dapat mengubah nominal target</p>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
                Label Tahapan / Prioritas
              </label>
              <input
                type="text"
                value={config?.devGoalBadge ?? ''}
                onChange={(e) => setConfig({ ...config, devGoalBadge: e.target.value })}
                placeholder="Contoh: Prioritas Musyawarah Warga Huntap Tondo 2"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Deskripsi Manfaat bagi Warga
            </label>
            <textarea
              rows={3}
              value={config?.devGoalDescription ?? ''}
              onChange={(e) => setConfig({ ...config, devGoalDescription: e.target.value })}
              placeholder={`Contoh: Tabungan Gedung (${Math.round((config?.devFundRate ?? 0.2) * 100)}% dari setiap sewa gedung) disimpan khusus untuk peningkatan fasilitas aula.`}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs font-medium text-gray-700 focus:bg-white focus:border-primary outline-none transition-all resize-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
