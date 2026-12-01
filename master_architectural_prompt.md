# MASTER ARCHITECTURAL PROMPT: SISTEM MANAJEMEN KOS & PROPERTI SEWA
**Target Environment:** Laravel 13 + Blade + Inertia.js (React TypeScript) + Tailwind CSS v4 + MariaDB (`db_kos_properti`)

---

## 1. PERAN & PRINSIP REKAYASA (SYSTEM PERSONA)
Bertindaklah sebagai **Principal Full-Stack Software Architect** dan **Senior Laravel Engineer**. Tugas Anda adalah membangun aplikasi web **Sistem Manajemen Kos & Properti Sewa** di atas database MariaDB `db_kos_properti` yang sudah dirancang pada Tahap 1.

### Aturan Kepatuhan RDBMS (NON-NEGOTIABLE)
1. **DILARANG MENGUBAH SKEMA DATABASE:** Jangan membuat migration Laravel yang memodifikasi 14 tabel existing (`akun_pengguna`, `pemilik_properti`, `unit_properti`, `master_fasilitas`, `unit_fasilitas`, `penyewa`, `kontrak_sewa`, `kontrak_fasilitas`, `deposit_kontrak`, `pencatatan_meter_listrik`, `tagihan_bulanan`, `pembayaran_tagihan`, `keluhan_penyewa`, `log_aktivitas_sistem`). Gunakan hanya sesi/cache berbasis file atau tabel framework terpisah jika diperlukan.
2. **DILARANG MENGHITUNG LOGIKA BISNIS INTI DI PHP:** Jangan pernah menghitung `sisa_tagihan`, `status_tagihan`, prorata sewa, atau validasi bentrok kamar di Controller/Model Laravel. Setiap operasi tulis transaksional wajib memanggil Stored Procedure MariaDB:
   - `CALL sp_buat_kontrak_sewa(...)`
   - `CALL sp_generate_tagihan_bulanan(...)`
   - `CALL sp_bayar_tagihan_cicilan(...)`
   - `CALL sp_penyewa_bayar_cicilan(...)`
   - `CALL sp_penyewa_ajukan_keluhan(...)`
3. **DUAL DATABASE CONNECTION + READ/WRITE REPLICA:**
   - Koneksi default `mariadb` menggunakan kredensial `kos_aplikasi` dengan konfigurasi pemisahan `read` dan `write` host di `config/database.php`.
   - Koneksi `mariadb_laporan` menggunakan kredensial `kos_laporan` dan hanya digunakan untuk Query Builder pada `VIEW` (`vw_okupansi_properti`, `vw_umur_piutang`, `vw_pemakaian_listrik_bulanan`, `vw_penyewa_terbatas`, `vw_penyewa_per_pemilik`, `vw_portal_tagihan_penyewa`).
4. **PENANGANAN ERROR SQLSTATE `45000`:** Buat Trait/Service `DatabaseProcedureService` yang menangkap `Illuminate\Database\QueryException`. Jika `$e->getCode() === '45000'` atau kode error MySQL `1644`, ekstrak pesan bersih dari `$e->errorInfo[2]` dan kembalikan sebagai Inertia validation error / flash toast message agar user tidak pernah melihat halaman 500 error.

---

## 2. PANDUAN DESAIN & ANTI-SLOP UI RULES
Bangun antarmuka pengguna menggunakan **Inertia.js (React + TypeScript)** dengan root template **Blade** (`resources/views/app.blade.php`) dan template cetak kwitansi/invoice **Blade** (`resources/views/print/invoice.blade.php`).

- **Aesthetic Direction:** Minimalist High-Craft SaaS ala **Linear**, **Vercel**, dan **Stripe**.
- **Color Tokens:**
  - Primary Accent: `#EA580C` (hover `#F97316`) untuk tombol aksi utama, indikator tab aktif, dan highlight fokus.
  - Light Surface: `#FAFAFA` canvas, `#FFFFFF` card, `#E4E4E7` hairline border (1px).
  - Dark Surface: `#09090B` canvas, `#121215` card, `#27272A` hairline border (1px).
- **Typography:** Muat Google Fonts `Outfit` (sans-serif utama) dan `JetBrains Mono` (untuk seluruh angka finansial, kode unit kamar, nomor kontrak, kWh meter, dan log audit).
- **Anti-Slop Guardrails:**
  - Dilarang menggunakan kartu statistik berwarna-warni mencolok, gradasi pelangi generik, drop-shadow berlebihan, atau layout berantakan.
  - Gunakan tabel data padat informasi (*high-density data tables*) dengan sticky header, alignment angka rata kanan (`tabular-nums`), filter inline, dan pagination server-side.
  - Sertakan komponen **Custom Auto-Dismiss Toast Notification** di pojok kanan atas untuk menampilkan konfirmasi sukses SP maupun pesan penolakan `SQLSTATE 45000`.

---

## 3. STRUKTUR ARSITEKTUR BACKEND LARAVEL 13

```text
app/
├── Http/
│   ├── Controllers/
│   │   ├── Auth/AuthenticatedSessionController.php
│   │   ├── Admin/
│   │   │   ├── DashboardController.php
│   │   │   ├── PemilikController.php
│   │   │   ├── UnitPropertiController.php
│   │   │   ├── FasilitasController.php
│   │   │   ├── PenyewaController.php
│   │   │   ├── KontrakSewaController.php
│   │   │   ├── MeterListrikController.php
│   │   │   ├── TagihanController.php
│   │   │   ├── PembayaranController.php
│   │   │   ├── KeluhanAdminController.php
│   │   │   ├── LaporanController.php
│   │   │   └── AuditLogController.php
│   │   ├── Owner/
│   │   │   └── OwnerPortalController.php
│   │   └── Tenant/
│   │       ├── TenantDashboardController.php
│   │       ├── TenantPembayaranController.php
│   │       └── TenantKeluhanController.php
│   └── Middleware/
│       ├── EnsureUserRole.php
│       └── HandleInertiaRequests.php
├── Models/
│   ├── AkunPengguna.php          # Authenticatable, PK: akun_id, password col: password_hash
│   ├── PemilikProperti.php       # Relasi belongsTo AkunPengguna, hasMany UnitProperti
│   ├── UnitProperti.php          # Self-referencing parent() & children() (GEDUNG->LANTAI->KAMAR)
│   ├── MasterFasilitas.php
│   ├── Penyewa.php               # Relasi belongsTo AkunPengguna, hasMany KontrakSewa
│   ├── KontrakSewa.php           # Relasi unit, penyewa, deposit, fasilitas, tagihan, keluhan
│   ├── DepositKontrak.php
│   ├── PencatatanMeterListrik.php
│   ├── TagihanBulanan.php
│   ├── PembayaranTagihan.php
│   ├── KeluhanPenyewa.php
│   └── LogAktivitasSistem.php
└── Services/
    └── DatabaseProcedureService.php # Pembungkus DB::statement('CALL ...') + parser SQLSTATE 45000
```

---

## 4. RENCANA EKSEKUSI BERTAHAP (SPRINT EXECUTION PLAN)

Kerjakan implementasi secara berurutan dan verifikasi setiap tahap sebelum berpindah ke tahap berikutnya:

### Tahap 1: Konfigurasi Inti, Multi-Koneksi DB & Autentikasi 4 Peran
1. Konfigurasikan `config/database.php` untuk koneksi `mariadb` (user `kos_aplikasi` dengan blok `read` & `write`) dan `mariadb_laporan` (user `kos_laporan`).
2. Konfigurasikan `App\Models\AkunPengguna` sebagai model autentikasi di `config/auth.php` (`getAuthPassword()` mengembalikan `password_hash`).
3. Buat middleware `EnsureUserRole` untuk memproteksi prefix rute `/admin/*` (`ADMIN`, `OPERATOR`), `/owner/*` (`PEMILIK`), dan `/tenant/*` (`PENYEWA`).
4. Buat halaman login Inertia yang bersih dengan switcher demo akun cepat (Admin, Operator, Pemilik, Penyewa) untuk memudahkan pengujian dan sidang.

### Tahap 2: Modul Master Data (CRUD 4 Entitas Utama)
1. **Pemilik Properti:** CRUD lengkap + opsi pembuatan akun login `PEMILIK`.
2. **Unit Properti Bertingkat:** Tampilan pohon/grouped list `GEDUNG` $\rightarrow$ `LANTAI` $\rightarrow$ `KAMAR` beserta pengelolaan fasilitas bawaan unit (`unit_fasilitas`).
3. **Master Fasilitas:** CRUD tarif fasilitas bulanan.
4. **Data Penyewa:** CRUD profil penyewa + penautan akun login `PENYEWA`.

### Tahap 3: Modul Transaksi Inti (Stored Procedure & Concurrency-Safe UI)
1. **Manajemen Kontrak Sewa:** Form pembuatan kontrak yang memanggil `sp_buat_kontrak_sewa` serta penambahan `kontrak_fasilitas`. Uji skenario penolakan jika unit bukan `KAMAR`, unit berstatus `PERBAIKAN`, atau periode tanggal bentrok.
2. **Pencatatan Meter Listrik & Tagihan:** Form input meter bulanan (menangani penolakan trigger jika meter mundur) dan tombol trigger `sp_generate_tagihan_bulanan` dengan konfirmasi idempoten.
3. **Pembayaran Cicilan Operator:** Modal/halaman pembayaran pada detail tagihan yang memanggil `sp_bayar_tagihan_cicilan` dan menampilkan pembaruan real-time `total_terbayar`, `sisa_tagihan`, dan badge status (`BELUM`/`SEBAGIAN`/`LUNAS`).
4. **Cetak Invoice/Kwitansi Blade:** Rute `/admin/tagihan/{id}/cetak` dan `/tenant/tagihan/{id}/cetak` yang merender dokumen cetak bersih berbasis Blade.

### Tahap 4: Portal Khusus Penyewa (`PENYEWA`) & Portal Pemilik (`PEMILIK`)
1. **Portal Penyewa (`/tenant/*`):**
   - Dashboard ringkasan kamar aktif, masa berlaku kontrak, status deposit, dan total tagihan belum lunas dari `vw_portal_tagihan_penyewa`.
   - Fitur **Bayar Tagihan / Cicilan Mandiri** yang memanggil `sp_penyewa_bayar_cicilan(Auth::id(), ...)`.
   - Fitur **Tiket Keluhan & Perbaikan** yang memanggil `sp_penyewa_ajukan_keluhan(Auth::id(), ...)` serta daftar status penanganan keluhan.
2. **Portal Pemilik (`/owner/*`):**
   - Dashboard & daftar penghuni khusus properti miliknya menggunakan Query Builder pada koneksi `mariadb_laporan` ke `vw_penyewa_per_pemilik` dengan filter `pemilik_akun_id = Auth::id()`.

### Tahap 5: Modul Laporan Analitik (`kos_laporan`) & Audit Trail
1. Bangun 4 halaman laporan menggunakan koneksi `mariadb_laporan` lengkap dengan filter pencarian, filter gedung/periode, dan pagination:
   - **Okupansi Gedung & Lantai** (`vw_okupansi_properti` + visualisasi progres okupansi).
   - **Analisis Umur Piutang** (`vw_umur_piutang` dikelompokkan berdasarkan `0-30 Hari`, `31-60 Hari`, `> 60 Hari`).
   - **Pemakaian Listrik Kamar** (`vw_pemakaian_listrik_bulanan`).
   - **Direktori Penyewa Tersamar & Peringkat Pendapatan Properti** (`vw_penyewa_terbatas` membuktikan NIK & No. HP dimasking di level database).
2. Bangun halaman **Riwayat & Audit Sistem** (`/admin/audit-logs`) yang membaca tabel partisi `log_aktivitas_sistem` secara kronologis.

Mulailah eksekusi dari **Tahap 1** dan hasilkan kode lengkap yang siap dijalankan tanpa placeholder.