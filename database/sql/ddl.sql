-- ============================================================================
-- FILE: 02_ddl.sql
-- PROYEK 11: SISTEM MANAJEMEN KOS & PROPERTI SEWA (DENGAN ROLE PENYEWA)
-- TARGET RDBMS: MariaDB 10.6+ / 11.x (InnoDB, utf8mb4)
-- ============================================================================

DROP DATABASE IF EXISTS db_kos_properti;
CREATE DATABASE db_kos_properti
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE db_kos_properti;

-- 1. Tabel Akun Pengguna Sistem (Admin, Operator, Pemilik Properti, Penyewa)
CREATE TABLE akun_pengguna (
    akun_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama_lengkap VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    peran ENUM('ADMIN', 'OPERATOR', 'PEMILIK', 'PENYEWA') NOT NULL DEFAULT 'PENYEWA',
    status_aktif TINYINT(1) NOT NULL DEFAULT 1,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_akun_username UNIQUE (username),
    CONSTRAINT uq_akun_email UNIQUE (email),
    CONSTRAINT chk_akun_status CHECK (status_aktif IN (0, 1))
) ENGINE=InnoDB;

-- 2. Tabel Pemilik Properti
CREATE TABLE pemilik_properti (
    pemilik_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    akun_id INT UNSIGNED NULL,
    kode_pemilik VARCHAR(20) NOT NULL,
    nama_pemilik VARCHAR(120) NOT NULL,
    nik_pemilik CHAR(16) NOT NULL,
    no_telepon VARCHAR(20) NOT NULL,
    no_rekening VARCHAR(40) NOT NULL,
    nama_bank VARCHAR(50) NOT NULL,
    alamat_domisili TEXT NOT NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pemilik_akun UNIQUE (akun_id),
    CONSTRAINT uq_pemilik_kode UNIQUE (kode_pemilik),
    CONSTRAINT uq_pemilik_nik UNIQUE (nik_pemilik),
    CONSTRAINT fk_pemilik_akun FOREIGN KEY (akun_id)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 3. Tabel Unit Properti Bertingkat (GEDUNG -> LANTAI -> KAMAR)
CREATE TABLE unit_properti (
    unit_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pemilik_id INT UNSIGNED NOT NULL,
    induk_unit_id INT UNSIGNED NULL,
    kode_unit VARCHAR(30) NOT NULL,
    nama_unit VARCHAR(100) NOT NULL,
    tipe_unit ENUM('GEDUNG', 'LANTAI', 'KAMAR') NOT NULL,
    tarif_kwh DECIMAL(10, 2) NOT NULL DEFAULT 1500.00,
    harga_sewa_bulanan DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    luas_m2 DECIMAL(6, 2) NULL,
    status_unit ENUM('TERSEDIA', 'TERISI', 'PERBAIKAN', 'NONAKTIF') NOT NULL DEFAULT 'TERSEDIA',
    alamat_lengkap TEXT NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_unit_kode UNIQUE (kode_unit),
    CONSTRAINT chk_unit_tarif_kwh CHECK (tarif_kwh >= 0),
    CONSTRAINT chk_unit_harga_sewa CHECK (harga_sewa_bulanan >= 0),
    CONSTRAINT fk_unit_pemilik FOREIGN KEY (pemilik_id)
        REFERENCES pemilik_properti(pemilik_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_unit_induk FOREIGN KEY (induk_unit_id)
        REFERENCES unit_properti(unit_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 4. Tabel Master Fasilitas Tambahan
CREATE TABLE master_fasilitas (
    fasilitas_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_fasilitas VARCHAR(20) NOT NULL,
    nama_fasilitas VARCHAR(80) NOT NULL,
    biaya_bulanan_default DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    satuan VARCHAR(30) NOT NULL DEFAULT 'bulan',
    status_tersedia TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uq_fasilitas_kode UNIQUE (kode_fasilitas),
    CONSTRAINT chk_fasilitas_biaya CHECK (biaya_bulanan_default >= 0)
) ENGINE=InnoDB;

-- 5. Tabel Fasilitas Bawaan Unit Kamar
CREATE TABLE unit_fasilitas (
    unit_fasilitas_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    unit_id INT UNSIGNED NOT NULL,
    fasilitas_id INT UNSIGNED NOT NULL,
    jumlah INT UNSIGNED NOT NULL DEFAULT 1,
    keterangan VARCHAR(150) NULL,
    CONSTRAINT uq_unit_fasilitas UNIQUE (unit_id, fasilitas_id),
    CONSTRAINT chk_unit_fasilitas_qty CHECK (jumlah >= 1),
    CONSTRAINT fk_uf_unit FOREIGN KEY (unit_id)
        REFERENCES unit_properti(unit_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_uf_fasilitas FOREIGN KEY (fasilitas_id)
        REFERENCES master_fasilitas(fasilitas_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 6. Tabel Penyewa (Terhubung ke akun_pengguna untuk login level Penyewa)
CREATE TABLE penyewa (
    penyewa_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    akun_id INT UNSIGNED NULL,
    nik CHAR(16) NOT NULL,
    nama_lengkap VARCHAR(120) NOT NULL,
    jenis_kelamin ENUM('L', 'P') NOT NULL,
    no_hp VARCHAR(20) NOT NULL,
    email VARCHAR(120) NULL,
    pekerjaan VARCHAR(80) NOT NULL,
    kontak_darurat_nama VARCHAR(100) NOT NULL,
    kontak_darurat_hp VARCHAR(20) NOT NULL,
    alamat_asal TEXT NOT NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_penyewa_akun UNIQUE (akun_id),
    CONSTRAINT uq_penyewa_nik UNIQUE (nik),
    CONSTRAINT fk_penyewa_akun FOREIGN KEY (akun_id)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 7. Tabel Kontrak Sewa (Hanya boleh untuk tipe_unit = 'KAMAR')
CREATE TABLE kontrak_sewa (
    kontrak_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nomor_kontrak VARCHAR(35) NOT NULL,
    unit_id INT UNSIGNED NOT NULL,
    penyewa_id INT UNSIGNED NOT NULL,
    dibuat_oleh INT UNSIGNED NOT NULL,
    tanggal_mulai DATE NOT NULL,
    tanggal_selesai DATE NOT NULL,
    harga_sewa_disepakati DECIMAL(12, 2) NOT NULL,
    tanggal_tagih_rutin TINYINT UNSIGNED NOT NULL DEFAULT 1,
    status_kontrak ENUM('AKTIF', 'SELESAI', 'DIBATALKAN') NOT NULL DEFAULT 'AKTIF',
    catatan TEXT NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_kontrak_nomor UNIQUE (nomor_kontrak),
    CONSTRAINT chk_kontrak_tanggal CHECK (tanggal_selesai > tanggal_mulai),
    CONSTRAINT chk_kontrak_harga CHECK (harga_sewa_disepakati > 0),
    CONSTRAINT chk_kontrak_tgl_tagih CHECK (tanggal_tagih_rutin BETWEEN 1 AND 28),
    CONSTRAINT fk_kontrak_unit FOREIGN KEY (unit_id)
        REFERENCES unit_properti(unit_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_kontrak_penyewa FOREIGN KEY (penyewa_id)
        REFERENCES penyewa(penyewa_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_kontrak_akun FOREIGN KEY (dibuat_oleh)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 8. Tabel Fasilitas Tambahan dalam Kontrak
CREATE TABLE kontrak_fasilitas (
    kontrak_fasilitas_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kontrak_id INT UNSIGNED NOT NULL,
    fasilitas_id INT UNSIGNED NOT NULL,
    biaya_bulanan_disepakati DECIMAL(12, 2) NOT NULL,
    status_aktif TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uq_kontrak_fasilitas UNIQUE (kontrak_id, fasilitas_id),
    CONSTRAINT chk_kf_biaya CHECK (biaya_bulanan_disepakati >= 0),
    CONSTRAINT fk_kf_kontrak FOREIGN KEY (kontrak_id)
        REFERENCES kontrak_sewa(kontrak_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_kf_fasilitas FOREIGN KEY (fasilitas_id)
        REFERENCES master_fasilitas(fasilitas_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 9. Tabel Deposit / Uang Jaminan Kontrak
CREATE TABLE deposit_kontrak (
    deposit_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kontrak_id INT UNSIGNED NOT NULL,
    jumlah_deposit DECIMAL(12, 2) NOT NULL,
    tanggal_setor DATE NOT NULL,
    status_deposit ENUM('DITAHAN', 'DIKEMBALIKAN_PENUH', 'DIPOTONG_SEBAGIAN', 'HANGUS') NOT NULL DEFAULT 'DITAHAN',
    jumlah_dikembalikan DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    tanggal_penyelesaian DATE NULL,
    alasan_potongan VARCHAR(255) NULL,
    CONSTRAINT uq_deposit_kontrak UNIQUE (kontrak_id),
    CONSTRAINT chk_deposit_jumlah CHECK (jumlah_deposit >= 0),
    CONSTRAINT chk_deposit_kembali CHECK (jumlah_dikembalikan >= 0 AND jumlah_dikembalikan <= jumlah_deposit),
    CONSTRAINT fk_deposit_kontrak FOREIGN KEY (kontrak_id)
        REFERENCES kontrak_sewa(kontrak_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 10. Tabel Pencatatan Meter Listrik Bulanan per Kamar
CREATE TABLE pencatatan_meter_listrik (
    meter_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    unit_id INT UNSIGNED NOT NULL,
    periode_bulan CHAR(7) NOT NULL COMMENT 'Format YYYY-MM',
    meter_awal DECIMAL(10, 2) NOT NULL,
    meter_akhir DECIMAL(10, 2) NOT NULL,
    pemakaian_kwh DECIMAL(10, 2) GENERATED ALWAYS AS (meter_akhir - meter_awal) STORED,
    tanggal_catat DATE NOT NULL,
    dicatat_oleh INT UNSIGNED NOT NULL,
    CONSTRAINT uq_meter_unit_periode UNIQUE (unit_id, periode_bulan),
    CONSTRAINT chk_meter_angka CHECK (meter_awal >= 0 AND meter_akhir >= meter_awal),
    CONSTRAINT fk_meter_unit FOREIGN KEY (unit_id)
        REFERENCES unit_properti(unit_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_meter_akun FOREIGN KEY (dicatat_oleh)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 11. Tabel Tagihan Bulanan
CREATE TABLE tagihan_bulanan (
    tagihan_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nomor_tagihan VARCHAR(40) NOT NULL,
    kontrak_id INT UNSIGNED NOT NULL,
    periode_bulan CHAR(7) NOT NULL COMMENT 'Format YYYY-MM',
    tanggal_terbit DATE NOT NULL,
    tanggal_jatuh_tempo DATE NOT NULL,
    biaya_sewa DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    biaya_listrik DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    biaya_fasilitas DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total_tagihan DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total_terbayar DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    sisa_tagihan DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    status_tagihan ENUM('BELUM', 'SEBAGIAN', 'LUNAS') NOT NULL DEFAULT 'BELUM',
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_tagihan_nomor UNIQUE (nomor_tagihan),
    CONSTRAINT uq_tagihan_kontrak_periode UNIQUE (kontrak_id, periode_bulan),
    CONSTRAINT chk_tagihan_komponen CHECK (biaya_sewa >= 0 AND biaya_listrik >= 0 AND biaya_fasilitas >= 0),
    CONSTRAINT chk_tagihan_saldo CHECK (total_tagihan >= 0 AND total_terbayar >= 0 AND sisa_tagihan >= 0),
    CONSTRAINT fk_tagihan_kontrak FOREIGN KEY (kontrak_id)
        REFERENCES kontrak_sewa(kontrak_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 12. Tabel Pembayaran Tagihan (Mendukung Cicilan oleh Operator maupun Penyewa)
CREATE TABLE pembayaran_tagihan (
    pembayaran_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_pembayaran VARCHAR(40) NOT NULL,
    tagihan_id BIGINT UNSIGNED NOT NULL,
    tanggal_bayar DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    jumlah_bayar DECIMAL(12, 2) NOT NULL,
    metode_bayar ENUM('TRANSFER_BANK', 'QRIS', 'TUNAI', 'VIRTUAL_ACCOUNT') NOT NULL DEFAULT 'TRANSFER_BANK',
    referensi_bukti VARCHAR(100) NULL,
    diinput_oleh INT UNSIGNED NOT NULL COMMENT 'Bisa akun OPERATOR/ADMIN atau akun PENYEWA sendiri',
    catatan VARCHAR(255) NULL,
    CONSTRAINT uq_pembayaran_kode UNIQUE (kode_pembayaran),
    CONSTRAINT chk_pembayaran_jumlah CHECK (jumlah_bayar > 0),
    CONSTRAINT fk_pembayaran_tagihan FOREIGN KEY (tagihan_id)
        REFERENCES tagihan_bulanan(tagihan_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_pembayaran_akun FOREIGN KEY (diinput_oleh)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 12b. Tabel Pengajuan Bukti Pembayaran Penyewa (Menunggu Konfirmasi Admin)
CREATE TABLE pengajuan_pembayaran (
    pengajuan_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_pengajuan VARCHAR(40) NOT NULL,
    tagihan_id BIGINT UNSIGNED NOT NULL,
    akun_id INT UNSIGNED NOT NULL,
    jumlah_bayar DECIMAL(12, 2) NOT NULL,
    metode_bayar ENUM('TRANSFER_BANK', 'QRIS', 'VIRTUAL_ACCOUNT') NOT NULL DEFAULT 'QRIS',
    referensi_bukti VARCHAR(100) NULL,
    bukti_path VARCHAR(255) NOT NULL,
    status_pengajuan ENUM('MENUNGGU_KONFIRMASI', 'DIKONFIRMASI', 'DITOLAK') NOT NULL DEFAULT 'MENUNGGU_KONFIRMASI',
    dikonfirmasi_oleh INT UNSIGNED NULL,
    catatan_admin VARCHAR(255) NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    dikonfirmasi_pada DATETIME NULL,
    CONSTRAINT uq_pengajuan_kode UNIQUE (kode_pengajuan),
    CONSTRAINT chk_pengajuan_jumlah CHECK (jumlah_bayar > 0),
    CONSTRAINT fk_pengajuan_tagihan FOREIGN KEY (tagihan_id)
        REFERENCES tagihan_bulanan(tagihan_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_pengajuan_akun FOREIGN KEY (akun_id)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_pengajuan_admin FOREIGN KEY (dikonfirmasi_oleh)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 12c. Tabel Pengajuan Pemesanan Kamar oleh Penyewa (Menunggu Konfirmasi Admin)
CREATE TABLE pengajuan_sewa (
    pengajuan_sewa_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_pengajuan VARCHAR(40) NOT NULL,
    unit_id INT UNSIGNED NOT NULL,
    penyewa_id INT UNSIGNED NOT NULL,
    tanggal_mulai DATE NOT NULL,
    tanggal_selesai DATE NOT NULL,
    nominal_bayar_awal DECIMAL(12, 2) NULL,
    metode_bayar ENUM('TRANSFER_BANK', 'QRIS', 'VIRTUAL_ACCOUNT') NULL,
    referensi_bukti VARCHAR(100) NULL,
    bukti_bayar_path VARCHAR(255) NULL,
    catatan_penyewa VARCHAR(255) NULL,
    status_pengajuan ENUM('MENUNGGU_KONFIRMASI', 'DISETUJUI', 'DITOLAK') NOT NULL DEFAULT 'MENUNGGU_KONFIRMASI',
    diproses_oleh INT UNSIGNED NULL,
    catatan_admin VARCHAR(255) NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diproses_pada DATETIME NULL,
    CONSTRAINT uq_pengajuan_sewa_kode UNIQUE (kode_pengajuan),
    CONSTRAINT chk_pengajuan_sewa_tgl CHECK (tanggal_selesai > tanggal_mulai),
    CONSTRAINT fk_ps_unit FOREIGN KEY (unit_id)
        REFERENCES unit_properti(unit_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_ps_penyewa FOREIGN KEY (penyewa_id)
        REFERENCES penyewa(penyewa_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_ps_admin FOREIGN KEY (diproses_oleh)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 13. Tabel Keluhan & Permintaan Perbaikan Penyewa (Interaksi Level Penyewa)
CREATE TABLE keluhan_penyewa (
    keluhan_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_tiket VARCHAR(30) NOT NULL,
    kontrak_id INT UNSIGNED NOT NULL,
    kategori_keluhan ENUM('LISTRIK_AIR', 'AC_ELEKTRONIK', 'FURNITUR_BANGUNAN', 'KEBERSIHAN_KEAMANAN', 'LAINNYA') NOT NULL,
    judul_keluhan VARCHAR(150) NOT NULL,
    deskripsi_keluhan TEXT NOT NULL,
    prioritas ENUM('RENDAH', 'SEDANG', 'TINGGI') NOT NULL DEFAULT 'SEDANG',
    status_keluhan ENUM('DIAJUKAN', 'DIPROSES', 'SELESAI', 'DITOLAK') NOT NULL DEFAULT 'DIAJUKAN',
    ditangani_oleh INT UNSIGNED NULL,
    catatan_penanganan TEXT NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    selesai_pada DATETIME NULL,
    CONSTRAINT uq_keluhan_tiket UNIQUE (kode_tiket),
    CONSTRAINT fk_keluhan_kontrak FOREIGN KEY (kontrak_id)
        REFERENCES kontrak_sewa(kontrak_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_keluhan_petugas FOREIGN KEY (ditangani_oleh)
        REFERENCES akun_pengguna(akun_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 14. Tabel Log Aktivitas Sistem dengan PARTITION BY RANGE
CREATE TABLE log_aktivitas_sistem (
    log_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    waktu_kejadian DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    akun_id INT UNSIGNED NULL,
    nama_tabel VARCHAR(60) NOT NULL,
    aksi ENUM('INSERT', 'UPDATE', 'DELETE', 'SYSTEM_EVENT') NOT NULL,
    id_referensi VARCHAR(50) NOT NULL,
    nilai_lama TEXT NULL,
    nilai_baru TEXT NULL,
    PRIMARY KEY (log_id, waktu_kejadian)
) ENGINE=InnoDB
PARTITION BY RANGE (YEAR(waktu_kejadian)) (
    PARTITION p_2025 VALUES LESS THAN (2026),
    PARTITION p_2026 VALUES LESS THAN (2027),
    PARTITION p_2027 VALUES LESS THAN (2028),
    PARTITION p_masa_depan VALUES LESS THAN MAXVALUE
);

-- ============================================================================
-- STRATEGIC INDEXING (3 Composite Index di luar PK & UNIQUE untuk optimasi query)
-- ============================================================================
CREATE INDEX idx_kontrak_unit_periode
    ON kontrak_sewa (unit_id, status_kontrak, tanggal_mulai, tanggal_selesai);

CREATE INDEX idx_tagihan_status_jatuhtempo
    ON tagihan_bulanan (status_tagihan, tanggal_jatuh_tempo, kontrak_id);

CREATE INDEX idx_pembayaran_tagihan_tanggal
    ON pembayaran_tagihan (tagihan_id, tanggal_bayar, metode_bayar);