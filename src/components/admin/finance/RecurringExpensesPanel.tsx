import React, { useState } from 'react';
import { CalendarCheck2, CheckCircle2, Clock, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { formatWitaDate, getLocalMonthKey } from '../../../lib/dateUtils';
import {
  findRecurringMatchInMonth,
  RecurringExpenseTemplate,
  resolveRecurringTemplates,
} from '../../../lib/financeUtils';

interface RecurringExpensesPanelProps {
  configRecurring: unknown;
  allTransactions: any[];
  onSaveTemplates: (templates: RecurringExpenseTemplate[]) => Promise<void>;
  onRecordRecurring: (template: RecurringExpenseTemplate, monthLabel: string) => void;
}

export default function RecurringExpensesPanel({
  configRecurring,
  allTransactions,
  onSaveTemplates,
  onRecordRecurring,
}: RecurringExpensesPanelProps) {
  const templates = resolveRecurringTemplates(configRecurring);
  const currentMonthKey = getLocalMonthKey();
  const currentMonthLabel = formatWitaDate(`${currentMonthKey}-01`, {
    month: 'long',
    year: 'numeric',
  });

  const [isExpanded, setIsExpanded] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState('listrik');

  const items = templates.map((template) => ({
    template,
    matchedTx: findRecurringMatchInMonth(template, allTransactions, currentMonthKey),
  }));
  const paidCount = items.filter((i) => !!i.matchedTx).length;

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const amount = Number(newAmount.replace(/\D/g, '')) || 0;
    if (!title || amount <= 0) return;

    const next: RecurringExpenseTemplate[] = [
      ...templates,
      {
        id: `rec_${Date.now()}`,
        title,
        category: newCategory,
        amount,
        expenseSource: 'ops',
      },
    ];
    setIsSaving(true);
    try {
      await onSaveTemplates(next);
      setNewTitle('');
      setNewAmount('');
      setIsAdding(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    setIsSaving(true);
    try {
      await onSaveTemplates(templates.filter((t) => t.id !== id));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] flex items-center justify-center shrink-0">
            <CalendarCheck2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#171717]">Pengeluaran Rutin Bulanan</h3>
            <p className="text-[11px] text-[#737373] truncate">
              {currentMonthLabel} · <span className="font-mono font-semibold text-[#171717]">{paidCount}/{items.length}</span> terbayar
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsExpanded(true);
              setIsAdding((v) => !v);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#171717] text-[11px] font-semibold flex items-center gap-1 transition-colors"
            title="Tambah template tagihan rutin"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Template</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="p-1.5 rounded-lg text-[#737373] hover:bg-[#F4F4F5] transition-colors"
            aria-label={isExpanded ? 'Sembunyikan daftar rutin' : 'Tampilkan daftar rutin'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-2">
          {isAdding && (
            <form onSubmit={handleAddTemplate} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E4E4E7] space-y-2.5 mb-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Nama tagihan (mis: WiFi Gedung)"
                  className="bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[#1E40AF]"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={newAmount}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/\D/g, '');
                    setNewAmount(clean ? clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '');
                  }}
                  placeholder="Estimasi (Rp)"
                  className="bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-mono outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="bg-white border border-[#E4E4E7] rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-[#1E40AF]"
                >
                  <option value="listrik">Listrik / Air</option>
                  <option value="kebersihan">Kebersihan & Keamanan</option>
                  <option value="perbaikan">Perbaikan</option>
                  <option value="peralatan">Peralatan</option>
                  <option value="umum">Lainnya</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsAdding(false)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#525252] hover:bg-[#E4E4E7]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-3 py-1.5 rounded-lg bg-[#1E40AF] text-white text-[11px] font-semibold hover:bg-blue-800 disabled:opacity-50"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </form>
          )}

          {items.length === 0 ? (
            <p className="text-xs text-[#737373] py-3 text-center">Belum ada template pengeluaran rutin.</p>
          ) : (
            <div className="divide-y divide-[#F4F4F5]">
              {items.map(({ template, matchedTx }) => (
                <div key={template.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {matchedTx ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-[#D97706] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold truncate ${matchedTx ? 'text-[#737373] line-through' : 'text-[#171717]'}`}>
                        {template.title}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-[#737373]">
                        {matchedTx
                          ? `Terbayar Rp ${Math.abs(Number(matchedTx.amount) || 0).toLocaleString('id-ID')}`
                          : `Est. Rp ${template.amount.toLocaleString('id-ID')}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!matchedTx ? (
                      <button
                        type="button"
                        onClick={() => onRecordRecurring(template, currentMonthLabel)}
                        className="px-2.5 py-1 rounded-md bg-[#1E40AF] hover:bg-blue-800 text-white text-[11px] font-semibold transition-colors"
                      >
                        Catat
                      </button>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] text-[10px] font-semibold">
                        Lunas
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleDeleteTemplate(template.id)}
                      className="p-1 rounded-md text-[#A1A1AA] hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                      title="Hapus template"
                      aria-label={`Hapus template ${template.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
