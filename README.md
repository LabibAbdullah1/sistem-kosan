# Sistem Manajemen Kos & Properti Sewa (`db_kos_properti`)

Aplikasi manajemen operasional kos multi-pemilik dan portal penghuni berbasis **Laravel 13**, **Inertia.js (React + TypeScript)**, **Blade**, **Tailwind CSS v4**, dan **MariaDB**. Seluruh logika bisnis inti, validasi konkurensi, perhitungan prorata, serta agregasi tagihan dijaga langsung di level database melalui Stored Procedure, Function, Trigger, View, dan Event.

---

## 1. Stack Teknologi & Arsitektur

- **Backend:** Laravel 13 (PHP 8.4)
- **Frontend:** Inertia.js v3, React, TypeScript, Tailwind CSS v4, Lucide React
- **Cetak Dokumen:** Blade Template (`resources/views/print/invoice.blade.php`)
- **Database:** MariaDB (`db_kos_properti`)

### Prinsip Arsitektur Database-First
1. **Pemisahan Koneksi & Least Privilege (`config/database.php`):**
   - `mariadb`: Menggunakan user `kos_aplikasi` dengan pemisahan blok host `read` dan `write` untuk seluruh operasi CRUD dan eksekusi Stored Procedure (`CALL sp_...`).
   - `mariadb_laporan`: Menggunakan user `kos_laporan` dengan hak akses `SELECT` terbatas hanya pada 6 `VIEW` laporan dan portal.
   - Session dan cache Laravel menggunakan driver `file` agar tidak mengubah skema tabel domain.
2. **Penanganan `SQLSTATE 45000` (`app/Services/DatabaseProcedureService.php`):**
   - Setiap penolakan dari Trigger atau Stored Procedure (`SIGNAL SQLSTATE '45000'` / error MySQL `1644`) ditangkap dari `QueryException`, dibersihkan pesannya, dan dikonversi menjadi `ValidationException` yang tampil sebagai toast notifikasi di UI tanpa error HTTP 500.

---

## 2. Peran Pengguna & Matriks Hak Akses

Autentikasi terpusat pada tabel `akun_pengguna` (`akun_id`, `username`, `email`, `password_hash`, `peran`, `status_aktif`) dan diproteksi oleh middleware `EnsureUserRole`.

### A. Tamu / Publik (`guest`)
Pengguna yang belum masuk ke sistem dapat mengakses:
- **Landing Page (`/`):** Informasi ringkas sistem, jumlah gedung dan kamar tersedia secara langsung, katalog kamar unggulan beserta tarif sewa dan tarif listrik per kWh, serta ringkasan portal peran.
- **Masuk (`/login`):** Login menggunakan `email` atau `username` serta tombol isi cepat akun uji coba.
- **Registrasi Penyewa Baru (`/register`):** Pendaftaran mandiri calon penyewa yang membuat baris `akun_pengguna` (`peran = 'PENYEWA'`) dan profil `penyewa` secara atomik, lalu otomatis masuk ke `/tenant/dashboard`.

### B. Admin (`ADMIN`)
Memiliki akses penuh ke seluruh modul operasional, master data, transaksi, laporan, dan audit sistem:
- **Dashboard Operasional (`/admin/dashboard`):** Ringkasan okupansi kamar, kontrak aktif, total piutang berjalan, keluhan terbuka, dan tagihan terbaru.
- **Master Data:**
  - Pemilik Properti (`/admin/pemilik`): CRUD data pemilik, rekening pencairan, dan pembuatan akun login `PEMILIK`.
  - Unit Properti (`/admin/unit`): Pengelolaan hierarki `GEDUNG -> LANTAI -> KAMAR`, tarif kWh, harga sewa, status unit (`TERSEDIA`, `TERISI`, `PERBAIKAN`, `NONAKTIF`), dan fasilitas bawaan kamar (`unit_fasilitas`).
  - Master Fasilitas (`/admin/fasilitas`): Katalog fasilitas bulanan (WiFi, laundry, parkir, cleaning).
  - Data Penyewa (`/admin/penyewa`): CRUD identitas penyewa (NIK 16 digit unik, kontak darurat) dan akun login `PENYEWA`.
- **Transaksi Inti:**
  - Kontrak Sewa (`/admin/kontrak`): Pembuatan kontrak melalui `sp_buat_kontrak_sewa` dan perubahan status kontrak (`SELESAI` / `DIBATALKAN`).
  - Meter Listrik (`/admin/meter-listrik`): Input `meter_awal` dan `meter_akhir` per periode `YYYY-MM`.
  - Tagihan & Pembayaran (`/admin/tagihan`, `/admin/tagihan/{id}`, `/admin/tagihan/{id}/cetak`): Generate tagihan bulanan idempoten via `sp_generate_tagihan_bulanan`, catat pembayaran langsung via `sp_bayar_tagihan_cicilan`, dan cetak invoice Blade.
  - Konfirmasi Pembayaran (`/admin/konfirmasi-pembayaran`): Memeriksa gambar bukti bayar yang diunggah penyewa, lalu mengesahkan (`DIKONFIRMASI`) atau menolak (`DITOLAK`) melalui `sp_konfirmasi_pembayaran_penyewa`.
- **Keluhan Penghuni (`/admin/keluhan`):** Menindaklanjuti tiket keluhan (`DIAJUKAN`, `DIPROSES`, `SELESAI`, `DITOLAK`) beserta catatan petugas.
- **Laporan Analitik (`kos_laporan`):**
  - Okupansi Properti (`/admin/laporan/okupansi` -> `vw_okupansi_properti`)
  - Umur Piutang (`/admin/laporan/piutang` -> `vw_umur_piutang`)
  - Pemakaian Listrik (`/admin/laporan/listrik` -> `vw_pemakaian_listrik_bulanan`)
  - Direktori Penyewa Tersamar (`/admin/laporan/penyewa` -> `vw_penyewa_terbatas`)
- **Audit Log Sistem (`/admin/audit-logs`, khusus `ADMIN`):** Menampilkan log kronologis dari tabel partisi `log_aktivitas_sistem` dengan filter tabel, aksi, dan kata kunci.

### C. Operator (`OPERATOR`)
Memiliki seluruh hak akses operasional dan laporan yang sama dengan `ADMIN` (`/admin/dashboard`, master data, kontrak, meter listrik, tagihan, konfirmasi pembayaran, keluhan, dan 4 halaman laporan), **kecuali** halaman Audit Log Sistem (`/admin/audit-logs` akan mengembalikan `403`).

### D. Pemilik Properti (`PEMILIK`)
Aplikasi ini mendukung **multi-pemilik** yang propertinya dikelola oleh satu pengelola. Setiap akun `PEMILIK` diarahkan ke `/owner/dashboard` dan hanya dapat melihat data penyewa pada properti miliknya sendiri melalui `vw_penyewa_per_pemilik` (difilter `pemilik_akun_id = Auth::id()` pada koneksi `mariadb_laporan`).

### E. Penyewa (`PENYEWA`)
Setiap penghuni memiliki portal mandiri pada prefix `/tenant/*`:
- **Ringkasan Kamar (`/tenant/dashboard`):** Menampilkan kode kamar aktif, detail kontrak, status deposit jaminan, dan total tagihan belum lunas.
- **Tagihan & Cicilan (`/tenant/tagihan`):**
  - Melihat rincian tagihan dari `vw_portal_tagihan_penyewa` dan mencetak invoice (`/tenant/tagihan/{id}/cetak`).
  - Mengunggah gambar bukti pembayaran (`JPG`, `PNG`, `WEBP`) beserta nominal dan metode (`QRIS`, `TRANSFER_BANK`, `VIRTUAL_ACCOUNT`).
  - Selama belum dikonfirmasi oleh Admin/Operator, pengajuan berstatus `MENUNGGU_KONFIRMASI` dan belum mengurangi `sisa_tagihan`.
- **Tiket Keluhan (`/tenant/keluhan`):** Mengajukan keluhan perbaikan pada kontrak `AKTIF` melalui `sp_penyewa_ajukan_keluhan` dan memantau catatan penanganan petugas.

---

## 3. Alur Proses Bisnis Utama

### 1. Kontrak Sewa & Pencegahan Bentrok
- Pembuatan kontrak memanggil `CALL sp_buat_kontrak_sewa(...)` yang mengunci baris kamar (`SELECT ... FOR UPDATE`).
- Trigger `trg_bi_kontrak_validasi` memastikan:
  - Unit bertipe `KAMAR` dan tidak berstatus `PERBAIKAN` atau `NONAKTIF`.
  - Tidak ada kontrak `AKTIF` lain pada kamar dan rentang tanggal yang bertabrakan.
  - **Satu akun penyewa hanya dapat memiliki satu kontrak kamar `AKTIF`** pada waktu yang bersamaan.
- Setelah berhasil, deposit awal disimpan ke `deposit_kontrak`, status kamar berubah menjadi `TERISI`, dan aktivitas dicatat ke `log_aktivitas_sistem`.

### 2. Pencatatan Meter Listrik & Tagihan Bulanan
- Input meter bulanan divalidasi oleh `trg_bi_meter_listrik_validasi` agar `meter_akhir >= meter_awal` dan `meter_awal` tidak lebih kecil dari `meter_akhir` periode sebelumnya.
- Kolom `pemakaian_kwh` dihitung otomatis oleh database (`GENERATED ALWAYS AS (meter_akhir - meter_awal) STORED`).
- Penerbitan tagihan berjalan otomatis setiap tanggal 1 via Event `evt_generate_tagihan_tanggal_1` atau dipicu manual via `CALL sp_generate_tagihan_bulanan(periode, akun_id)`. Fungsi `fn_hitung_sewa_prorata` menghitung sewa prorata harian untuk bulan pertama/terakhir, dan `INSERT IGNORE` + `UNIQUE (kontrak_id, periode_bulan)` menjamin proses bersifat idempoten.

### 3. Pembayaran Cicilan & Konfirmasi Admin
- **Pembayaran langsung di loket (Admin/Operator):** Memanggil `CALL sp_bayar_tagihan_cicilan(...)`. Validasi sisa tagihan dijaga oleh `trg_bi_pembayaran_validasi` dan saldo diperbarui otomatis oleh `trg_ai_pembayaran_ringkasan` (`BELUM` -> `SEBAGIAN` -> `LUNAS`).
- **Pembayaran mandiri tanpa tatap muka (Penyewa):**
  1. Penyewa mengunggah foto bukti transfer/QRIS pada `/tenant/tagihan` -> tersimpan di `pengajuan_pembayaran` dengan status `MENUNGGU_KONFIRMASI`.
  2. Admin/Operator meninjau foto bukti pada `/admin/konfirmasi-pembayaran` lalu memanggil `CALL sp_konfirmasi_pembayaran_penyewa(...)`.
  3. Jika `DIKONFIRMASI`, prosedur memasukkan pembayaran resmi ke `pembayaran_tagihan`, memicu `trg_ai_pembayaran_ringkasan` untuk memperbarui status tagihan, dan mengubah status pengajuan menjadi `DIKONFIRMASI`.
  4. Jika `DITOLAK`, pengajuan ditandai `DITOLAK` beserta alasan penolakan tanpa mengubah saldo tagihan.

---

## 4. Objek Database (`database/sql/`)

- `database/sql/ddl.sql`: 15 tabel (`akun_pengguna`, `pemilik_properti`, `unit_properti`, `master_fasilitas`, `unit_fasilitas`, `penyewa`, `kontrak_sewa`, `kontrak_fasilitas`, `deposit_kontrak`, `pencatatan_meter_listrik`, `tagihan_bulanan`, `pembayaran_tagihan`, `pengajuan_pembayaran`, `keluhan_penyewa`, `log_aktivitas_sistem` dengan `PARTITION BY RANGE`), constraint `CHECK`/`UNIQUE`/FK, serta 3 composite index.
- `database/sql/object.sql`:
  - 1 Function: `fn_hitung_sewa_prorata`
  - 5 Trigger: `trg_bi_kontrak_validasi`, `trg_bi_meter_listrik_validasi`, `trg_bi_pembayaran_validasi`, `trg_ai_pembayaran_ringkasan`, `trg_au_kontrak_audit_log`
  - 6 Stored Procedure: `sp_buat_kontrak_sewa`, `sp_generate_tagihan_bulanan`, `sp_bayar_tagihan_cicilan`, `sp_penyewa_bayar_cicilan`, `sp_penyewa_ajukan_keluhan`, `sp_konfirmasi_pembayaran_penyewa`
  - 6 View: `vw_penyewa_terbatas`, `vw_okupansi_properti`, `vw_umur_piutang`, `vw_pemakaian_listrik_bulanan`, `vw_penyewa_per_pemilik`, `vw_portal_tagihan_penyewa`
  - 1 Event: `evt_generate_tagihan_tanggal_1`
  - 3 User Database: `kos_aplikasi`, `kos_laporan`, `kos_admin`
- `database/sql/seed.sql`: Data awal akun 4 peran, 2 pemilik berbeda, 2 gedung (14 unit), fasilitas, penyewa, kontrak, meter listrik, tagihan, dan SP generator data uji massal (`sp_seed_massal_transaksi`).

---

## 5. Akun Uji Coba (`seed.sql`)

Seluruh akun bawaan menggunakan kata sandi `password123`:

| Peran | Username | Email | Halaman Tujuan |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `system_cron` | `admin@kosproperti.id` | `/admin/dashboard` |
| `OPERATOR` | `admin_rizky` | `operator1@kosproperti.id` | `/admin/dashboard` |
| `OPERATOR` | `admin_nadia` | `operator2@kosproperti.id` | `/admin/dashboard` |
| `PEMILIK` | `owner_hendra` | `hendra@kosproperti.id` | `/owner/dashboard` |
| `PEMILIK` | `owner_siti` | `siti@kosproperti.id` | `/owner/dashboard` |
| `PENYEWA` | `tenant_fauzan` | `fauzan@email.com` | `/tenant/dashboard` |
| `PENYEWA` | `tenant_rina` | `rina.k@email.com` | `/tenant/dashboard` |
| `PENYEWA` | `tenant_dimas` | `dimas.p@email.com` | `/tenant/dashboard` |

---

## 6. Menjalankan & Menguji Aplikasi Secara Lokal

1. Pastikan MariaDB sudah memuat `database/sql/ddl.sql`, `database/sql/object.sql`, dan `database/sql/seed.sql`, serta konfigurasi `.env` mengarah ke `db_kos_properti` (`kos_aplikasi` & `kos_laporan`).
2. Jalankan build frontend dan server lokal:
   ```sh
   npm run build
   php artisan serve
   ```
3. Jalankan pemeriksaan TypeScript dan suite pengujian PHPUnit:
   ```sh
   npx tsc --noEmit
   php artisan test --filter=SistemKosanTest
   ```
