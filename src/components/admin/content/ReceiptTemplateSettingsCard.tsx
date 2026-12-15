import React from 'react';
import { Receipt, RotateCcw, Save, CheckCircle2, Eye, FileText, Plus, Trash2 } from 'lucide-react';
import {
  DEFAULT_RECEIPT_TEMPLATE,
  DEFAULT_CONTRACT_CLAUSES,
  resolveReceiptTemplate,
  ReceiptInventoryItemConfig,
  ContractClause,
} from '../../../services/contractService';

interface ReceiptTemplateSettingsCardProps {
  config: any;
  setConfig: React.Dispatch<React.SetStateAction<any>>;
  onSave: () => void;
  saveStatus: 'idle' | 'saving' | 'success';
}

const INVENTORY_ITEM_META: Array<{
  key: 'chair' | 'table' | 'sound' | 'stage';
  title: string;
}> = [
  { key: 'chair', title: 'Tambahan Kursi' },
  { key: 'table', title: 'Tambahan Meja' },
  { key: 'sound', title: 'Tambahan Sound System' },
  { key: 'stage', title: 'Tambahan Panggung / Pelaminan' },
];

export default function ReceiptTemplateSettingsCard({
  config,
  setConfig,
  onSave,
  saveStatus,
}: ReceiptTemplateSettingsCardProps) {
  const resolved = resolveReceiptTemplate(config);

  const previewPrimaryText = resolved.primaryItemPrefix
    ? `${resolved.primaryItemPrefix} ${resolved.defaultPackageName}`
    : resolved.defaultPackageName;

  const handleInventoryChange = (
    key: 'chair' | 'table' | 'sound' | 'stage',
    patch: Partial<ReceiptInventoryItemConfig>
  ) => {
    setConfig((prev: any) => {
      const currentItems = prev?.receiptInventoryItems || {};
      const existing = currentItems[key] || DEFAULT_RECEIPT_TEMPLATE.inventoryItems[key];
      return {
        ...prev,
        receiptInventoryItems: {
          ...currentItems,
          [key]: {
            ...existing,
            ...patch,
          },
        },
      };
    });
  };

  const handleResetDefaults = () => {
    setConfig((prev: any) => ({
      ...prev,
      receiptSectionTitle: DEFAULT_RECEIPT_TEMPLATE.sectionTitle,
      receiptDescriptionColumnHeader: DEFAULT_RECEIPT_TEMPLATE.descriptionColumnHeader,
      receiptPrimaryItemPrefix: DEFAULT_RECEIPT_TEMPLATE.primaryItemPrefix,
      receiptDefaultPackageName: DEFAULT_RECEIPT_TEMPLATE.defaultPackageName,
      receiptInventoryItems: {
        chair: { ...DEFAULT_RECEIPT_TEMPLATE.inventoryItems.chair },
        table: { ...DEFAULT_RECEIPT_TEMPLATE.inventoryItems.table },
        sound: { ...DEFAULT_RECEIPT_TEMPLATE.inventoryItems.sound },
        stage: { ...DEFAULT_RECEIPT_TEMPLATE.inventoryItems.stage },
      },
      contractClauses: DEFAULT_CONTRACT_CLAUSES.map((c) => ({ ...c })),
    }));
  };

  const editableClauses: ContractClause[] =
    Array.isArray(config?.contractClauses) && config.contractClauses.length > 0
      ? config.contractClauses
      : DEFAULT_CONTRACT_CLAUSES;

  const handleClauseChange = (idx: number, patch: Partial<ContractClause>) => {
    setConfig((prev: any) => {
      const base =
        Array.isArray(prev?.contractClauses) && prev.contractClauses.length > 0
          ? prev.contractClauses
          : DEFAULT_CONTRACT_CLAUSES.map((c) => ({ ...c }));
      const next = base.map((item: ContractClause, i: number) =>
        i === idx ? { ...item, ...patch } : item
      );
      return { ...prev, contractClauses: next };
    });
  };

  const handleAddClause = () => {
    setConfig((prev: any) => {
      const base =
        Array.isArray(prev?.contractClauses) && prev.contractClauses.length > 0
          ? prev.contractClauses
          : DEFAULT_CONTRACT_CLAUSES.map((c) => ({ ...c }));
      if (base.length >= 10) return prev;
      return {
        ...prev,
        contractClauses: [
          ...base,
          { title: `PASAL ${base.length + 1}: KETENTUAN TAMBAHAN`, desc: '' },
        ],
      };
    });
  };

  const handleDeleteClause = (idx: number) => {
    setConfig((prev: any) => {
      const base =
        Array.isArray(prev?.contractClauses) && prev.contractClauses.length > 0
          ? prev.contractClauses
          : DEFAULT_CONTRACT_CLAUSES.map((c) => ({ ...c }));
      if (base.length <= 1) return prev;
      return {
        ...prev,
        contractClauses: base.filter((_: ContractClause, i: number) => i !== idx),
      };
    });
  };

  return (
    <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-primary flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 leading-tight">
              Template Deskripsi Item Kuitansi &amp; Kontrak PDF
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Atur rincian kuitansi, label item tambahan inventaris, dan pasal Surat Perjanjian Sewa PDF.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={saveStatus === 'saving'}
            className="px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D3A8A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            {saveStatus === 'saving' ? (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : saveStatus === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>
              {saveStatus === 'saving'
                ? 'Menyimpan...'
                : saveStatus === 'success'
                ? 'Tersimpan'
                : 'Simpan Template'}
            </span>
          </button>
        </div>
      </div>

      {/* Bagian 1: Teks Utama & Header Tabel */}
      <div className="space-y-4">
        <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
          1. Teks Utama &amp; Header Tabel Kuitansi
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Judul Bagian Rincian
            </label>
            <input
              type="text"
              value={config?.receiptSectionTitle ?? DEFAULT_RECEIPT_TEMPLATE.sectionTitle}
              onChange={(e) =>
                setConfig((prev: any) => ({ ...prev, receiptSectionTitle: e.target.value }))
              }
              placeholder={DEFAULT_RECEIPT_TEMPLATE.sectionTitle}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Judul Kolom Deskripsi
            </label>
            <input
              type="text"
              value={
                config?.receiptDescriptionColumnHeader ??
                DEFAULT_RECEIPT_TEMPLATE.descriptionColumnHeader
              }
              onChange={(e) =>
                setConfig((prev: any) => ({
                  ...prev,
                  receiptDescriptionColumnHeader: e.target.value,
                }))
              }
              placeholder={DEFAULT_RECEIPT_TEMPLATE.descriptionColumnHeader}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Awalan Deskripsi Paket Utama
            </label>
            <input
              type="text"
              value={
                config?.receiptPrimaryItemPrefix ?? DEFAULT_RECEIPT_TEMPLATE.primaryItemPrefix
              }
              onChange={(e) =>
                setConfig((prev: any) => ({
                  ...prev,
                  receiptPrimaryItemPrefix: e.target.value,
                }))
              }
              placeholder="Kosongkan bila tanpa awalan"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              Kosongkan jika hanya ingin menampilkan nama paket tanpa awalan.
            </p>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">
              Nama Paket Default (Fallback)
            </label>
            <input
              type="text"
              value={
                config?.receiptDefaultPackageName ?? DEFAULT_RECEIPT_TEMPLATE.defaultPackageName
              }
              onChange={(e) =>
                setConfig((prev: any) => ({
                  ...prev,
                  receiptDefaultPackageName: e.target.value,
                }))
              }
              placeholder={DEFAULT_RECEIPT_TEMPLATE.defaultPackageName}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:bg-white focus:border-primary outline-none transition-all"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              Dipakai otomatis jika data booking tidak memilih nama paket.
            </p>
          </div>
        </div>
      </div>

      {/* Bagian 2: Label & Harga Satuan Item Tambahan Inventaris */}
      <div className="space-y-4 pt-4 border-t border-gray-100">
        <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
          2. Label &amp; Harga Satuan Item Tambahan Inventaris
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INVENTORY_ITEM_META.map(({ key, title }) => {
            const rawItem = config?.receiptInventoryItems?.[key];
            const fallback = DEFAULT_RECEIPT_TEMPLATE.inventoryItems[key];
            const labelValue = rawItem?.label ?? fallback.label;
            const unitPriceValue = rawItem?.unitPrice ?? fallback.unitPrice;

            return (
              <div
                key={key}
                className="p-4 rounded-2xl bg-gray-50/80 border border-gray-200/80 space-y-3"
              >
                <span className="block text-xs font-bold text-gray-800">{title}</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Deskripsi Item
                    </label>
                    <input
                      type="text"
                      value={labelValue}
                      onChange={(e) => handleInventoryChange(key, { label: e.target.value })}
                      placeholder={fallback.label}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:border-primary outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Harga Satuan (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={unitPriceValue}
                      onChange={(e) => {
                        const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
                        handleInventoryChange(key, { unitPrice: val });
                      }}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-mono font-semibold text-gray-800 focus:border-primary outline-none transition-all"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bagian 3: Pratinjau Langsung */}
      <div className="space-y-3 pt-4 border-t border-gray-100">
        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
          <Eye className="w-4 h-4 text-[#1E40AF]" />
          <span>Pratinjau Tampilan di Kuitansi PDF</span>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-gray-200 space-y-2.5 overflow-x-auto">
          <p className="text-[11px] font-bold tracking-wide text-[#1E40AF]">
            {resolved.sectionTitle}
          </p>
          <div className="min-w-[460px] rounded-lg overflow-hidden border border-gray-300 bg-white">
            <div className="grid grid-cols-12 bg-[#1E40AF] text-white text-[11px] font-bold">
              <div className="col-span-6 px-3 py-2 text-center border-r border-blue-700">
                {resolved.descriptionColumnHeader}
              </div>
              <div className="col-span-2 px-2 py-2 text-center border-r border-blue-700">
                Volume
              </div>
              <div className="col-span-2 px-2 py-2 text-center border-r border-blue-700">
                Harga Satuan
              </div>
              <div className="col-span-2 px-2 py-2 text-center">Total Subharga</div>
            </div>
            <div className="grid grid-cols-12 text-xs text-gray-800 border-t border-gray-200">
              <div className="col-span-6 px-3 py-2.5 border-r border-gray-200">
                {previewPrimaryText}
              </div>
              <div className="col-span-2 px-2 py-2.5 text-center border-r border-gray-200">
                1 Paket
              </div>
              <div className="col-span-2 px-2 py-2.5 text-right font-mono border-r border-gray-200">
                Rp 1.500.000
              </div>
              <div className="col-span-2 px-2 py-2.5 text-right font-mono">
                Rp 1.500.000
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bagian 4: Editor Pasal Surat Perjanjian Sewa PDF */}
      <div className="space-y-4 pt-4 border-t border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#1E40AF]" />
              <span>4. Pasal-Pasal Surat Perjanjian Sewa PDF</span>
            </h4>
            <p className="text-[11px] text-gray-500 mt-1">
              Berlaku seragam pada halaman tanda tangan digital penyewa &amp; dokumen PDF kontrak (maksimal 10 pasal). Gunakan{' '}
              <code className="px-1.5 py-0.5 rounded bg-gray-100 font-mono text-[10px] text-[#1E40AF]">
                {'{{NOMINAL}}'}
              </code>{' '}
              untuk menampilkan nominal biaya sewa otomatis.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddClause}
            disabled={editableClauses.length >= 10}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1E40AF] border border-blue-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Pasal Baru</span>
          </button>
        </div>

        <div className="space-y-3">
          {editableClauses.map((clause, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-gray-50/80 border border-gray-200/80 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#1E40AF]">Pasal {idx + 1}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteClause(idx)}
                  disabled={editableClauses.length <= 1}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  title="Hapus Pasal Ini"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Judul Pasal
                </label>
                <input
                  type="text"
                  value={clause.title}
                  onChange={(e) => handleClauseChange(idx, { title: e.target.value })}
                  placeholder={`PASAL ${idx + 1}: JUDUL PASAL`}
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold text-gray-800 focus:border-primary outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Isi Ketentuan Pasal
                </label>
                <textarea
                  rows={3}
                  value={clause.desc}
                  onChange={(e) => handleClauseChange(idx, { desc: e.target.value })}
                  placeholder="Tuliskan isi ketentuan pasal..."
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 leading-relaxed focus:border-primary outline-none transition-all resize-y"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
