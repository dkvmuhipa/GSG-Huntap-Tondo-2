# Security Policy & Audit Report (OWASP Standards)

**Proyek**: Gedung Serbaguna Huntap Tondo 2  
**Tanggal Audit Terakhir**: 15 Desember 2026  
**Status Audit**: 🟢 HARDENED (Seluruh Temuan Kritis Telah Dimitigasi & Diverifikasi)  
**Tingkat Keamanan**: Standar Produksi Enterprise (OWASP Top 10 Compliant)

---

## 🛡️ Ringkasan Eksekutif Keamanan

Audit keamanan menyeluruh dilakukan dengan fokus pada pencegahan OWASP Top 10: perlindungan kredensial (*Secrets Detection*), pencegahan injeksi & Cross-Site Scripting (XSS) serta CSV Formula Injection, kontrol akses berbasis peran (*Role-Based Access Control / Broken Access Control*), pengerasan aturan basis data (*Firestore Security Rules*), ketahanan API (*Rate Limiting*, validasi *magic bytes*, dan Security Headers), serta kebersihan rantai pasokan dependensi (*Supply Chain Security*).

| Kategori Audit | Status | Tindakan / Mitigasi |
|---|:---:|---|
| **1. Secrets & Credentials Detection** | 🟢 PASSED | Kredensial server (`SIDOBE_SECRET_KEY`, `ADMIN_NOTIFICATION_PHONE`, `CLOUDINARY_*`) dipisahkan dari client bundle. `define.process.env.GEMINI_API_KEY` dihapus dari [`vite.config.ts`](vite.config.ts); `dxenprdms` / `gsght2_preset` & nomor HP pribadi `085961194622` dihapus dari source code. `.env*` dikecualikan melalui `.gitignore`. |
| **2. Injection, XSS & CSV Guard (OWASP #1)** | 🟢 PASSED | Nihil `dangerouslySetInnerHTML`, `innerHTML`, `eval()`, atau `document.write()`. Ekspor CSV ([`src/lib/csvUtils.ts`](src/lib/csvUtils.ts)) mensterilkan awalan formula (`=`, `+`, `-`, `@`, tab, CR). Seluruh tautan `target="_blank"` menerapkan `rel="noopener noreferrer"`. |
| **3. Broken Access Control & RBAC (OWASP #2)** | 🟢 PASSED | `/config/whatsapp_gateway` dikunci baca untuk pengurus dan tulis khusus `owner/admin/bendahara`. Koleksi `config` mengunci field finansial (`devFundRate`, `monthlyBudget`, `devGoalTargetAmount`, `devFund`, `opsFund`) agar tidak dapat diubah role `editor`. `audit_logs` dikunci pembuatannya hanya untuk role pengurus resmi. |
| **4. Payment Integrity & Validation (`firestore.rules`)** | 🟢 PASSED | Publik pada `bookings` tidak lagi dapat menyetel status `paymentStatus == 'paid'`. Pembaruan bukti bayar publik dikunci hanya pada transisi `unpaid/verifying -> verifying`, mewajibkan URL `https://` valid (`<= 1000` karakter), serta menyertakan `paymentProofUploadedAt`. Skema `feedback` memvalidasi `eventType` dan izin hapus diselaraskan untuk role moderasi. |
| **5. Backend API Hardening (`server.ts`)** | 🟢 PASSED | Mengaktifkan `trust proxy = 1` (Vercel), limit JSON `100kb`, pembersihan memori *sliding-window rate limiter*, validasi *magic bytes* biner (PNG/JPEG/PDF) pada `/api/upload`, sanitasi pesan error & `/api/health`, validasi URL `https://` pada notifikasi bukti transfer, serta HTTP Security Headers. |
| **6. Supply Chain & Dependencies** | 🟢 PASSED | Paket tak terpakai dengan CVE tinggi (`xlsx` dan `@google/genai`) telah dihapus (`npm uninstall`). `npm audit fix` per 15 Desember 2026 menutup advisory kritis (`cross-spawn`) dan tinggi pada `react-router-dom` / `websocket-driver` (`0 critical` tersisa). |
| **7. E-Sign Token Isolation (`contract_sign_links`)** | 🟢 PASSED | Kode tautan e-Sign (`GSG-YYYY-XXXXXXXX`) diisolasi ke koleksi terpisah `contract_sign_links` dengan `allow list` hanya untuk pengurus sehingga token tidak terekspos di pembacaan publik `bookings`. |
| **8. PII Isolation & API Origin Guard** | 🟢 PASSED | Jadwal publik dibaca dari proyeksi tersanitasi `public_schedule` (tanpa nomor HP, bukti bayar, TTD, atau nominal); indeks `booking_lookup` memakai hash SHA-256 nomor WA; `allow list` pada `bookings` dikunci khusus pengurus; dan endpoint `/api/upload` serta `/api/notify-admin` dilindungi validasi `Origin`/`Referer`. |

---

## 🔍 Rincian Penguatan Keamanan Lanjutan (15 Desember 2026)

1. **Isolasi Rahasia Tautan E-Sign ke Koleksi `contract_sign_links` (`firestore.rules`, `db.ts`, `ContractSignPage.tsx`, `WhatsAppActionModal.tsx`)**:
   - Menutup risiko di mana pembacaan publik koleksi `bookings` sebelumnya mengekspos field `signToken`. Kini kode tanda tangan elektronik disimpan terisolasi di `contract_sign_links/{signCode}` (`allow get: if true`, `allow list` dikunci hanya untuk role pengurus).
   - Aturan `update` pada `bookings/{docId}` memverifikasi keberadaan dokumen aktif di `contract_sign_links/{signedWithCode}` yang cocok dengan `bookingId`, sambil tetap menjaga kompatibilitas fallback untuk tautan lama.
   - **Penting saat rilis**: Jalankan `firebase deploy --only firestore:rules` (atau perbarui Rules melalui Firebase Console) agar aturan `contract_sign_links` aktif di server produksi.
2. **Proteksi Tabnagging & Sanitasi WhatsApp Fallback**:
   - Menambahkan `'noopener,noreferrer'` pada seluruh `window.open` di `BookingTable.tsx`, `WhatsAppActionModal.tsx`, `RentalCostCalculator.tsx`, dan `PdfPreviewModal.tsx`.
   - Menyamakan pemformatan nomor WhatsApp menggunakan `formatWhatsAppPhoneNumber` pada `BookingTable.tsx` agar terhindar dari duplikasi awalan `6262...`.
3. **Pembaruan Dependensi (`npm audit fix`)**:
   - `npm audit fix` (tanpa `--force`) berhasil menurunkan temuan dari `11` (`1 critical`, `7 high`) menjadi **`6` advisory transitif** (`0 critical`, `4 high` pada `@grpc/grpc-js` di dalam `firebase`, `1 moderate` pada `qs`, dan `1 low` pada `esbuild`).
4. **Isolasi PII Jadwal Publik & Pengamanan Origin API (`public_schedule`, `booking_lookup`, `server.ts`)**:
   - Mengunci `allow list` koleksi `bookings` khusus pengurus sehingga publik hanya menerima `public_schedule` tersanitasi dan melacak booking via `booking_lookup` berbasis kode referensi / hash SHA-256 nomor HP.
   - Menambahkan middleware validasi `Origin` / `Referer` (`src/lib/apiSecurity.ts`) pada `/api/upload` dan `/api/notify-admin` agar endpoint tidak dapat dipanggil langsung dari domain asing.

---

## 🔍 Rincian Perbaikan Keamanan (25 November 2026)

1. **Pencegahan Pemalsuan Status Lunas (`firestore.rules` — `bookings/{docId}`)**:
   - Menutup celah di mana klien publik sebelumnya diizinkan mengirim `paymentStatus: 'paid'`. Kini transisi publik hanya diperbolehkan menuju `paymentStatus == 'verifying'` dari status `unpaid` atau `verifying`, disertai validasi tipe string URL `https://` pada `paymentProofUrl` dan dukungan field `paymentProofUploadedAt`.
2. **RBAC Granular untuk Konfigurasi, Feedback, dan Audit Logs (`firestore.rules`)**:
   - `config/{docId}` membatasi penulisan `whatsapp_gateway` hanya untuk `owner/admin/bendahara` serta melindungi field finansial pada `config/global` dari modifikasi role `editor`.
   - `audit_logs` dibatasi hanya untuk akun dengan role pengurus terverifikasi (`hasAnyRole`), mencegah akun Google eksternal menulis log.
   - `feedback` menambahkan validasi panjang string `eventType` (`<= 100`) dan izin moderasi hapus bagi pengurus berwenang.
3. **Hardening API & Penghapusan Hardcoded Fallback (`server.ts`, `cloudinary.ts`, `whatsappGatewayService.ts`, `vite.config.ts`)**:
   - Memeriksa *magic bytes* file pada `/api/upload` agar file non-PNG/JPEG/PDF tidak lolos meski *Content-Type* dipalsukan.
   - Menghapus *error detail* mentah dan `NODE_ENV` dari respons publik, menambahkan `app.set('trust proxy', 1)`, dan mem-prune entri kedaluwarsa di *rate limiter* untuk mencegah pertumbuhan memori tak terbatas.
   - Menghapus `VITE_SIDOBE_SECRET_KEY`, `GEMINI_API_KEY` dari bundle client, serta fallback preset/cloudName Cloudinary (`dxenprdms` / `gsght2_preset`) dan nomor telepon pribadi `085961194622` dari repositori.
4. **Sanitasi Ekspor CSV & Proteksi Tabnagging**:
   - Menerapkan `sanitizeCsvCell` pada ekspor CSV Publik ([`TransparencyDashboard.tsx`](src/components/TransparencyDashboard.tsx)) dan Admin ([`FinanceManager.tsx`](src/pages/admin/FinanceManager.tsx)).
   - Menambahkan `rel="noopener noreferrer"` ke seluruh tautan eksternal dan `window.open`.

---

## ⚠️ Catatan Arsitektur & Rekomendasi Fase Berikutnya

1. **Upstream Transitive Dependencies (`@grpc/grpc-js` di `firebase` v12, `qs` di `express` v4, `esbuild` dev)**:
   - Pemindaian `npm audit --omit=dev` melaporkan 6 advisory transitif tersisa (`4 high` dari `@grpc/grpc-js` di dalam `@firebase/firestore`, `1 moderate` pada `qs` di `express` v4, dan `1 low` pada `esbuild` dev bundler). Modul `@grpc/grpc-js` adalah transport gRPC Node.js yang tidak dieksekusi di bundle *browser client* React, sedangkan `esbuild` dev vulnerability hanya berlaku untuk *development server* lokal. Pantau pembaruan minor resmi `firebase` & `express` untuk resolusi bebas *breaking change* (jangan gunakan `npm audit fix --force` yang memaksa downgrade ke `firebase@9`).
2. **Isolasi PII Warga pada Koleksi `bookings` (Roadmap Fase 2)**:
   - Saat ini kalender ketersediaan dan fitur pelacakan warga membaca koleksi publik `bookings` dari Firestore client. Sebagai penguatan jangka menengah, disarankan memisahkan atribut identitas sensitif (`nik`, `address`) ke subkoleksi khusus pengurus (`bookings/{id}/private/identity`) atau menyajikan jadwal publik tersanitasi & *lookup* kode pengajuan melalui endpoint backend terautentikasi Firebase Admin SDK sehingga PII warga tidak pernah diunduh ke browser publik.

---

## 📋 Daftar Periksa Pemeliharaan Rutin

1. **Rotasi Kunci Berkala**: Lakukan rotasi berkala Secret Key Cloudinary dan SIDOBE WA Gateway setiap 6 bulan sekali melalui Environment Variables Vercel.
2. **Audit Pengurus Aktif**: Tinjau daftar akun pada `/admin/rules` setiap pergantian pengurus RT untuk mencabut akses akun yang sudah tidak menjabat.
3. **Verifikasi Backup**: Lakukan ekspor cadangan bulanan Laporan Keuangan & Rekap Booking ke Excel (`.xlsx`) secara rutin.
