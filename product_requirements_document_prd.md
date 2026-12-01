# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Sistem Manajemen Kos & Properti Sewa Terintegrasi (`db_kos_properti`)

- **Versi Dokumen:** 1.0.0 (Tahap 2 — Implementasi Aplikasi)
- **Target Stack:** Laravel 13, Blade (Root & Cetak Dokumen), Inertia.js (React + TypeScript), Tailwind CSS v4, MariaDB 10.6+/11.x
- **Arsitektur Database:** Database-First (Logika inti, konkurensi, agregasi tagihan, dan validasi dijaga penuh oleh Stored Procedure, Function, Trigger, View, dan Event di MariaDB)

---

## 1. Ringkasan Eksekutif & Batasan Arsitektur

Aplikasi ini adalah antarmuka manajemen operasional dan portal penghuni untuk pengelolaan multi-properti kos dengan kepemilikan berbeda. Sesuai aturan integritas RDBMS Tahap 2:
1. **Zero Schema Mutation:** Struktur 14 tabel dari `02_ddl.sql` dan objek dari `03_objek.sql` dipakai apa adanya tanpa mengubah kolom atau menghapus constraint. Migrasi Laravel hanya bertugas memuat file SQL Tahap 1 atau mengelola tabel internal framework (`sessions`, `cache`, `jobs`) secara terpisah jika diperlukan.
2. **Database-Enforced Business Logic:** Laravel dilarang menghitung ulang saldo tagihan, status lunas, prorata sewa, atau validasi bentrok kamar di Controller. Seluruh mutasi transaksi wajib memanggil Stored Procedure (`CALL sp_...`).
3. **Graceful SQLSTATE Handling:** Setiap penolakan dari `SIGNAL SQLSTATE '45000'` di Trigger/SP harus ditangkap oleh Exception Handler Laravel dan dikonversi menjadi pesan validasi/toast yang bersih di antarmuka Inertia.js.
4. **Pemisahan Koneksi & Hak Akses (Least Privilege):**
   - Koneksi utama `mariadb` menggunakan user `kos_aplikasi` (CRUD operasional + `EXECUTE` SP/Function; mendukung konfigurasi `read` replica dan `write` master).
   - Koneksi analitik `mariadb_laporan` menggunakan user `kos_laporan` (akses `SELECT` terbatas hanya pada 6 `VIEW` laporan).

---

## 2. Matriks Peran Pengguna & Hak Akses (RBAC)

Autentikasi terpusat pada tabel `akun_pengguna` (`akun_id`, `username`, `email`, `password_hash`, `peran`, `status_aktif`) dengan 4 peran:

| Peran (`peran`) | Koneksi DB | Ruang Lingkup Akses & Fitur Utama |
| :--- | :--- | :--- |
| **ADMIN** | `kos_aplikasi` & `kos_laporan` | Akses penuh seluruh master data, kontrak, tagihan, pembayaran, manajemen keluhan, seluruh laporan, serta halaman Audit Log (`log_aktivitas_sistem`). |
| **OPERATOR** | `kos_aplikasi` & `kos_laporan` | Mengelola penyewa, membuat kontrak baru, input meter listrik bulanan, memicu generate tagihan, menerima pembayaran cicilan, dan menindaklanjuti keluhan penyewa. |
| **PEMILIK** | `kos_laporan` | Portal khusus pemilik properti: melihat profil penyewa di propertinya sendiri via `vw_penyewa_per_pemilik` (filter `pemilik_akun_id = Auth::id()`), okupansi gedung miliknya, dan ringkasan pendapatan. |
| **PENYEWA** | `kos_aplikasi` & `kos_laporan` | Portal penghuni mandiri: melihat detail kontrak aktif & rincian tagihan via `vw_portal_tagihan_penyewa`, membayar cicilan mandiri (`sp_penyewa_bayar_cicilan`), dan mengajukan/memantau tiket keluhan (`sp_penyewa_ajukan_keluhan`). |

---

## 3. Alur Sistem & Spesifikasi Fungsional Modul

### Modul 1: Autentikasi & Pengalihan Berbasis Peran
- **Alur:** Pengguna login dengan `email` atau `username` + `password` (Bcrypt pada kolom `password_hash`).
- **Validasi:** Memeriksa `status_aktif = 1`. Setelah sukses, Inertia mengarahkan otomatis ke dashboard spesifik peran (`/admin/dashboard`, `/owner/dashboard`, atau `/tenant/dashboard`).

### Modul 2: CRUD 4 Data Master Utama
1. **Master Pemilik Properti (`pemilik_properti`):** Kelola data pemilik, rekening pencairan, serta penautan akun login (`peran = 'PEMILIK'`).
2. **Master Unit Properti Bertingkat (`unit_properti`):** Manajemen hierarki pohon 3 tingkat (`GEDUNG` $\rightarrow$ `LANTAI` $\rightarrow$ `KAMAR`) menggunakan self-referencing `induk_unit_id`, tarif kWh per properti, harga sewa bulanan, dan status unit (`TERSEDIA`, `TERISI`, `PERBAIKAN`, `NONAKTIF`).
3. **Master Fasilitas (`master_fasilitas` & `unit_fasilitas`):** Kelola katalog fasilitas tambahan (WiFi, Laundry, Parkir Mobil, Cleaning) beserta alokasi fasilitas bawaan per kamar.
4. **Master Penyewa (`penyewa`):** Registrasi data identitas penyewa (NIK 16 digit unik, kontak darurat) sekaligus pembuatan akun login (`peran = 'PENYEWA'`).

### Modul 3: Proses Bisnis Inti 1 — Kontrak Sewa & Pencegahan Bentrok Kamar
- **Alur Pembuatan Kontrak:**
  1. Operator memilih unit bertipe `KAMAR` yang tersedia, penyewa, rentang tanggal (`tanggal_mulai` s/d `tanggal_selesai`), harga disepakati, deposit awal, dan fasilitas tambahan (`kontrak_fasilitas`).
  2. Backend mengeksekusi `DB::statement('CALL sp_buat_kontrak_sewa(...)')`.
  3. Di dalam MariaDB, baris `unit_properti` dikunci (`SELECT ... FOR UPDATE`), `trg_bi_kontrak_validasi` memvalidasi tipe kamar dan mendeteksi tumpang tindih periode, menyimpan `kontrak_sewa` & `deposit_kontrak`, mengubah status kamar menjadi `TERISI`, dan mencatat ke `log_aktivitas_sistem`.
- **Uji Konkurensi UI:** Jika dua operator mengirimkan kontrak pada kamar dan periode bentrok di detik yang sama, sesi kedua menerima pesan penolakan bersih dari `SQLSTATE 45000` tanpa data ganda.

### Modul 4: Pencatatan Meter Listrik & Siklus Tagihan Otomatis
- **Input Meter Listrik (`pencatatan_meter_listrik`):** Operator menginput `meter_awal` dan `meter_akhir` per kamar per `periode_bulan` (`YYYY-MM`). Trigger `trg_bi_meter_listrik_validasi` otomatis menolak jika angka meter mundur dari periode sebelumnya. Kolom `pemakaian_kwh` dihitung otomatis oleh database (`GENERATED ALWAYS AS`).
- **Generate Tagihan Bulanan:** Berjalan otomatis via MariaDB Event `evt_generate_tagihan_tanggal_1` setiap tanggal 1, serta dapat dipicu manual oleh Admin/Operator via `CALL sp_generate_tagihan_bulanan(periode, akun_id)`. Menggunakan `fn_hitung_sewa_prorata` untuk bulan pertama/terakhir kontrak dan `INSERT IGNORE` + `UNIQUE (kontrak_id, periode_bulan)` agar eksekusi berulang bersifat idempoten (tidak menggandakan tagihan).

### Modul 5: Proses Bisnis Inti 2 — Pembayaran Cicilan (Operator & Portal Penyewa)
- **Alur Operator:** Memanggil `CALL sp_bayar_tagihan_cicilan(...)` untuk pembayaran tunai/transfer di loket.
- **Alur Penyewa (Self-Service):** Penyewa membuka daftar tagihannya dari `vw_portal_tagihan_penyewa`, memilih tagihan berstatus `BELUM` atau `SEBAGIAN`, memasukkan nominal cicilan dan bukti bayar, lalu backend memanggil `CALL sp_penyewa_bayar_cicilan(Auth::id(), ...)`.
- **Mekanisme Database:** Baris `tagihan_bulanan` dikunci (`FOR UPDATE`), validasi kepemilikan dan batas maksimal `sisa_tagihan` dijalankan, dan trigger `trg_ai_pembayaran_ringkasan` otomatis memperbarui `total_terbayar`, `sisa_tagihan`, dan status tagihan (`SEBAGIAN` / `LUNAS`).

### Modul 6: Portal Keluhan & Perbaikan Fasilitas (`keluhan_penyewa`)
- **Penyewa:** Mengajukan tiket keluhan pada kontrak aktif melalui `CALL sp_penyewa_ajukan_keluhan(...)` (kategori, judul, deskripsi, prioritas) dan memantau progres penyelesaiannya.
- **Operator/Admin:** Memperbarui status tiket (`DIAJUKAN` $\rightarrow$ `DIPROSES` $\rightarrow$ `SELESAI`/`DITOLAK`) beserta catatan teknisi.

### Modul 7: Laporan Analitik (`kos_laporan`) & Audit Trail
Seluruh halaman laporan membaca via koneksi `mariadb_laporan` dengan pagination dan filter:
1. **Laporan Okupansi Gedung & Lantai** (`vw_okupansi_properti` + Recursive CTE hierarki properti).
2. **Laporan Umur Piutang / Aging Receivable** (`vw_umur_piutang`: kategori `0-30 Hari`, `31-60 Hari`, `> 60 Hari`).
3. **Laporan Pemakaian Listrik Bulanan** (`vw_pemakaian_listrik_bulanan` + Window Function peringkat & tren pemakaian).
4. **Laporan Peringkat Properti per Pendapatan & Data Penyewa Tersamar** (`vw_penyewa_terbatas` dengan NIK & No. HP dimasking, serta `vw_penyewa_per_pemilik` khusus login Pemilik).
5. **Halaman Riwayat & Audit Log:** Menampilkan catatan dari tabel partisi `log_aktivitas_sistem` dengan filter tabel, aksi, rentang waktu, dan pelaku.

---

## 4. Desain Antarmuka (UI/UX Specification)

- **Gaya Visual:** Clean Minimalist SaaS terinspirasi **Linear**, **Vercel**, dan **Stripe** (mendukung Dark Mode & Light Mode).
- **Palet Warna:**
  - Background Light: `#FAFAFA` / Surface `#FFFFFF` / Border `#E4E4E7`
  - Background Dark: `#09090B` / Surface `#121215` / Border `#27272A`
  - Primary Accent: `#EA580C` (Orange 600) & Hover `#F97316` (Orange 500)
  - Status Semantik: Emerald (`LUNAS` / `TERSEDIA`), Amber (`SEBAGIAN` / `DIPROSES`), Rose (`BELUM` / `TINGGI` / `PERBAIKAN`).
- **Tipografi:** `Outfit` untuk heading & UI, `JetBrains Mono` untuk nomor kontrak, kode tagihan, nominal rupiah, angka kWh meteran, dan kode SQLSTATE/log.
- **Komponen Khusus:** Toast notifikasi otomatis (auto-dismiss) untuk feedback transaksi SP, badge status monospaced, serta tampilan cetak invoice tagihan berbasis Blade (`resources/views/print/invoice.blade.php`).