-- ============================================================================
-- FILE: 04_seed.sql
-- PROYEK 11: SISTEM MANAJEMEN KOS & PROPERTI SEWA
-- ISI: PATCH TRIGGER + RESET DATA + DATA MASTER + SIMULASI PENYEWA + SP GENERATOR
-- ============================================================================

USE db_kos_properti;

-- ----------------------------------------------------------------------------
-- 0. PATCH TRIGGER PEMBAYARAN (Memastikan sisa_tagihan akurat)
-- ----------------------------------------------------------------------------
DELIMITER $$

DROP TRIGGER IF EXISTS trg_ai_pembayaran_ringkasan$$
CREATE TRIGGER trg_ai_pembayaran_ringkasan
AFTER INSERT ON pembayaran_tagihan
FOR EACH ROW
BEGIN
    IF @DISABLE_PAYMENT_TRIGGER IS NULL THEN
        UPDATE tagihan_bulanan
           SET total_terbayar = total_terbayar + NEW.jumlah_bayar,
               sisa_tagihan = total_tagihan - total_terbayar,
               status_tagihan = CASE
                   WHEN (total_tagihan - total_terbayar) <= 0 THEN 'LUNAS'
                   ELSE 'SEBAGIAN'
               END
         WHERE tagihan_id = NEW.tagihan_id;
    END IF;
END$$

DELIMITER ;

-- ----------------------------------------------------------------------------
-- 1. BERSIHKAN DATA LAMA (BEBAS ERROR FOREIGN KEY #1701)
-- ----------------------------------------------------------------------------
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE log_aktivitas_sistem;

DELETE FROM pengajuan_sewa;
ALTER TABLE pengajuan_sewa AUTO_INCREMENT = 1;

DELETE FROM pengajuan_pembayaran;
ALTER TABLE pengajuan_pembayaran AUTO_INCREMENT = 1;

DELETE FROM keluhan_penyewa;
ALTER TABLE keluhan_penyewa AUTO_INCREMENT = 1;

DELETE FROM pembayaran_tagihan;
ALTER TABLE pembayaran_tagihan AUTO_INCREMENT = 1;

DELETE FROM tagihan_bulanan;
ALTER TABLE tagihan_bulanan AUTO_INCREMENT = 1;

DELETE FROM pencatatan_meter_listrik;
ALTER TABLE pencatatan_meter_listrik AUTO_INCREMENT = 1;

DELETE FROM deposit_kontrak;
ALTER TABLE deposit_kontrak AUTO_INCREMENT = 1;

DELETE FROM kontrak_fasilitas;
ALTER TABLE kontrak_fasilitas AUTO_INCREMENT = 1;

DELETE FROM kontrak_sewa;
ALTER TABLE kontrak_sewa AUTO_INCREMENT = 1;

DELETE FROM penyewa;
ALTER TABLE penyewa AUTO_INCREMENT = 1;

DELETE FROM unit_fasilitas;
ALTER TABLE unit_fasilitas AUTO_INCREMENT = 1;

DELETE FROM master_fasilitas;
ALTER TABLE master_fasilitas AUTO_INCREMENT = 1;

DELETE FROM unit_properti;
ALTER TABLE unit_properti AUTO_INCREMENT = 1;

DELETE FROM pemilik_properti;
ALTER TABLE pemilik_properti AUTO_INCREMENT = 1;

DELETE FROM akun_pengguna;
ALTER TABLE akun_pengguna AUTO_INCREMENT = 1;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 2. SEED AKUN PENGGUNA (Admin, Operator, Pemilik Properti, dan Penyewa)
--    Password hash Bcrypt standar untuk plain text: "password123"
-- ----------------------------------------------------------------------------
INSERT INTO akun_pengguna (akun_id, nama_lengkap, username, email, password_hash, peran, status_aktif) VALUES
(1, 'System Scheduler', 'system_cron', 'admin@kosproperti.id', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'ADMIN', 1),
(2, 'Admin Operasional 1', 'admin_rizky', 'operator1@kosproperti.id', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'OPERATOR', 1),
(3, 'Admin Operasional 2', 'admin_nadia', 'operator2@kosproperti.id', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'OPERATOR', 1),
(4, 'Hendra Wijaya (Owner)', 'owner_hendra', 'hendra@kosproperti.id', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'PEMILIK', 1),
(5, 'Siti Aminah (Owner)', 'owner_siti', 'siti@kosproperti.id', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'PEMILIK', 1),
(6, 'Ahmad Fauzan', 'tenant_fauzan', 'fauzan@email.com', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'PENYEWA', 1),
(7, 'Rina Kartika', 'tenant_rina', 'rina.k@email.com', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'PENYEWA', 1),
(8, 'Dimas Pratama', 'tenant_dimas', 'dimas.p@email.com', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'PENYEWA', 1),
(9, 'Nabila Putri', 'tenant_nabila', 'nabila@email.com', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'PENYEWA', 1),
(10, 'Reza Mahendra', 'tenant_reza', 'reza.m@email.com', '$2y$12$kAC1C7elXKKqyc3cUVVR2ubDQ14hUVYfAM5vC1NxoYUL23SjHM7MW', 'PENYEWA', 1);

-- ----------------------------------------------------------------------------
-- 3. SEED PEMILIK PROPERTI
-- ----------------------------------------------------------------------------
INSERT INTO pemilik_properti (pemilik_id, akun_id, kode_pemilik, nama_pemilik, nik_pemilik, no_telepon, no_rekening, nama_bank, alamat_domisili) VALUES
(1, 4, 'OWN-001', 'Hendra Wijaya', '1471011205800001', '081275110001', '1080012345678', 'Bank Mandiri', 'Jl. Sudirman No. 45, Pekanbaru'),
(2, 5, 'OWN-002', 'Siti Aminah', '1471022508850002', '081365220002', '7123456789', 'Bank Syariah Indonesia', 'Jl. Arifin Ahmad No. 18, Pekanbaru');

-- ----------------------------------------------------------------------------
-- 4. SEED HIERARKI UNIT PROPERTI (GEDUNG -> LANTAI -> KAMAR)
-- ----------------------------------------------------------------------------
INSERT INTO unit_properti (unit_id, pemilik_id, induk_unit_id, kode_unit, nama_unit, tipe_unit, tarif_kwh, harga_sewa_bulanan, luas_m2, status_unit, alamat_lengkap) VALUES
(1, 1, NULL, 'GDG-A', 'Griya Melati Residence', 'GEDUNG', 1500.00, 0.00, NULL, 'TERSEDIA', 'Jl. Umban Sari No. 12, Rumbai, Pekanbaru'),
(2, 1, 1, 'GDG-A-L1', 'Lantai 1 - Griya Melati', 'LANTAI', 1500.00, 0.00, NULL, 'TERSEDIA', NULL),
(3, 1, 1, 'GDG-A-L2', 'Lantai 2 - Griya Melati', 'LANTAI', 1500.00, 0.00, NULL, 'TERSEDIA', NULL),
(4, 1, 2, 'A-101', 'Kamar A-101 (Deluxe AC)', 'KAMAR', 1500.00, 1500000.00, 16.00, 'TERSEDIA', NULL),
(5, 1, 2, 'A-102', 'Kamar A-102 (Deluxe AC)', 'KAMAR', 1500.00, 1500000.00, 16.00, 'TERSEDIA', NULL),
(6, 1, 2, 'A-103', 'Kamar A-103 (Standard)', 'KAMAR', 1500.00, 1100000.00, 12.00, 'TERSEDIA', NULL),
(7, 1, 3, 'A-201', 'Kamar A-201 (VIP Balkon)', 'KAMAR', 1500.00, 1850000.00, 20.00, 'TERSEDIA', NULL),
(8, 1, 3, 'A-202', 'Kamar A-202 (VIP Balkon)', 'KAMAR', 1500.00, 1850000.00, 20.00, 'TERSEDIA', NULL),
(9, 1, 3, 'A-203', 'Kamar A-203 (Renovasi)', 'KAMAR', 1500.00, 1500000.00, 16.00, 'PERBAIKAN', NULL),
(10, 2, NULL, 'GDG-B', 'Paviliun Cendana Eksklusif', 'GEDUNG', 1600.00, 0.00, NULL, 'TERSEDIA', 'Jl. Sekolah No. 88, Rumbai, Pekanbaru'),
(11, 2, 10, 'GDG-B-L1', 'Lantai 1 - Paviliun Cendana', 'LANTAI', 1600.00, 0.00, NULL, 'TERSEDIA', NULL),
(12, 2, 11, 'B-101', 'Kamar B-101 (Studio)', 'KAMAR', 1600.00, 1750000.00, 18.00, 'TERSEDIA', NULL),
(13, 2, 11, 'B-102', 'Kamar B-102 (Studio)', 'KAMAR', 1600.00, 1750000.00, 18.00, 'TERSEDIA', NULL),
(14, 2, 11, 'B-103', 'Kamar B-103 (Standard)', 'KAMAR', 1600.00, 1200000.00, 12.00, 'TERSEDIA', NULL);

-- ----------------------------------------------------------------------------
-- 5. SEED MASTER FASILITAS & FASILITAS BAWAAN UNIT
-- ----------------------------------------------------------------------------
INSERT INTO master_fasilitas (fasilitas_id, kode_fasilitas, nama_fasilitas, biaya_bulanan_default, satuan, status_tersedia) VALUES
(1, 'FAS-WIFI', 'Internet Fiber Dedicated 50 Mbps', 100000.00, 'bulan', 1),
(2, 'FAS-LNDR', 'Paket Laundry 20 Kg/Bulan', 150000.00, 'bulan', 1),
(3, 'FAS-PRKM', 'Parkir Mobil Khusus Kanopi', 200000.00, 'bulan', 1),
(4, 'FAS-CLNG', 'Room Cleaning Mingguan', 120000.00, 'bulan', 1);

INSERT INTO unit_fasilitas (unit_id, fasilitas_id, jumlah, keterangan) VALUES
(4, 1, 1, 'Router mesh lantai 1'),
(5, 1, 1, 'Router mesh lantai 1'),
(7, 1, 1, 'Router mesh lantai 2'),
(12, 1, 1, 'Akses WiFi Paviliun B');

-- ----------------------------------------------------------------------------
-- 6. SEED PROFIL PENYEWA (Terhubung ke akun_id 6 s/d 10)
-- ----------------------------------------------------------------------------
INSERT INTO penyewa (penyewa_id, akun_id, nik, nama_lengkap, jenis_kelamin, no_hp, email, pekerjaan, kontak_darurat_nama, kontak_darurat_hp, alamat_asal) VALUES
(1, 6, '1471080102030001', 'Ahmad Fauzan', 'L', '081268001101', 'fauzan@email.com', 'Mahasiswa', 'Budi Santoso', '081268009901', 'Dumai, Riau'),
(2, 7, '1471081506020002', 'Rina Kartika', 'P', '081371002202', 'rina.k@email.com', 'Karyawan Swasta', 'Dewi Sartika', '081371009902', 'Bangkinang, Kampar'),
(3, 8, '1471082009010003', 'Dimas Pratama', 'L', '082170003303', 'dimas.p@email.com', 'Software Engineer', 'Heri Pratama', '082170009903', 'Duri, Bengkalis'),
(4, 9, '1471081112000004', 'Nabila Putri', 'P', '085265004404', 'nabila@email.com', 'Staf Administrasi', 'Yusuf Mansur', '085265009904', 'Siak Sri Indrapura'),
(5, 10, '1471080504990005', 'Reza Mahendra', 'L', '081276005505', 'reza.m@email.com', 'Dosen Muda', 'Andi Mahendra', '081276009905', 'Bukittinggi, Sumbar');

-- ----------------------------------------------------------------------------
-- 7. SEED KONTRAK SEWA AKTIF VIA STORED PROCEDURE
-- ----------------------------------------------------------------------------
CALL sp_buat_kontrak_sewa('KTR-2026-0001', 4, 1, 2, '2026-10-16', '2027-04-15', 1500000.00, 1000000.00);
CALL sp_buat_kontrak_sewa('KTR-2026-0002', 5, 2, 2, '2026-10-01', '2027-03-31', 1500000.00, 1000000.00);
CALL sp_buat_kontrak_sewa('KTR-2026-0003', 12, 3, 3, '2026-10-01', '2027-09-30', 1750000.00, 1500000.00);
CALL sp_buat_kontrak_sewa('KTR-2026-0004', 13, 4, 3, '2026-11-01', '2027-04-30', 1750000.00, 1500000.00);

INSERT INTO kontrak_fasilitas (kontrak_id, fasilitas_id, biaya_bulanan_disepakati, status_aktif) VALUES
(1, 1, 100000.00, 1),
(2, 1, 100000.00, 1),
(2, 2, 150000.00, 1),
(3, 1, 100000.00, 1),
(3, 3, 200000.00, 1);

-- ----------------------------------------------------------------------------
-- 8. SEED PENCATATAN METER LISTRIK & GENERATE TAGIHAN BULANAN
-- ----------------------------------------------------------------------------
INSERT INTO pencatatan_meter_listrik (unit_id, periode_bulan, meter_awal, meter_akhir, tanggal_catat, dicatat_oleh) VALUES
(4, '2026-10', 1200.00, 1265.00, '2026-10-31', 2),
(4, '2026-11', 1265.00, 1380.00, '2026-11-30', 2),
(5, '2026-10', 2400.00, 2510.00, '2026-10-31', 2),
(5, '2026-11', 2510.00, 2635.00, '2026-11-30', 2),
(12, '2026-10', 500.00, 620.00, '2026-10-31', 3),
(12, '2026-11', 620.00, 755.00, '2026-11-30', 3),
(13, '2026-11', 810.00, 900.00, '2026-11-30', 3);

CALL sp_generate_tagihan_bulanan('2026-10', 1);
CALL sp_generate_tagihan_bulanan('2026-11', 1);

-- ----------------------------------------------------------------------------
-- 9. SIMULASI INTERAKSI LEVEL PENYEWA & OPERATOR
-- ----------------------------------------------------------------------------
-- a) Penyewa Ahmad Fauzan (akun_id = 6) membayar cicilan mandiri Rp 500.000 via portal penyewa
CALL sp_penyewa_bayar_cicilan(6, 'PAY-SELF-0001', 1, 500000.00, 'QRIS', 'QRIS-GOPAY-99101');

-- b) Operator menerima pelunasan penuh tagihan ke-2
CALL sp_bayar_tagihan_cicilan('PAY-OPR-0002', 2, 1915000.00, 'TRANSFER_BANK', 'TRF-BCA-002', 2);

-- c) Penyewa Rina Kartika (akun_id = 7) mengajukan tiket keluhan perbaikan AC kamar A-102
CALL sp_penyewa_ajukan_keluhan(
    7, 'TKT-2026-0001', 2, 'AC_ELEKTRONIK',
    'AC Kamar A-102 Kurang Dingin',
    'Sejak kemarin malam unit indoor AC mengeluarkan angin biasa dan tidak dingin.',
    'TINGGI'
);

-- ----------------------------------------------------------------------------
-- 10. STORED PROCEDURE GENERATOR DATA UJI (Disimpan untuk kebutuhan uji EXPLAIN)
-- ----------------------------------------------------------------------------
DELIMITER $$

DROP PROCEDURE IF EXISTS sp_seed_massal_transaksi$$
CREATE PROCEDURE sp_seed_massal_transaksi(IN p_target_baris INT UNSIGNED)
BEGIN
    DECLARE i INT UNSIGNED DEFAULT 1;
    DECLARE v_offset_tagihan BIGINT UNSIGNED DEFAULT 0;
    DECLARE v_tagihan_id BIGINT UNSIGNED;
    DECLARE v_metode VARCHAR(30);
    DECLARE v_nominal DECIMAL(12, 2);
    DECLARE v_tgl_bayar DATETIME;

    SELECT COALESCE(MAX(tagihan_id), 0)
      INTO v_offset_tagihan
      FROM tagihan_bulanan;

    SET @DISABLE_PAYMENT_TRIGGER = 1;

    START TRANSACTION;
    WHILE i <= 10000 DO
        INSERT INTO tagihan_bulanan (
            nomor_tagihan, kontrak_id, periode_bulan,
            tanggal_terbit, tanggal_jatuh_tempo,
            biaya_sewa, biaya_listrik, biaya_fasilitas,
            total_tagihan, total_terbayar, sisa_tagihan, status_tagihan
        ) VALUES (
            CONCAT('INV-HIST-', LPAD(i, 7, '0')),
            ((i - 1) MOD 4) + 1,
            CONCAT('2025-', LPAD(((i - 1) MOD 12) + 1, 2, '0')),
            DATE_ADD('2025-01-01', INTERVAL (i MOD 360) DAY),
            DATE_ADD('2025-01-10', INTERVAL (i MOD 360) DAY),
            1500000.00,
            150000.00,
            100000.00,
            1750000.00,
            1750000.00,
            0.00,
            IF(i MOD 7 = 0, 'SEBAGIAN', 'LUNAS')
        );
        IF i MOD 2500 = 0 THEN
            COMMIT;
            START TRANSACTION;
        END IF;
        SET i = i + 1;
    END WHILE;
    COMMIT;

    SET i = 1;
    START TRANSACTION;
    WHILE i <= p_target_baris DO
        SET v_tagihan_id = v_offset_tagihan + ((i - 1) MOD 10000) + 1;
        SET v_nominal = 250000.00 + ((i MOD 5) * 50000.00);
        SET v_tgl_bayar = DATE_ADD('2025-01-02 08:00:00', INTERVAL (i * 10) MINUTE);
        SET v_metode = ELT(((i - 1) MOD 4) + 1, 'TRANSFER_BANK', 'QRIS', 'TUNAI', 'VIRTUAL_ACCOUNT');

        INSERT INTO pembayaran_tagihan (
            kode_pembayaran, tagihan_id, tanggal_bayar,
            jumlah_bayar, metode_bayar, referensi_bukti, diinput_oleh, catatan
        ) VALUES (
            CONCAT('PAY-MASS-', LPAD(i, 8, '0')),
            v_tagihan_id,
            v_tgl_bayar,
            v_nominal,
            v_metode,
            CONCAT('REF-', LPAD(i, 8, '0')),
            IF(i MOD 3 = 0, 6, 2),
            'Data uji performa indexing'
        );

        IF i MOD 5000 = 0 THEN
            COMMIT;
            START TRANSACTION;
        END IF;

        SET i = i + 1;
    END WHILE;
    COMMIT;

    SET @DISABLE_PAYMENT_TRIGGER = NULL;
END$$

DELIMITER ;

-- Sengaja dinonaktifkan agar tidak membangkitkan 50.000 baris saat seeding awal:
-- CALL sp_seed_massal_transaksi(50000);