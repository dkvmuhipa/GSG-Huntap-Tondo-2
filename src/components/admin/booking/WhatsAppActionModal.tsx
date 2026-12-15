import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Send, 
  Copy, 
  Check, 
  X, 
  CheckCircle2, 
  Clock, 
  Receipt, 
  User, 
  Calendar,
  Bell,
  Zap,
  Loader2,
  ExternalLink,
  AlertCircle,
  PenTool,
  RotateCcw
} from 'lucide-react';
import { 
  createWhatsAppUrl, 
  generateBookingApprovalMessage, 
  generatePaymentReminderMessage, 
  generatePaymentReceiptMessage,
  generateHMinus1ReminderMessage,
  getContractSignUrl,
  generateContractSignMessage
} from '../../../lib/whatsapp';
import { ensureBookingSignToken, resetTenantContractSignature } from '../../../lib/db';
import { sendAutomatedWhatsAppMessage } from '../../../services/whatsappGatewayService';

export type TemplateType = 'approval' | 'reminder' | 'receipt' | 'hminus1' | 'contractSign';

interface WhatsAppActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: any;
  config?: any;
  initialTemplate?: TemplateType;
}

export default function WhatsAppActionModal({
  isOpen,
  onClose,
  booking,
  config,
  initialTemplate
}: WhatsAppActionModalProps) {
  const [activeTemplate, setActiveTemplate] = useState<TemplateType>('approval');
  const [customMessage, setCustomMessage] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isSendingViaApi, setIsSendingViaApi] = useState(false);
  const [apiFeedback, setApiFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [signUrl, setSignUrl] = useState('');
  const [isPreparingSignLink, setIsPreparingSignLink] = useState(false);
  const [isResettingSign, setIsResettingSign] = useState(false);
  const [isLinkCopied, setIsLinkCopied] = useState(false);

  const prepareContractSignMessage = async (forceReset = false) => {
    if (!booking?.id) return;
    if (forceReset) {
      setIsResettingSign(true);
    } else {
      setIsPreparingSignLink(true);
    }
    setApiFeedback(null);

    try {
      const token = forceReset
        ? await resetTenantContractSignature(booking.id, booking.startDate)
        : await ensureBookingSignToken(booking.id, booking.signToken, {
            isSigned: Boolean(booking.tenantSignedAt),
            referenceDate: booking.startDate,
          });
      const url = getContractSignUrl(booking.id, token);
      setSignUrl(url);
      setCustomMessage(generateContractSignMessage(booking, url, config));
    } catch (err: any) {
      console.error('Gagal menyiapkan link tanda tangan:', err);
      setApiFeedback({
        success: false,
        message: err?.message || 'Gagal membuat tautan tanda tangan elektronik.'
      });
    } finally {
      setIsPreparingSignLink(false);
      setIsResettingSign(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !booking) return;
    setApiFeedback(null);
    setIsLinkCopied(false);

    if (initialTemplate === 'contractSign') {
      setActiveTemplate('contractSign');
      void prepareContractSignMessage(false);
      return;
    }

    if (booking.signToken) {
      setSignUrl(getContractSignUrl(booking.id, booking.signToken));
    } else {
      setSignUrl('');
    }

    if (initialTemplate === 'approval') {
      setActiveTemplate('approval');
      setCustomMessage(generateBookingApprovalMessage(booking, config));
      return;
    }
    if (initialTemplate === 'reminder') {
      setActiveTemplate('reminder');
      setCustomMessage(generatePaymentReminderMessage(booking, config));
      return;
    }
    if (initialTemplate === 'receipt') {
      setActiveTemplate('receipt');
      setCustomMessage(generatePaymentReceiptMessage(booking, config));
      return;
    }
    if (initialTemplate === 'hminus1') {
      setActiveTemplate('hminus1');
      setCustomMessage(generateHMinus1ReminderMessage(booking, config));
      return;
    }

    // Calculate if event is tomorrow
    let isEventTomorrow = false;
    if (booking.startDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const eventDate = new Date(booking.startDate);
      eventDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round((eventDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) isEventTomorrow = true;
    }

    // Set default active template based on context
    if (isEventTomorrow) {
      setActiveTemplate('hminus1');
      setCustomMessage(generateHMinus1ReminderMessage(booking, config));
    } else if (booking.paymentStatus === 'paid') {
      setActiveTemplate('receipt');
      setCustomMessage(generatePaymentReceiptMessage(booking, config));
    } else if (booking.status === 'approved') {
      setActiveTemplate('reminder');
      setCustomMessage(generatePaymentReminderMessage(booking, config));
    } else {
      setActiveTemplate('approval');
      setCustomMessage(generateBookingApprovalMessage(booking, config));
    }
  }, [isOpen, booking?.id, initialTemplate]);

  const handleTemplateChange = (tmpl: TemplateType) => {
    setActiveTemplate(tmpl);
    setApiFeedback(null);
    if (!booking) return;
    if (tmpl === 'contractSign') {
      void prepareContractSignMessage(false);
    } else if (tmpl === 'approval') {
      setCustomMessage(generateBookingApprovalMessage(booking, config));
    } else if (tmpl === 'reminder') {
      setCustomMessage(generatePaymentReminderMessage(booking, config));
    } else if (tmpl === 'receipt') {
      setCustomMessage(generatePaymentReceiptMessage(booking, config));
    } else if (tmpl === 'hminus1') {
      setCustomMessage(generateHMinus1ReminderMessage(booking, config));
    }
  };

  const handleCopy = () => {
    if (!customMessage) return;
    navigator.clipboard.writeText(customMessage);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSendWhatsAppManual = () => {
    if (!booking?.phone || !customMessage) return;
    const url = createWhatsAppUrl(booking.phone, customMessage);
    window.open(url, '_blank');
  };

  const handleSendAutomated = async () => {
    if (!booking?.phone || !customMessage) return;
    setIsSendingViaApi(true);
    setApiFeedback(null);

    try {
      const res = await sendAutomatedWhatsAppMessage(booking.phone, customMessage);
      setApiFeedback(res);
      if (res.success) {
        setTimeout(() => {
          onClose();
        }, 2200);
      }
    } catch (err: any) {
      setApiFeedback({
        success: false,
        message: err?.message || 'Gagal mengirim pesan otomatis via gateway.'
      });
    } finally {
      setIsSendingViaApi(false);
    }
  };

  if (!isOpen || !booking) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-white rounded-[2.5rem] w-full max-w-xl shadow-2xl border border-gray-100 p-6 sm:p-8 relative my-auto overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-gray-900 tracking-tight">Kirim Pesan WhatsApp</h3>
                <p className="text-xs text-gray-500 font-medium">
                  {booking.customerName} • <span className="font-mono text-emerald-700">{booking.phone}</span>
                </p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Template Selector Tabs */}
          <div className="mt-6">
            <label className="block text-[10px] font-black uppercase text-gray-400 tracking-wider mb-2">
              Pilih Template Notifikasi
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-1 bg-gray-50 rounded-2xl border border-gray-100">
              <button
                type="button"
                onClick={() => handleTemplateChange('approval')}
                className={`py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                  activeTemplate === 'approval' 
                    ? 'bg-white text-primary shadow-sm' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Persetujuan</span>
              </button>

              <button
                type="button"
                onClick={() => handleTemplateChange('reminder')}
                className={`py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                  activeTemplate === 'reminder' 
                    ? 'bg-white text-amber-600 shadow-sm' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Tagihan</span>
              </button>

              <button
                type="button"
                onClick={() => handleTemplateChange('receipt')}
                className={`py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                  activeTemplate === 'receipt' 
                    ? 'bg-white text-emerald-600 shadow-sm' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Receipt className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Bukti Lunas</span>
              </button>

              <button
                type="button"
                onClick={() => handleTemplateChange('hminus1')}
                className={`py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                  activeTemplate === 'hminus1' 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Bell className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Reminder H-1</span>
              </button>

              <button
                type="button"
                onClick={() => handleTemplateChange('contractSign')}
                className={`col-span-2 sm:col-span-1 py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTemplate === 'contractSign'
                    ? 'bg-white text-[#1E40AF] shadow-sm'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <PenTool className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Link TTD</span>
              </button>
            </div>
          </div>

          {activeTemplate === 'contractSign' && (
            <div className="mt-4">
              {isPreparingSignLink ? (
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-xs text-[#1E40AF] font-semibold flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Menyiapkan tautan tanda tangan aman...</span>
                </div>
              ) : booking.tenantSignedAt ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="text-xs text-emerald-900">
                    <p className="font-bold">
                      Sudah ditandatangani oleh {booking.tenantSignedName || booking.customerName}
                    </p>
                    <p className="text-[11px] text-emerald-700">
                      Pada{' '}
                      {new Date(booking.tenantSignedAt).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isResettingSign}
                    onClick={() => void prepareContractSignMessage(true)}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isResettingSign ? 'Mereset...' : 'Reset TTD & Buat Link Baru'}</span>
                  </button>
                </div>
              ) : signUrl ? (
                <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1E40AF]">
                      Tautan TTD siap dikirim ke Pihak Kedua
                    </p>
                    <p className="text-[11px] font-mono text-blue-700/80 truncate">{signUrl}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(signUrl);
                      setIsLinkCopied(true);
                      setTimeout(() => setIsLinkCopied(false), 2000);
                    }}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-blue-100 text-[#1E40AF] border border-blue-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {isLinkCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Link Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Link Saja</span>
                      </>
                    )}
                  </button>
                </div>
              ) : null}
            </div>
          )}

          {/* Interactive Message Preview & Editor */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">
                Pratinjau / Sunting Teks Pesan
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="text-[10px] font-bold text-gray-500 hover:text-primary flex items-center gap-1 transition-colors"
              >
                {isCopied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span className="text-emerald-600 font-bold">Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Salin Teks</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              rows={8}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl p-4 text-xs font-mono text-gray-800 leading-relaxed outline-none focus:border-emerald-500 transition-all resize-none shadow-inner"
              placeholder="Tulis pesan untuk pemesan..."
            />
          </div>

          {/* API Feedback Alert */}
          {apiFeedback && (
            <div className={`mt-3 p-3.5 rounded-2xl border text-xs flex items-center gap-2.5 ${
              apiFeedback.success 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {apiFeedback.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span className="font-medium leading-snug">{apiFeedback.message}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-4 rounded-2xl bg-gray-100 text-gray-600 font-bold text-xs hover:bg-gray-200 transition-colors"
            >
              Tutup
            </button>

            <button
              type="button"
              onClick={handleSendWhatsAppManual}
              className="py-3 px-4 rounded-2xl bg-white border border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 active:scale-95 transition-all flex items-center justify-center gap-2"
              title="Buka obrolan WhatsApp Web atau aplikasi desktop"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>WhatsApp Web</span>
            </button>

            <button
              type="button"
              disabled={isSendingViaApi}
              onClick={handleSendAutomated}
              className="flex-1 py-3 px-5 rounded-2xl bg-emerald-600 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              {isSendingViaApi ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengirim via SIDOBE...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-emerald-200" />
                  <span>Kirim via SIDOBE API</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
