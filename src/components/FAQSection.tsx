import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { formatWaNumber } from '../lib/whatsapp';

const buildFaqs = (capacityLabel: string) => [
  {
    question: 'Bagaimana cara melakukan penyewaan?',
    answer: 'Anda dapat menekan tombol "Ajukan sewa gedung", pilih paket yang sesuai, dan isi formulir pendaftaran. Admin akan memverifikasi data Anda maksimal 2x24 jam.'
  },
  {
    question: 'Apakah warga Huntap 2 mendapatkan harga khusus?',
    answer: 'Ya, warga Huntap Tondo 2 mendapatkan subsidi biaya atau tarif khusus untuk kegiatan sosial non-komersial. Silakan lampirkan KTP Huntap 2 saat pendaftaran.'
  },
  {
    question: 'Fasilitas apa saja yang sudah termasuk dalam sewa?',
    answer: 'Rincian fasilitas yang termasuk dalam sewa menyesuaikan paket yang dipilih (aula utama, listrik standar, area parkir, toilet, dan perlengkapan dasar). Lihat kartu Paket & Tarif atau hubungi pengurus untuk detail terbaru.'
  },
  {
    question: 'Berapa kapasitas maksimal gedung?',
    answer: `Kapasitas gedung menyesuaikan tata letak acara (format rapat/teater hingga sekitar ${capacityLabel} orang, atau lebih ringkas untuk format meja/hajatan).`
  },
  {
    question: 'Apakah boleh memasang dekorasi tambahan?',
    answer: 'Boleh, namun dilarang keras memaku dinding atau plafon. Kami menyarankan penggunaan stand dekorasi mandiri (self-standing).'
  },
  {
    question: 'Bagaimana jika saya ingin membatalkan booking?',
    answer: 'Pembatalan dapat diajukan melalui WhatsApp Admin. Harap baca halaman "Aturan & Prosedur" untuk detail kebijakan pengembalian dana (refund).'
  }
];

export default function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const config = useAppStore(state => state.config);
  const adminWaNumber = formatWaNumber(config?.contactPhone);
  const faqs = buildFaqs(config?.heroStatCapacity || '500');

  return (
    <section id="faq" className="py-20 sm:py-28 bg-[#F7F7F5] scroll-mt-24">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left column: heading + direct help */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-4 space-y-5"
          >
            <h2 className="font-display text-[clamp(2rem,3.6vw,3.25rem)] font-medium text-[#111827] leading-[1.02] tracking-[-0.025em]">
              Tanya Jawab Seputar Sewa
            </h2>
            <p className="text-base text-[#374151] leading-relaxed max-w-sm">
              Hal-hal yang paling sering ditanyakan warga dan calon penyewa sebelum mengajukan reservasi.
            </p>
            <a
              href={`https://wa.me/${adminWaNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#1E40AF] hover:bg-[#1D3A8A] text-white rounded-sm font-medium text-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
              <span>Hubungi pengurus</span>
            </a>
          </motion.div>

          {/* Right column: tonal accordion */}
          <div className="lg:col-span-8 space-y-2.5">
            {faqs.map((faq, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className="bg-[#EFEFEC] rounded-sm overflow-hidden transition-colors hover:bg-[#E7E7E2]"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                  className="w-full min-h-[56px] px-5 sm:px-7 py-5 text-left flex items-center justify-between gap-4 group cursor-pointer"
                >
                  <span className="font-medium text-[#111827] text-base sm:text-lg leading-snug group-hover:text-[#1E40AF] transition-colors">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#374151] shrink-0 transition-transform duration-200 ${
                      openIdx === idx ? 'rotate-180 text-[#1E40AF]' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {openIdx === idx && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="px-5 sm:px-7 pb-6 pt-1">
                        <p className="text-[#374151] text-base leading-relaxed max-w-[65ch]">
                          {faq.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
