import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Info, 
  ShieldCheck, 
  Clock, 
  CreditCard, 
  AlertTriangle, 
  ArrowLeft,
  CheckCircle2,
  Users,
  Trash2,
  Scale,
  Search,
  Printer,
  CalendarDays,
  UserCheck,
  BadgePercent,
  Sparkles,
  HelpCircle,
  ChevronDown,
  Copy,
  Check,
  ExternalLink,
  Send,
  MessageSquare,
  X,
  ClipboardCheck,
  Volume2,
  Ban,
  HeartHandshake,
  CheckSquare,
  Square,
  Building2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { formatWaNumber } from '../lib/whatsapp';

export default function RulesProcedures() {
  const config = useAppStore(state => state.config);
  const adminWaNumber = formatWaNumber(config?.contactPhone);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [copied, setCopied] = useState(false);

  // States for interactive public booking message template generator
  const [templateName, setTemplateName] = useState('');
  const [templateDate, setTemplateDate] = useState('');
  const [templatePurpose, setTemplatePurpose] = useState('');
  const [templatePackage, setTemplatePackage] = useState('Paket Pernikahan Lengkap');
  const [templateCopied, setTemplateCopied] = useState(false);

  // Interactive Readiness Checklist State
  const [checkedItems, setCheckedItems] = useState<number[]>([0, 1]);
  const toggleCheck = (idx: number) => {
    setCheckedItems(prev => prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]);
  };

  const checklistTasks = [
    { text: 'Memastikan ketersediaan tanggal acara di kalender reservasi online', tag: 'Administrasi' },
    { text: 'Menyiapkan foto KTP asli pemohon untuk verifikasi legalitas pengurus', tag: 'Identitas' },
    { text: 'Menyetorkan Uang Muka (DP 50%) maksimal 3 hari setelah disetujui', tag: 'Keuangan' },
    { text: 'Koordinasi teknis penataan panggung, batas daya listrik, & area parkir (H-2)', tag: 'Operasional' },
    { text: 'Pelunasan sisa biaya dan serah terima kunci serta inventaris aula', tag: 'Hari-H' }
  ];

  const getPublicWAMessage = () => {
    const name = templateName.trim() || '[Nama Anda]';
    const date = templateDate || '[Tanggal Rencana]';
    const purpose = templatePurpose.trim() || '[Tujuan Acara, misal: Pernikahan]';
    const pkg = templatePackage || '[Paket Pilihan]';
    
    return `Yth. Pengelola Gedung Serbaguna Huntap 2 Tondo,

Saya ingin mengajukan permohonan penyewaan gedung dengan rincian berikut:

📌 *IDENTITAS PENYEWA*
- Nama Lengkap: ${name}
- Hubungi Via: WhatsApp

📅 *WAKTU & DETIL ACARA*
- Hari/Tanggal: ${date}
- Paket Pilihan: ${pkg}
- Tujuan Acara: ${purpose}

Mohon informasi mengenai ketersediaan jadwal pada tanggal tersebut serta langkah verifikasi selanjutnya. Terima kasih.`;
  };

  const handleCopyPublicTemplate = () => {
    navigator.clipboard.writeText(getPublicWAMessage());
    setTemplateCopied(true);
    setTimeout(() => setTemplateCopied(false), 2000);
  };

  const getPublicWALink = () => {
    const text = encodeURIComponent(getPublicWAMessage());
    return `https://wa.me/${adminWaNumber}?text=${text}`;
  };

  // Quick Steps Workflow
  const steps = [
    {
      num: '01',
      title: 'Pilih Jadwal & Isi Form',
      desc: 'Cek ketersediaan di kalender publik, tentukan paket/fasilitas, isi form reservasi online lengkap dengan unggah KTP.',
      icon: CalendarDays,
      color: 'text-sky-500 bg-sky-50 border-sky-100',
    },
    {
      num: '02',
      title: 'Verifikasi Admin (H-7)',
      desc: 'Admin memeriksa formulir dan detail acara Anda. Status disetujui dalam waktu maksimal 2 x 24 jam.',
      icon: UserCheck,
      color: 'text-indigo-500 bg-indigo-50 border-indigo-100',
    },
    {
      num: '03',
      title: 'DP Minimal 50%',
      desc: 'Bayar uang muka (DP) paling lambat 3 hari setelah disetujui. Unggah bukti pembayaran di sistem.',
      icon: BadgePercent,
      color: 'text-amber-500 bg-amber-50 border-amber-100',
    },
    {
      num: '04',
      title: 'Pelunasan & Acara',
      desc: 'Lakukan pelunasan H-2 sebelum acara dimulai. Gedung siap digunakan dengan tata tertib yang berlaku.',
      icon: ShieldCheck,
      color: 'text-emerald-500 bg-emerald-50 border-emerald-100',
    },
  ];

  const sections = [
    {
      id: 'umum',
      title: 'Persyaratan Umum',
      icon: Users,
      items: [
        'Penyewa adalah warga Huntap Tondo 2 atau pihak luar yang mendapatkan izin resmi dari pengurus.',
        'Penggunaan gedung harus untuk kegiatan positif (sosial, keagamaan, pendidikan, kemasyarakatan, atau hajatan keluarga).',
        'Dilarang keras melakukan kegiatan yang melanggar hukum RI, norma kesusilaan, perjudian, atau politik praktis.',
        'Wajib melampirkan foto KTP asli yang masih berlaku saat melakukan pendaftaran reservasi via website.'
      ]
    },
    {
      id: 'booking',
      title: 'Prosedur Reservasi',
      icon: Clock,
      items: [
        'Booking harus diajukan secara online melalui website resmi Gedung Serbaguna Huntap Tondo 2.',
        'Penyewa wajib mengajukan permohonan sewa minimal 7 hari (H-7) sebelum hari pelaksanaan acara.',
        'Tim Admin Gedung akan memproses verifikasi kelayakan acara maksimal dalam 2x24 jam sejak pengajuan.',
        'Status reservasi dianggap sah (Fixed/Disetujui) hanya jika telah dikonfirmasi admin dan tercatat di sistem luar jaringan.'
      ]
    },
    {
      id: 'pembayaran',
      title: 'Ketentuan Pembayaran',
      icon: CreditCard,
      items: [
        'Pembayaran dapat dilakukan melalui transfer rekening bank resmi yayasan atau tunai kepada Bendahara Pengelola.',
        'Uang muka (Down Payment/DP) minimal senilai 50% wajib dibayarkan maksimal 3 hari setelah pendaftaran disetujui.',
        'Pelunasan sisa biaya sewa wajib diselesaikan paling lambat 2 hari (H-2) sebelum tanggal pelaksanaan acara.',
        'Bukti penyerahan transfer wajib diunggah ke sistem atau dikonfirmasikan langsung melalui kanal WhatsApp resmi.'
      ]
    },
    {
      id: 'larangan',
      title: 'Etika, Aturan & Larangan',
      icon: AlertTriangle,
      items: [
        'Penyewa bersama seluruh panitia wajib menjaga kebersihan, sarana, dan fasilitas penunjang di area gedung.',
        'Dilarang melakukan modifikasi gedung secara permanen, seperti memaku dinding, menempel paku payung, atau merusak cat.',
        'Segala bentuk kehilangan atau kerusakan fasilitas inventaris wajib diganti rugi penuh oleh penyewa sesuai nilai barang.',
        'Dilarang membawa senjata tajam, minuman keras beralkohol, judi, narkotika, serta obat terlarang ke lingkungan gedung.',
        'Penggunaan daya listrik berkapasitas besar (seperti sound system panggung eksternal) harus dikoordinasikan sebelumnya.'
      ]
    },
    {
      id: 'pembatalan',
      title: 'Pembatalan & Pengembalian Dana',
      icon: Trash2,
      items: [
        'Pembatalan sewa sepihak kurang dari 3 hari (H-3) mengakibatkan uang muka (DP) dinyatakan hangus.',
        'Pembatalan reservasi sebelum H-7, uang muka (DP) akan dikembalikan secara utuh sebesar 50%.',
        'Apabila terjadi Force Majeure (bencana alam, huru-hara, kebijakan darurat negara), biaya akan dikembalikan 100%.'
      ]
    }
  ];

  const faqs = [
    {
      q: 'Apakah pihak luar (non-warga) boleh menyewa gedung?',
      a: 'Boleh. Gedung Serbaguna Huntap Tondo 2 terbuka untuk masyarakat umum selama jadwal tersedia dan mematuhi aturan serta tarif yang ditentukan pengurus.'
    },
    {
      q: 'Bagaimana jika waktu acara melebihi batas waktu sewa?',
      a: 'Sewa umum dihitung per hari (sesuai jam yang diajukan). Kelebihan durasi yang ekstrem wajib dikonfirmasikan agar tidak bentrok dengan jadwal kebersihan atau pemeliharaan berkala.'
    },
    {
      q: 'Apakah biaya sewa sudah termasuk fasilitas kursi dan sound system?',
      a: 'Fasilitas bawaan seperti kursi standar, panggung, dan meja tersedia. Silakan cek detail ketersediaan inventaris atau tanyakan langsung pada admin saat verifikasi.'
    }
  ];

  const handlePrint = () => {
    setShowPrintModal(true);
  };

  const copyRulesToClipboard = () => {
    const textContent = sections.map(sec => {
      return `${sec.title.toUpperCase()}\n${sec.items.map((item, idx) => `${idx + 1}. ${item}`).join('\n')}`;
    }).join('\n\n');
    
    navigator.clipboard.writeText(textContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Categories list
  const categories = ['Semua', 'Umum', 'Booking', 'Pembayaran', 'Larangan', 'Pembatalan'];

  const getCategoryId = (cat: string) => {
    if (cat === 'Umum') return 'umum';
    if (cat === 'Booking') return 'booking';
    if (cat === 'Pembayaran') return 'pembayaran';
    if (cat === 'Larangan') return 'larangan';
    if (cat === 'Pembatalan') return 'pembatalan';
    return 'all';
  };

  // Filter sections and items based on category and search query
  const filteredSections = sections
    .map(section => {
      // If category is not "Semua" and it doesn't match this section, filter out items
      const matchesCategory = activeCategory === 'Semua' || section.id === getCategoryId(activeCategory);
      
      if (!matchesCategory) return null;

      // Filter items inside section based on search query
      const filteredItems = section.items.filter(item => 
        item.toLowerCase().includes(searchQuery.toLowerCase()) || 
        section.title.toLowerCase().includes(searchQuery.toLowerCase())
      );

      if (filteredItems.length === 0) return null;

      return {
        ...section,
        items: filteredItems
      };
    })
    .filter(Boolean) as typeof sections;

  return (
    <main className="pt-32 sm:pt-36 pb-20 bg-gray-50/50 min-h-dvh print:bg-white print:pt-4">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
          {/* Back Button (Hidden in Print) */}
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-primary transition-colors mb-8 group print:hidden"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Kembali ke Beranda
          </Link>

          {/* Official Document Letterhead (Kop Surat) - ONLY visible during Print */}
          <div className="hidden print:block border-b-4 border-double border-gray-800 pb-5 mb-8 text-center text-black">
            <div className="text-xs font-black uppercase tracking-[0.25em] text-gray-500 mb-2">RUKUN TETANGGA (RT) / KELURAHAN TONDO</div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight leading-none uppercase">
              PENGURUS GEDUNG SERBAGUNA HUNTAP TONDO 2
            </h1>
            <p className="text-xs text-gray-600 font-bold mt-2 leading-relaxed">
              Kecamatan Mantikulore, Kota Palu, Sulawesi Tengah - Indonesia • Kode Pos: 94119
            </p>
            <div className="text-[10px] text-gray-500 mt-1 uppercase font-black tracking-wide">
              SURAT KEPUTUSAN TATA TERTIB & STANDARD OPERATING PROCEDURE (SOP) PENGGUNAAN GEDUNG
            </div>
          </div>

          {/* Header Block - Editorial Civic Handbook Style */}
          <header className="mb-10 text-center md:text-left print:hidden">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black uppercase tracking-[0.2em] mb-4 shadow-xs">
              <Scale className="w-3.5 h-3.5 text-indigo-600" />
              <span>Buku Panduan Warga • Edisi Resmi Huntap Tondo 2</span>
            </div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h1 className="text-3xl md:text-5xl font-black text-slate-950 tracking-tight leading-tight">
                  Tata Tertib & SOP <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-primary to-blue-700 font-serif italic">Gedung Warga</span>
                </h1>
                <p className="text-slate-600 mt-3 text-sm md:text-base max-w-2xl leading-relaxed font-normal">
                  Panduan hak, etika bersama, dan tanggung jawab penyewa demi menjaga kelestarian serta kenyamanan fasilitas umum Huntap Tondo 2.
                </p>
              </div>
              
              {/* Action Buttons */}
              <div className="flex items-center gap-2 self-center md:self-end">
                <button 
                  onClick={copyRulesToClipboard}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 bg-white border border-slate-200 text-slate-700 hover:text-primary rounded-2xl hover:border-primary/30 active:scale-95 transition-all text-xs font-bold shadow-xs cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-400" />}
                  <span>{copied ? 'Tersalin!' : 'Salin Aturan'}</span>
                </button>
                <button 
                  onClick={handlePrint}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-primary text-white hover:bg-blue-800 rounded-2xl shadow-md shadow-primary/20 active:scale-95 transition-all text-xs font-black shrink-0 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak SOP Resmi</span>
                </button>
              </div>
            </div>
          </header>

          {/* 4 CORE CIVIC PILLARS ("EMPAT PILAR ETIKA GEDUNG") */}
          <section className="mb-10 print:hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Ban className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 leading-tight">Bebas Asap Rokok</h4>
                  <p className="text-[10px] text-slate-500 font-medium leading-normal mt-0.5">
                    Ruang aula steril dari rokok & vape demi kesehatan lansia & anak-anak.
                  </p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Volume2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 leading-tight">Batas 23.00 WITA</h4>
                  <p className="text-[10px] text-slate-500 font-medium leading-normal mt-0.5">
                    Aktivitas musik & sound keras wajib selesai demi ketenangan lingkungan.
                  </p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 leading-tight">Kebersihan Bersama</h4>
                  <p className="text-[10px] text-slate-500 font-medium leading-normal mt-0.5">
                    Sampah katering & dekorasi dikemas rapi dan dipindahkan ke TPS luar.
                  </p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 leading-tight">Keutuhan Fasilitas</h4>
                  <p className="text-[10px] text-slate-500 font-medium leading-normal mt-0.5">
                    Inventaris sound, AC, panggung, & kursi dijaga utuh sebagai aset warga.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Visual Step Timeline Step-By-Step (Hidden in Print) */}
          <section className="mb-10 print:hidden">
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-9 text-white relative overflow-hidden shadow-xl">
              <div className="absolute top-0 right-0 w-80 h-80 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-black uppercase text-emerald-400 tracking-widest">Alur Pendaftaran Transparan</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-2 text-white">Tahapan Pemesanan & Serah Terima Gedung</h2>
                <p className="text-slate-300 text-xs sm:text-sm max-w-2xl font-medium leading-relaxed mb-8">
                  Proses mudah dan transparan dari pengecekan tanggal secara mandiri hingga kunci aula siap diserahkan kepada Anda.
                </p>

                {/* The Timeline Steps Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative">
                  {steps.map((step, idx) => {
                    const IconComponent = step.icon;
                    return (
                      <div key={idx} className="relative flex flex-col group p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
                        <div className="flex items-center gap-3 mb-2.5">
                          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${step.color}`}>
                            <IconComponent className="w-5 h-5 stroke-[2]" />
                          </div>
                          <div>
                            <span className="block text-[9px] font-black text-indigo-300 uppercase tracking-widest">LANGKAH {step.num}</span>
                            <h3 className="text-xs sm:text-sm font-black text-white tracking-tight leading-tight">{step.title}</h3>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300 font-normal leading-relaxed">{step.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* INTERACTIVE READINESS CHECKLIST FOR CITIZENS */}
          <section className="mb-10 print:hidden bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 leading-tight">
                    Checklist Mandiri Persiapan Sewa
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Pastikan seluruh poin administratif telah terpenuhi sebelum pelaksanaan hari-H.
                  </p>
                </div>
              </div>

              {/* Progress counter */}
              <div className="bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200/80 self-start sm:self-auto">
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Kesiapan Dokumen</span>
                <span className="text-xs font-black text-slate-900">
                  {checkedItems.length} dari {checklistTasks.length} Lengkap ({Math.round((checkedItems.length / checklistTasks.length) * 100)}%)
                </span>
              </div>
            </div>

            {/* Checklist Grid */}
            <div className="space-y-2.5">
              {checklistTasks.map((task, idx) => {
                const isChecked = checkedItems.includes(idx);
                return (
                  <div
                    key={idx}
                    onClick={() => toggleCheck(idx)}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isChecked 
                        ? 'bg-emerald-50/50 border-emerald-200/80' 
                        : 'bg-white hover:bg-slate-50 border-slate-200/70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isChecked ? 'bg-emerald-600 text-white' : 'border border-slate-300 bg-white'
                      }`}>
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                      <span className={`text-xs sm:text-sm font-semibold transition-colors ${
                        isChecked ? 'text-emerald-950 font-bold line-through opacity-80' : 'text-slate-800'
                      }`}>
                        {task.text}
                      </span>
                    </div>

                    <span className="text-[9px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 shrink-0 ml-2">
                      {task.tag}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Filtering Area (Hidden in Print) */}
          <div className="mb-8 print:hidden flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Search Bar */}
            <div className="relative w-full md:max-w-xs">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari aturan sewa gedung..."
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm font-medium transition-all shadow-sm outline-none placeholder:text-gray-400 text-gray-800"
              />
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none snap-x">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 snap-start ${
                    activeCategory === cat
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                      : 'bg-white hover:bg-gray-100 border border-gray-100 text-gray-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Rules Sections Container */}
          <div className="space-y-8 print:space-y-6">
            <AnimatePresence mode="wait">
              {filteredSections.map((section, idx) => (
                <motion.section 
                  key={section.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.25 }}
                  className="bg-white rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 md:p-10 border border-gray-100 shadow-sm print:shadow-none print:border-none print:p-0"
                >
                  <div className="flex items-center gap-4 mb-6 sm:mb-8 pb-4 border-b border-gray-50 print:border-b-2 print:border-gray-200">
                    <div className="w-11 h-11 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0 print:hidden">
                      <section.icon className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">{section.title}</h2>
                      <span className="hidden print:inline text-xs text-gray-400 uppercase tracking-widest font-black">Ketentuan Penggunaan</span>
                    </div>
                  </div>

                  <ul className="grid gap-5">
                    {section.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-4 group">
                        <div className="mt-1 w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform print:bg-transparent print:text-black">
                          <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                        </div>
                        <p className="text-gray-600 text-sm sm:text-base leading-relaxed font-semibold print:text-black">
                          {item}
                        </p>
                      </li>
                    ))}
                  </ul>
                </motion.section>
              ))}
            </AnimatePresence>

            {/* Empty State when Search yields no results */}
            {filteredSections.length === 0 && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16 bg-white rounded-[2.5rem] border border-gray-100"
              >
                <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-gray-900">Aturan tidak ditemukan</h3>
                <p className="text-gray-400 text-sm mt-1 max-w-sm mx-auto font-medium">Coba gunakan kata kunci pencarian lain, seperti "DP", "batal", atau "KTP".</p>
              </motion.div>
            )}
          </div>

          {/* Interactive FAQ Accordion Area (Hidden in Print) */}
          <section className="mt-14 print:hidden">
            <div className="mb-6">
              <span className="text-indigo-600 text-xs font-black uppercase tracking-widest block mb-1">Pertanyaan Umum</span>
              <h2 className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight">Paling Sering Ditanyakan (FAQ)</h2>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, index) => {
                const isOpen = openFaq === index;
                return (
                  <div 
                    key={index} 
                    className="bg-white border border-gray-100 rounded-2xl overflow-hidden transition-all duration-300"
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left font-black text-gray-800 hover:text-indigo-600 transition-colors"
                    >
                      <span className="text-sm md:text-base">{faq.q}</span>
                      <ChevronDown className={`w-5 h-5 text-gray-400 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    
                    <div 
                      className={`transition-all duration-300 ease-in-out ${
                        isOpen ? 'max-h-48 border-t border-gray-50' : 'max-h-0'
                      } overflow-hidden`}
                    >
                      <p className="px-6 py-4 text-sm md:text-base text-gray-500 font-medium leading-relaxed bg-gray-50/30">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Message Template Section (Hidden in Print) */}
          <section className="mt-14 print:hidden bg-white border border-gray-100 rounded-[2.5rem] p-6 sm:p-8 md:p-10 shadow-sm">
            <div className="mb-8">
              <span className="text-indigo-600 text-xs font-black uppercase tracking-widest block mb-1">
                Pemesanan & Pertanyaan Manual
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                Template Pesan WhatsApp
              </h2>
              <p className="text-gray-500 text-sm mt-2 max-w-xl font-medium leading-relaxed">
                Ingin bertanya atau memesan langsung lewat WhatsApp? Isi data di bawah ini untuk menghasilkan template pesan yang rapi dan siap dikirim ke pengurus gedung.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              {/* Left Side: Interactive Inputs */}
              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase text-gray-400 tracking-wider mb-2">
                  1. Isi Data Acara
                </h3>
                
                <div>
                  <label className="block text-xs font-black text-gray-500 uppercase tracking-wide mb-1.5">
                    Nama Lengkap Anda
                  </label>
                  <input
                    type="text"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm font-semibold transition-all outline-none text-gray-800 placeholder:text-gray-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-wide mb-1.5">
                      Tanggal Rencana Acara
                    </label>
                    <input
                      type="date"
                      value={templateDate}
                      onChange={(e) => setTemplateDate(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm font-semibold transition-all outline-none text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-wide mb-1.5">
                      Jenis / Tujuan Acara
                    </label>
                    <input
                      type="text"
                      value={templatePurpose}
                      onChange={(e) => setTemplatePurpose(e.target.value)}
                      placeholder="Contoh: Resepsi Pernikahan"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm font-semibold transition-all outline-none text-gray-800 placeholder:text-gray-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-gray-500 uppercase tracking-wide mb-1.5">
                    Pilihan Paket Sewa
                  </label>
                  <div className="relative">
                    <select
                      value={templatePackage}
                      onChange={(e) => setTemplatePackage(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm font-semibold transition-all outline-none text-gray-800 appearance-none cursor-pointer"
                    >
                      <option value="Paket Pernikahan Lengkap">Paket Pernikahan Lengkap</option>
                      <option value="Paket Acara Umum / Komersil">Paket Acara Umum / Komersil</option>
                      <option value="Paket Kegiatan Kemasyarakatan">Paket Kegiatan Kemasyarakatan</option>
                      <option value="Sewa Gedung Saja (Harian)">Sewa Gedung Saja (Harian)</option>
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Right Side: Chat Bubble Preview */}
              <div>
                <h3 className="text-sm font-black uppercase text-gray-400 tracking-wider mb-2">
                  2. Preview & Kirim Pesan
                </h3>
                
                <div className="bg-slate-900 rounded-[2rem] p-5 sm:p-6 border border-slate-800 relative shadow-inner overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
                  
                  {/* Header Chat */}
                  <div className="flex items-center gap-3 border-b border-slate-800 pb-4 mb-4">
                    <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center font-black text-xs">
                      WA
                    </div>
                    <div>
                      <span className="block text-xs font-black text-white leading-none">WhatsApp Admin GSG</span>
                      <span className="block text-[10px] text-emerald-400 font-semibold mt-1">Online • +62 812-3456-7890</span>
                    </div>
                  </div>

                  {/* Message Body */}
                  <div className="bg-slate-850 rounded-2xl p-4 border border-slate-800 mb-5 relative max-h-64 overflow-y-auto scrollbar-none">
                    <button
                      onClick={handleCopyPublicTemplate}
                      className="absolute top-3 right-3 bg-white/5 hover:bg-white/10 active:scale-95 text-white p-2 rounded-xl text-xs flex items-center gap-1.5 transition-all font-bold border border-white/5 cursor-pointer"
                      title="Salin Template"
                    >
                      {templateCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400 text-[10px]">Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-400 text-[10px]">Salin</span>
                        </>
                      )}
                    </button>
                    <pre className="text-[11px] sm:text-xs text-slate-300 font-mono whitespace-pre-wrap leading-relaxed select-all">
                      {getPublicWAMessage()}
                    </pre>
                  </div>

                  {/* Action Link */}
                  <a
                    href={getPublicWALink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.99] text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-lg shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Kirim via WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* Call to Action Block (Hidden in Print) */}
          <div className="mt-12 p-8 sm:p-10 bg-gradient-to-tr from-indigo-900 to-blue-950 rounded-[2.5rem] text-white overflow-hidden relative shadow-lg print:hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-[10px] font-black uppercase tracking-wider mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                  KONSULTASI GRATIS
                </div>
                <h3 className="text-2xl font-black tracking-tight mb-2">Masih Ragu / Punya Pertanyaan?</h3>
                <p className="text-white/70 text-sm font-semibold">Tanyakan langsung pada tim dinas pengurus Huntap Tondo 2 untuk solusi terbaik acara Anda.</p>
              </div>
              <a 
                href={`https://wa.me/${adminWaNumber}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-white text-indigo-950 px-8 py-4 rounded-2xl font-black hover:scale-[1.03] active:scale-95 transition-all text-sm whitespace-nowrap shadow-xl inline-flex items-center gap-2 tracking-tight"
              >
                HUBUNGI WHATSAPP
              </a>
            </div>
          </div>
      </div>

      {/* Print Helper Modal */}
      <AnimatePresence>
        {showPrintModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPrintModal(false)}
              className="absolute inset-0 bg-gray-900/60 backdrop-blur-md"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white rounded-3xl max-w-lg w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto p-5 sm:p-8 shadow-2xl relative z-10 border border-gray-100"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowPrintModal(false)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-gray-150 hover:bg-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Printer className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-900 leading-tight">Asisten Pencetakan Dokumen</h3>
                  <p className="text-gray-400 text-xs font-semibold">Gedung Serbaguna Huntap Tondo 2</p>
                </div>
              </div>

              {/* Informative advice */}
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-amber-800 text-xs sm:text-sm font-semibold leading-relaxed mb-6 flex gap-3">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-amber-900">Mengapa Tombol Cetak Terbatas?</p>
                  <p className="text-amber-800/80 mt-1">
                    Anda sedang membuka web melalui Panel Pratinjau (iFrame). Kebijakan keamanan browser membatasi perintah cetak demi privasi Anda.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {/* 1. Open in new tab link */}
                <a
                  href={`${window.location.origin}/rules`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowPrintModal(false)}
                  className="flex items-center justify-between p-4 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white rounded-2xl transition-all shadow-md shadow-indigo-600/10 group font-bold text-sm cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <ExternalLink className="w-5 h-5 text-white/80" />
                    <div className="text-left">
                      <span className="block text-white">Mulai Cetak di Tab Baru</span>
                      <span className="block text-[10px] text-indigo-200 font-semibold mt-0.5">Sangat direkomendasikan & bebas hambatan</span>
                    </div>
                  </div>
                  <span className="text-xs bg-black/10 px-2.5 py-1 rounded-lg uppercase tracking-wider text-[9px] font-black group-hover:bg-black/20">REKOMENDASI</span>
                </a>

                {/* 2. Direct print backup */}
                <button
                  onClick={() => {
                    setShowPrintModal(false);
                    setTimeout(() => {
                      window.print();
                    }, 300);
                  }}
                  className="w-full flex items-center gap-3 p-4 bg-white border border-gray-200 hover:bg-gray-50 active:scale-[0.99] text-gray-700 rounded-2xl transition-all font-bold text-sm text-left shadow-sm cursor-pointer"
                >
                  <Printer className="w-5 h-5 text-gray-400" />
                  <div>
                    <span className="block text-gray-800 font-bold">Coba Cetak di Frame Ini</span>
                    <span className="block text-[10px] text-gray-400 font-semibold mt-0.5">Gunakan bila Anda telah membuka tab penuh</span>
                  </div>
                </button>

                {/* 3. Copy content rules */}
                <button
                  onClick={copyRulesToClipboard}
                  className="w-full flex items-center justify-between p-4 bg-white border border-gray-200 hover:bg-gray-50 active:scale-[0.99] text-gray-700 rounded-2xl transition-all font-bold text-sm text-left shadow-sm cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    {copied ? (
                      <Check className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <Copy className="w-5 h-5 text-gray-400" />
                    )}
                    <div>
                      <span className="block text-gray-800 font-bold">
                        {copied ? 'Aturan Berhasil Disalin!' : 'Salin Seluruh Aturan (Text)'}
                      </span>
                      <span className="block text-[10px] text-gray-400 font-semibold mt-0.5">
                        {copied ? 'Siap ditempel di Word atau WhatsApp' : 'Format rapi siap tempel di mana saja'}
                      </span>
                    </div>
                  </div>
                  {copied && (
                    <span className="text-xs bg-emerald-500/10 text-emerald-600 px-2.5 py-1 rounded-lg text-[9px] font-black">BERHASIL</span>
                  )}
                </button>
              </div>

              <div className="mt-6 text-center">
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="text-xs text-gray-400 hover:text-gray-600 font-bold transition-colors cursor-pointer"
                >
                  Tutup Panduan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}

