-- ============================================================================
-- FILE: 03_objek.sql
-- PROYEK 11: SISTEM MANAJEMEN KOS & PROPERTI SEWA (DENGAN ROLE PENYEWA)
-- ============================================================================

USE db_kos_properti;

DELIMITER $$

-- ============================================================================
-- A. STORED FUNCTION (1): Perhitungan Sewa Bulanan & Prorata Harian
-- ============================================================================
DROP FUNCTION IF EXISTS fn_hitung_sewa_prorata$$
CREATE FUNCTION fn_hitung_sewa_prorata(
    p_harga_bulanan DECIMAL(12, 2),
    p_tgl_mulai DATE,
    p_tgl_selesai DATE,
    p_periode CHAR(7)
)
RETURNS DECIMAL(12, 2)
DETERMINISTIC
BEGIN
    DECLARE v_awal_bulan DATE;
    DECLARE v_akhir_bulan DATE;
    DECLARE v_total_hari INT;
    DECLARE v_eff_mulai DATE;
    DECLARE v_eff_selesai DATE;
    DECLARE v_hari_terpakai INT;

    SET v_awal_bulan = STR_TO_DATE(CONCAT(p_periode, '-01'), '%Y-%m-%d');
    SET v_akhir_bulan = LAST_DAY(v_awal_bulan);
    SET v_total_hari = DAY(v_akhir_bulan);

    IF p_tgl_mulai > v_akhir_bulan OR p_tgl_selesai < v_awal_bulan THEN
        RETURN 0.00;
    END IF;

    SET v_eff_mulai = GREATEST(p_tgl_mulai, v_awal_bulan);
    SET v_eff_selesai = LEAST(p_tgl_selesai, v_akhir_bulan);
    SET v_hari_terpakai = DATEDIFF(v_eff_selesai, v_eff_mulai) + 1;

    IF v_hari_terpakai >= v_total_hari THEN
        RETURN p_harga_bulanan;
    END IF;

    RETURN ROUND((v_hari_terpakai / v_total_hari) * p_harga_bulanan, 2);
END$$

-- ============================================================================
-- B. TRIGGER (5 Trigger: Validasi Bisnis, Nilai Ringkasan, Audit Log)
-- ============================================================================

-- Trigger 1: Validasi unit harus bertipe KAMAR & bebas kontrak tumpang tindih
DROP TRIGGER IF EXISTS trg_bi_kontrak_validasi$$
CREATE TRIGGER trg_bi_kontrak_validasi
BEFORE INSERT ON kontrak_sewa
FOR EACH ROW
BEGIN
    DECLARE v_tipe_unit VARCHAR(20);
    DECLARE v_status_unit VARCHAR(20);
    DECLARE v_bentrok INT DEFAULT 0;
    DECLARE v_kontrak_penyewa_aktif INT DEFAULT 0;

    SELECT tipe_unit, status_unit
      INTO v_tipe_unit, v_status_unit
      FROM unit_properti
     WHERE unit_id = NEW.unit_id;

    IF v_tipe_unit IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Unit properti tidak ditemukan.';
    END IF;

    IF v_tipe_unit <> 'KAMAR' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Kontrak sewa hanya dapat dibuat untuk unit bertipe KAMAR.';
    END IF;

    IF v_status_unit IN ('PERBAIKAN', 'NONAKTIF') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Kamar sedang dalam perbaikan atau tidak aktif.';
    END IF;

    IF NEW.status_kontrak = 'AKTIF' THEN
        SELECT COUNT(*)
          INTO v_bentrok
          FROM kontrak_sewa
         WHERE unit_id = NEW.unit_id
           AND status_kontrak = 'AKTIF'
           AND (NEW.tanggal_mulai <= tanggal_selesai AND NEW.tanggal_selesai >= tanggal_mulai);

        IF v_bentrok > 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'GAGAL: Kamar sudah memiliki kontrak aktif pada rentang tanggal tersebut.';
        END IF;

        SELECT COUNT(*)
          INTO v_kontrak_penyewa_aktif
          FROM kontrak_sewa
         WHERE penyewa_id = NEW.penyewa_id
           AND status_kontrak = 'AKTIF';

        IF v_kontrak_penyewa_aktif > 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'GAGAL: Satu akun penyewa hanya dapat memiliki satu kontrak kamar aktif.';
        END IF;
    END IF;
END$$

-- Trigger 2: Validasi angka meteran listrik tidak boleh mundur
DROP TRIGGER IF EXISTS trg_bi_meter_listrik_validasi$$
CREATE TRIGGER trg_bi_meter_listrik_validasi
BEFORE INSERT ON pencatatan_meter_listrik
FOR EACH ROW
BEGIN
    DECLARE v_meter_sebelumnya DECIMAL(10, 2);

    IF NEW.meter_akhir < NEW.meter_awal THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Angka meter akhir tidak boleh lebih kecil dari meter awal.';
    END IF;

    SELECT meter_akhir
      INTO v_meter_sebelumnya
      FROM pencatatan_meter_listrik
     WHERE unit_id = NEW.unit_id
       AND periode_bulan < NEW.periode_bulan
     ORDER BY periode_bulan DESC
     LIMIT 1;

    IF v_meter_sebelumnya IS NOT NULL AND NEW.meter_awal < v_meter_sebelumnya THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Angka meter awal lebih kecil dari angka meter akhir periode sebelumnya.';
    END IF;
END$$

-- Trigger 3a: Validasi pembayaran cicilan tidak melebihi sisa tagihan
DROP TRIGGER IF EXISTS trg_bi_pembayaran_validasi$$
CREATE TRIGGER trg_bi_pembayaran_validasi
BEFORE INSERT ON pembayaran_tagihan
FOR EACH ROW
BEGIN
    DECLARE v_sisa DECIMAL(12, 2);
    DECLARE v_status VARCHAR(20);

    IF @DISABLE_PAYMENT_TRIGGER IS NULL THEN
        SELECT sisa_tagihan, status_tagihan
          INTO v_sisa, v_status
          FROM tagihan_bulanan
         WHERE tagihan_id = NEW.tagihan_id;

        IF v_sisa IS NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'GAGAL: Tagihan tidak ditemukan.';
        END IF;

        IF v_status = 'LUNAS' OR v_sisa <= 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'GAGAL: Tagihan sudah berstatus LUNAS.';
        END IF;

        IF NEW.jumlah_bayar > v_sisa THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'GAGAL: Nominal pembayaran melebihi sisa tagihan yang belum dibayar.';
        END IF;
    END IF;
END$$

-- Trigger 3b: Menjaga nilai ringkasan tagihan (total_terbayar, sisa_tagihan, status_tagihan)
DROP TRIGGER IF EXISTS trg_ai_pembayaran_ringkasan$$
CREATE TRIGGER trg_ai_pembayaran_ringkasan
AFTER INSERT ON pembayaran_tagihan
FOR EACH ROW
BEGIN
    IF @DISABLE_PAYMENT_TRIGGER IS NULL THEN
        UPDATE tagihan_bulanan
           SET total_terbayar = total_terbayar + NEW.jumlah_bayar,
               sisa_tagihan = total_tagihan - (total_terbayar + NEW.jumlah_bayar),
               status_tagihan = CASE
                   WHEN (total_tagihan - (total_terbayar + NEW.jumlah_bayar)) <= 0 THEN 'LUNAS'
                   ELSE 'SEBAGIAN'
               END
         WHERE tagihan_id = NEW.tagihan_id;
    END IF;
END$$

-- Trigger 4: Audit log perubahan status kontrak ke tabel partisi
DROP TRIGGER IF EXISTS trg_au_kontrak_audit_log$$
CREATE TRIGGER trg_au_kontrak_audit_log
AFTER UPDATE ON kontrak_sewa
FOR EACH ROW
BEGIN
    IF OLD.status_kontrak <> NEW.status_kontrak OR OLD.tanggal_selesai <> NEW.tanggal_selesai THEN
        INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_lama, nilai_baru)
        VALUES (
            NOW(),
            NEW.dibuat_oleh,
            'kontrak_sewa',
            'UPDATE',
            CAST(NEW.kontrak_id AS CHAR),
            CONCAT('status=', OLD.status_kontrak, ', selesai=', OLD.tanggal_selesai),
            CONCAT('status=', NEW.status_kontrak, ', selesai=', NEW.tanggal_selesai)
        );
    END IF;
END$$

-- ============================================================================
-- C. STORED PROCEDURES (5 Prosedur: Pengelola & Interaksi Level Penyewa)
-- ============================================================================

-- SP 1: Pembuatan Kontrak Sewa dengan Row-Level Lock (Anti Race-Condition)
DROP PROCEDURE IF EXISTS sp_buat_kontrak_sewa$$
CREATE PROCEDURE sp_buat_kontrak_sewa(
    IN p_nomor_kontrak VARCHAR(35),
    IN p_unit_id INT UNSIGNED,
    IN p_penyewa_id INT UNSIGNED,
    IN p_operator_id INT UNSIGNED,
    IN p_tanggal_mulai DATE,
    IN p_tanggal_selesai DATE,
    IN p_harga_disepakati DECIMAL(12, 2),
    IN p_jumlah_deposit DECIMAL(12, 2)
)
BEGIN
    DECLARE v_kontrak_baru_id INT UNSIGNED;
    DECLARE v_status_kamar VARCHAR(20);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT status_unit
      INTO v_status_kamar
      FROM unit_properti
     WHERE unit_id = p_unit_id
       FOR UPDATE;

    INSERT INTO kontrak_sewa (
        nomor_kontrak, unit_id, penyewa_id, dibuat_oleh,
        tanggal_mulai, tanggal_selesai, harga_sewa_disepakati, status_kontrak
    ) VALUES (
        p_nomor_kontrak, p_unit_id, p_penyewa_id, p_operator_id,
        p_tanggal_mulai, p_tanggal_selesai, p_harga_disepakati, 'AKTIF'
    );

    SET v_kontrak_baru_id = LAST_INSERT_ID();

    IF p_jumlah_deposit > 0 THEN
        INSERT INTO deposit_kontrak (
            kontrak_id, jumlah_deposit, tanggal_setor, status_deposit
        ) VALUES (
            v_kontrak_baru_id, p_jumlah_deposit, CURDATE(), 'DITAHAN'
        );
    END IF;

    UPDATE unit_properti
       SET status_unit = 'TERISI'
     WHERE unit_id = p_unit_id;

    INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
    VALUES (NOW(), p_operator_id, 'kontrak_sewa', 'INSERT', CAST(v_kontrak_baru_id AS CHAR),
            CONCAT('Kontrak ', p_nomor_kontrak, ' unit_id=', p_unit_id));

    COMMIT;
END$$

-- SP 2: Generate Tagihan Bulanan Idempoten (Sewa Prorata + Listrik + Fasilitas)
DROP PROCEDURE IF EXISTS sp_generate_tagihan_bulanan$$
CREATE PROCEDURE sp_generate_tagihan_bulanan(
    IN p_periode CHAR(7),
    IN p_operator_id INT UNSIGNED
)
BEGIN
    DECLARE v_awal_bulan DATE;
    DECLARE v_akhir_bulan DATE;
    DECLARE v_jumlah_terbuat INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    SET v_awal_bulan = STR_TO_DATE(CONCAT(p_periode, '-01'), '%Y-%m-%d');
    SET v_akhir_bulan = LAST_DAY(v_awal_bulan);

    START TRANSACTION;

    INSERT IGNORE INTO tagihan_bulanan (
        nomor_tagihan,
        kontrak_id,
        periode_bulan,
        tanggal_terbit,
        tanggal_jatuh_tempo,
        biaya_sewa,
        biaya_listrik,
        biaya_fasilitas,
        total_tagihan,
        total_terbayar,
        sisa_tagihan,
        status_tagihan
    )
    SELECT
        CONCAT('INV-', REPLACE(p_periode, '-', ''), '-', LPAD(k.kontrak_id, 5, '0')) AS nomor_tagihan,
        k.kontrak_id,
        p_periode,
        v_awal_bulan AS tanggal_terbit,
        DATE_ADD(v_awal_bulan, INTERVAL 9 DAY) AS tanggal_jatuh_tempo,
        fn_hitung_sewa_prorata(k.harga_sewa_disepakati, k.tanggal_mulai, k.tanggal_selesai, p_periode) AS calc_sewa,
        COALESCE(m.pemakaian_kwh * u.tarif_kwh, 0.00) AS calc_listrik,
        COALESCE(f.total_fasilitas, 0.00) AS calc_fasilitas,
        (
            fn_hitung_sewa_prorata(k.harga_sewa_disepakati, k.tanggal_mulai, k.tanggal_selesai, p_periode)
            + COALESCE(m.pemakaian_kwh * u.tarif_kwh, 0.00)
            + COALESCE(f.total_fasilitas, 0.00)
        ) AS calc_total,
        0.00,
        (
            fn_hitung_sewa_prorata(k.harga_sewa_disepakati, k.tanggal_mulai, k.tanggal_selesai, p_periode)
            + COALESCE(m.pemakaian_kwh * u.tarif_kwh, 0.00)
            + COALESCE(f.total_fasilitas, 0.00)
        ) AS calc_sisa,
        'BELUM'
    FROM kontrak_sewa k
    JOIN unit_properti u ON u.unit_id = k.unit_id
    LEFT JOIN pencatatan_meter_listrik m
        ON m.unit_id = k.unit_id AND m.periode_bulan = p_periode
    LEFT JOIN (
        SELECT kontrak_id, SUM(biaya_bulanan_disepakati) AS total_fasilitas
          FROM kontrak_fasilitas
         WHERE status_aktif = 1
         GROUP BY kontrak_id
    ) f ON f.kontrak_id = k.kontrak_id
    WHERE k.status_kontrak = 'AKTIF'
      AND k.tanggal_mulai <= v_akhir_bulan
      AND k.tanggal_selesai >= v_awal_bulan;

    SET v_jumlah_terbuat = ROW_COUNT();

    INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
    VALUES (NOW(), p_operator_id, 'tagihan_bulanan', 'SYSTEM_EVENT', p_periode,
            CONCAT('Tagihan baru diterbitkan: ', v_jumlah_terbuat, ' baris'));

    COMMIT;
END$$

-- SP 3: Pembayaran Cicilan oleh Operator/Admin dengan Row-Level Lock
DROP PROCEDURE IF EXISTS sp_bayar_tagihan_cicilan$$
CREATE PROCEDURE sp_bayar_tagihan_cicilan(
    IN p_kode_pembayaran VARCHAR(40),
    IN p_tagihan_id BIGINT UNSIGNED,
    IN p_jumlah_bayar DECIMAL(12, 2),
    IN p_metode_bayar VARCHAR(30),
    IN p_referensi_bukti VARCHAR(100),
    IN p_operator_id INT UNSIGNED
)
BEGIN
    DECLARE v_sisa_terkunci DECIMAL(12, 2);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT sisa_tagihan
      INTO v_sisa_terkunci
      FROM tagihan_bulanan
     WHERE tagihan_id = p_tagihan_id
       FOR UPDATE;

    INSERT INTO pembayaran_tagihan (
        kode_pembayaran, tagihan_id, tanggal_bayar,
        jumlah_bayar, metode_bayar, referensi_bukti, diinput_oleh, catatan
    ) VALUES (
        p_kode_pembayaran, p_tagihan_id, NOW(),
        p_jumlah_bayar, p_metode_bayar, p_referensi_bukti, p_operator_id, 'Diterima oleh operator'
    );

    INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
    VALUES (NOW(), p_operator_id, 'pembayaran_tagihan', 'INSERT', CAST(p_tagihan_id AS CHAR),
            CONCAT('Bayar ', p_kode_pembayaran, ' nominal=', p_jumlah_bayar));

    COMMIT;
END$$

-- SP 4 (INTERAKSI PENYEWA): Pembayaran Tagihan / Cicilan Mandiri oleh Penyewa
DROP PROCEDURE IF EXISTS sp_penyewa_bayar_cicilan$$
CREATE PROCEDURE sp_penyewa_bayar_cicilan(
    IN p_akun_penyewa_id INT UNSIGNED,
    IN p_kode_pembayaran VARCHAR(40),
    IN p_tagihan_id BIGINT UNSIGNED,
    IN p_jumlah_bayar DECIMAL(12, 2),
    IN p_metode_bayar VARCHAR(30),
    IN p_referensi_bukti VARCHAR(100)
)
BEGIN
    DECLARE v_pemilik_tagihan_akun_id INT UNSIGNED;
    DECLARE v_sisa_terkunci DECIMAL(12, 2);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    -- Validasi kepemilikan tagihan & kunci baris tagihan (FOR UPDATE)
    SELECT py.akun_id, t.sisa_tagihan
      INTO v_pemilik_tagihan_akun_id, v_sisa_terkunci
      FROM tagihan_bulanan t
      JOIN kontrak_sewa ks ON ks.kontrak_id = t.kontrak_id
      JOIN penyewa py ON py.penyewa_id = ks.penyewa_id
     WHERE t.tagihan_id = p_tagihan_id
       FOR UPDATE;

    IF v_pemilik_tagihan_akun_id IS NULL OR v_pemilik_tagihan_akun_id <> p_akun_penyewa_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'AKSES DITOLAK: Anda tidak berhak membayar tagihan milik penyewa lain.';
    END IF;

    INSERT INTO pembayaran_tagihan (
        kode_pembayaran, tagihan_id, tanggal_bayar,
        jumlah_bayar, metode_bayar, referensi_bukti, diinput_oleh, catatan
    ) VALUES (
        p_kode_pembayaran, p_tagihan_id, NOW(),
        p_jumlah_bayar, p_metode_bayar, p_referensi_bukti, p_akun_penyewa_id, 'Pembayaran mandiri via portal penyewa'
    );

    INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
    VALUES (NOW(), p_akun_penyewa_id, 'pembayaran_tagihan', 'INSERT', CAST(p_tagihan_id AS CHAR),
            CONCAT('Self-pay penyewa ', p_kode_pembayaran, ' nominal=', p_jumlah_bayar));

    COMMIT;
END$$

-- SP 5 (INTERAKSI PENYEWA): Pengajuan Keluhan / Perbaikan Fasilitas Kamar oleh Penyewa
DROP PROCEDURE IF EXISTS sp_penyewa_ajukan_keluhan$$
CREATE PROCEDURE sp_penyewa_ajukan_keluhan(
    IN p_akun_penyewa_id INT UNSIGNED,
    IN p_kode_tiket VARCHAR(30),
    IN p_kontrak_id INT UNSIGNED,
    IN p_kategori VARCHAR(30),
    IN p_judul VARCHAR(150),
    IN p_deskripsi TEXT,
    IN p_prioritas VARCHAR(15)
)
BEGIN
    DECLARE v_pemilik_kontrak_akun_id INT UNSIGNED;
    DECLARE v_status_kontrak VARCHAR(20);
    DECLARE v_keluhan_baru_id INT UNSIGNED;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT py.akun_id, ks.status_kontrak
      INTO v_pemilik_kontrak_akun_id, v_status_kontrak
      FROM kontrak_sewa ks
      JOIN penyewa py ON py.penyewa_id = ks.penyewa_id
     WHERE ks.kontrak_id = p_kontrak_id;

    IF v_pemilik_kontrak_akun_id IS NULL OR v_pemilik_kontrak_akun_id <> p_akun_penyewa_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'AKSES DITOLAK: Kontrak sewa tidak terdaftar pada akun Anda.';
    END IF;

    IF v_status_kontrak <> 'AKTIF' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Keluhan hanya dapat diajukan untuk kontrak sewa yang masih AKTIF.';
    END IF;

    INSERT INTO keluhan_penyewa (
        kode_tiket, kontrak_id, kategori_keluhan, judul_keluhan,
        deskripsi_keluhan, prioritas, status_keluhan
    ) VALUES (
        p_kode_tiket, p_kontrak_id, p_kategori, p_judul,
        p_deskripsi, p_prioritas, 'DIAJUKAN'
    );

    SET v_keluhan_baru_id = LAST_INSERT_ID();

    INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
    VALUES (NOW(), p_akun_penyewa_id, 'keluhan_penyewa', 'INSERT', CAST(v_keluhan_baru_id AS CHAR),
            CONCAT('Tiket keluhan ', p_kode_tiket, ': ', p_judul));

    COMMIT;
END$$

-- SP 6: Konfirmasi atau Penolakan Bukti Pembayaran Penyewa oleh Admin/Operator
DROP PROCEDURE IF EXISTS sp_konfirmasi_pembayaran_penyewa$$
CREATE PROCEDURE sp_konfirmasi_pembayaran_penyewa(
    IN p_pengajuan_id BIGINT UNSIGNED,
    IN p_admin_id INT UNSIGNED,
    IN p_keputusan VARCHAR(20),
    IN p_catatan VARCHAR(255),
    IN p_kode_pembayaran VARCHAR(40)
)
BEGIN
    DECLARE v_status VARCHAR(30);
    DECLARE v_tagihan_id BIGINT UNSIGNED;
    DECLARE v_akun_id INT UNSIGNED;
    DECLARE v_jumlah DECIMAL(12, 2);
    DECLARE v_metode VARCHAR(30);
    DECLARE v_ref VARCHAR(100);
    DECLARE v_kode_pengajuan VARCHAR(40);
    DECLARE v_sisa_terkunci DECIMAL(12, 2);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT status_pengajuan, tagihan_id, akun_id, jumlah_bayar, metode_bayar, referensi_bukti, kode_pengajuan
      INTO v_status, v_tagihan_id, v_akun_id, v_jumlah, v_metode, v_ref, v_kode_pengajuan
      FROM pengajuan_pembayaran
     WHERE pengajuan_id = p_pengajuan_id
       FOR UPDATE;

    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Data pengajuan pembayaran tidak ditemukan.';
    END IF;

    IF v_status <> 'MENUNGGU_KONFIRMASI' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Pengajuan pembayaran ini sudah diproses sebelumnya.';
    END IF;

    IF p_keputusan = 'DIKONFIRMASI' THEN
        IF EXISTS (SELECT 1 FROM pembayaran_tagihan WHERE kode_pembayaran = p_kode_pembayaran) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'GAGAL: Kode pembayaran sudah pernah digunakan (duplikat).';
        END IF;

        SELECT sisa_tagihan
          INTO v_sisa_terkunci
          FROM tagihan_bulanan
         WHERE tagihan_id = v_tagihan_id
           FOR UPDATE;

        INSERT INTO pembayaran_tagihan (
            kode_pembayaran, tagihan_id, tanggal_bayar,
            jumlah_bayar, metode_bayar, referensi_bukti, diinput_oleh, catatan
        ) VALUES (
            p_kode_pembayaran, v_tagihan_id, NOW(),
            v_jumlah, v_metode, COALESCE(v_ref, v_kode_pengajuan), v_akun_id,
            CONCAT('Disahkan admin dari ', v_kode_pengajuan)
        );

        UPDATE pengajuan_pembayaran
           SET status_pengajuan = 'DIKONFIRMASI',
               dikonfirmasi_oleh = p_admin_id,
               catatan_admin = COALESCE(p_catatan, CONCAT('Dikonfirmasi sah (', p_kode_pembayaran, ')')),
               dikonfirmasi_pada = NOW()
         WHERE pengajuan_id = p_pengajuan_id;

        INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
        VALUES (NOW(), p_admin_id, 'pengajuan_pembayaran', 'UPDATE', CAST(p_pengajuan_id AS CHAR),
                CONCAT('DIKONFIRMASI ', v_kode_pengajuan, ' -> ', p_kode_pembayaran));
    ELSE
        UPDATE pengajuan_pembayaran
           SET status_pengajuan = 'DITOLAK',
               dikonfirmasi_oleh = p_admin_id,
               catatan_admin = p_catatan,
               dikonfirmasi_pada = NOW()
         WHERE pengajuan_id = p_pengajuan_id;

        INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
        VALUES (NOW(), p_admin_id, 'pengajuan_pembayaran', 'UPDATE', CAST(p_pengajuan_id AS CHAR),
                CONCAT('DITOLAK ', v_kode_pengajuan, ': ', COALESCE(p_catatan, '-')));
    END IF;

    COMMIT;
END$$

-- SP 7: Konfirmasi atau Penolakan Pengajuan Sewa Kamar oleh Admin/Operator
DROP PROCEDURE IF EXISTS sp_konfirmasi_pengajuan_sewa$$
CREATE PROCEDURE sp_konfirmasi_pengajuan_sewa(
    IN p_pengajuan_sewa_id BIGINT UNSIGNED,
    IN p_admin_id INT UNSIGNED,
    IN p_keputusan VARCHAR(20),
    IN p_nomor_kontrak VARCHAR(35),
    IN p_harga_disepakati DECIMAL(12, 2),
    IN p_jumlah_deposit DECIMAL(12, 2),
    IN p_catatan VARCHAR(255)
)
BEGIN
    DECLARE v_status VARCHAR(30);
    DECLARE v_unit_id INT UNSIGNED;
    DECLARE v_penyewa_id INT UNSIGNED;
    DECLARE v_tgl_mulai DATE;
    DECLARE v_tgl_selesai DATE;
    DECLARE v_kode_pengajuan VARCHAR(40);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT status_pengajuan, unit_id, penyewa_id, tanggal_mulai, tanggal_selesai, kode_pengajuan
      INTO v_status, v_unit_id, v_penyewa_id, v_tgl_mulai, v_tgl_selesai, v_kode_pengajuan
      FROM pengajuan_sewa
     WHERE pengajuan_sewa_id = p_pengajuan_sewa_id
       FOR UPDATE;

    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Data pengajuan sewa tidak ditemukan.';
    END IF;

    IF v_status <> 'MENUNGGU_KONFIRMASI' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GAGAL: Pengajuan sewa ini sudah diproses sebelumnya.';
    END IF;

    IF p_keputusan = 'DISETUJUI' THEN
        CALL sp_buat_kontrak_sewa(
            p_nomor_kontrak,
            v_unit_id,
            v_penyewa_id,
            p_admin_id,
            v_tgl_mulai,
            v_tgl_selesai,
            p_harga_disepakati,
            p_jumlah_deposit
        );

        UPDATE pengajuan_sewa
           SET status_pengajuan = 'DISETUJUI',
               diproses_oleh = p_admin_id,
               catatan_admin = COALESCE(p_catatan, CONCAT('Kontrak ', p_nomor_kontrak, ' dibuat')),
               diproses_pada = NOW()
         WHERE pengajuan_sewa_id = p_pengajuan_sewa_id;

        INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
        VALUES (NOW(), p_admin_id, 'pengajuan_sewa', 'UPDATE', CAST(p_pengajuan_sewa_id AS CHAR),
                CONCAT('DISETUJUI ', v_kode_pengajuan, ' -> ', p_nomor_kontrak));
    ELSE
        UPDATE pengajuan_sewa
           SET status_pengajuan = 'DITOLAK',
               diproses_oleh = p_admin_id,
               catatan_admin = p_catatan,
               diproses_pada = NOW()
         WHERE pengajuan_sewa_id = p_pengajuan_sewa_id;

        INSERT INTO log_aktivitas_sistem (waktu_kejadian, akun_id, nama_tabel, aksi, id_referensi, nilai_baru)
        VALUES (NOW(), p_admin_id, 'pengajuan_sewa', 'UPDATE', CAST(p_pengajuan_sewa_id AS CHAR),
                CONCAT('DITOLAK ', v_kode_pengajuan, ': ', COALESCE(p_catatan, '-')));
    END IF;

    COMMIT;
END$$

DELIMITER ;

-- ============================================================================
-- D. VIEWS LAPORAN, KEAMANAN DATA & PORTAL PENYEWA (6 VIEW)
-- ============================================================================

-- View 1: Penyamaran Data Sensitif Penyewa (NIK & No HP dimasking)
CREATE OR REPLACE VIEW vw_penyewa_terbatas AS
SELECT
    penyewa_id,
    CONCAT(LEFT(nik, 4), '********', RIGHT(nik, 4)) AS nik_tersamar,
    nama_lengkap,
    jenis_kelamin,
    CONCAT(LEFT(no_hp, 4), '****', RIGHT(no_hp, 3)) AS no_hp_tersamar,
    pekerjaan,
    dibuat_pada
FROM penyewa;

-- View 2: Okupansi per Gedung dan per Lantai
CREATE OR REPLACE VIEW vw_okupansi_properti AS
SELECT
    g.unit_id AS gedung_id,
    g.nama_unit AS nama_gedung,
    l.unit_id AS lantai_id,
    l.nama_unit AS nama_lantai,
    COUNT(k.unit_id) AS total_kamar,
    SUM(CASE WHEN k.status_unit = 'TERISI' THEN 1 ELSE 0 END) AS kamar_terisi,
    SUM(CASE WHEN k.status_unit = 'TERSEDIA' THEN 1 ELSE 0 END) AS kamar_kosong,
    SUM(CASE WHEN k.status_unit = 'PERBAIKAN' THEN 1 ELSE 0 END) AS kamar_perbaikan,
    ROUND(
        (SUM(CASE WHEN k.status_unit = 'TERISI' THEN 1 ELSE 0 END) / NULLIF(COUNT(k.unit_id), 0)) * 100,
        2
    ) AS persentase_okupansi
FROM unit_properti g
JOIN unit_properti l ON l.induk_unit_id = g.unit_id AND l.tipe_unit = 'LANTAI'
LEFT JOIN unit_properti k ON k.induk_unit_id = l.unit_id AND k.tipe_unit = 'KAMAR'
WHERE g.tipe_unit = 'GEDUNG'
GROUP BY g.unit_id, g.nama_unit, l.unit_id, l.nama_unit;

-- View 3: Laporan Umur Piutang (Aging Receivable: 0-30, 31-60, > 60 hari)
CREATE OR REPLACE VIEW vw_umur_piutang AS
SELECT
    t.tagihan_id,
    t.nomor_tagihan,
    t.periode_bulan,
    k.nomor_kontrak,
    u.kode_unit AS kode_kamar,
    p.nama_lengkap AS nama_penyewa,
    t.tanggal_jatuh_tempo,
    GREATEST(DATEDIFF(CURDATE(), t.tanggal_jatuh_tempo), 0) AS hari_tunggakan,
    CASE
        WHEN DATEDIFF(CURDATE(), t.tanggal_jatuh_tempo) <= 30 THEN '0-30 Hari'
        WHEN DATEDIFF(CURDATE(), t.tanggal_jatuh_tempo) <= 60 THEN '31-60 Hari'
        ELSE '> 60 Hari'
    END AS kategori_umur_piutang,
    t.total_tagihan,
    t.total_terbayar,
    t.sisa_tagihan,
    t.status_tagihan
FROM tagihan_bulanan t
JOIN kontrak_sewa k ON k.kontrak_id = t.kontrak_id
JOIN unit_properti u ON u.unit_id = k.unit_id
JOIN penyewa p ON p.penyewa_id = k.penyewa_id
WHERE t.status_tagihan IN ('BELUM', 'SEBAGIAN');

-- View 4: Laporan Pemakaian Listrik per Kamar per Bulan
CREATE OR REPLACE VIEW vw_pemakaian_listrik_bulanan AS
SELECT
    m.meter_id,
    m.periode_bulan,
    g.nama_unit AS nama_gedung,
    l.nama_unit AS nama_lantai,
    k.kode_unit AS kode_kamar,
    k.nama_unit AS nama_kamar,
    m.meter_awal,
    m.meter_akhir,
    m.pemakaian_kwh,
    k.tarif_kwh,
    ROUND(m.pemakaian_kwh * k.tarif_kwh, 2) AS estimasi_biaya_listrik
FROM pencatatan_meter_listrik m
JOIN unit_properti k ON k.unit_id = m.unit_id
LEFT JOIN unit_properti l ON l.unit_id = k.induk_unit_id
LEFT JOIN unit_properti g ON g.unit_id = l.induk_unit_id;

-- View 5: Isolasi Data Penyewa Berdasarkan Pemilik Properti (Aturan Bisnis #7)
CREATE OR REPLACE VIEW vw_penyewa_per_pemilik AS
SELECT
    pm.pemilik_id,
    pm.akun_id AS pemilik_akun_id,
    pm.nama_pemilik,
    u.kode_unit AS kode_kamar,
    u.nama_unit AS nama_kamar,
    ks.nomor_kontrak,
    ks.tanggal_mulai,
    ks.tanggal_selesai,
    ks.status_kontrak,
    py.nama_lengkap AS nama_penyewa,
    CONCAT(LEFT(py.nik, 4), '********', RIGHT(py.nik, 4)) AS nik_tersamar,
    py.no_hp AS no_hp_penyewa
FROM pemilik_properti pm
JOIN unit_properti u ON u.pemilik_id = pm.pemilik_id AND u.tipe_unit = 'KAMAR'
JOIN kontrak_sewa ks ON ks.unit_id = u.unit_id
JOIN penyewa py ON py.penyewa_id = ks.penyewa_id;

-- View 6: Portal Tagihan & Kontrak Khusus Penyewa Login
CREATE OR REPLACE VIEW vw_portal_tagihan_penyewa AS
SELECT
    py.akun_id AS penyewa_akun_id,
    py.penyewa_id,
    py.nama_lengkap AS nama_penyewa,
    ks.kontrak_id,
    ks.nomor_kontrak,
    ks.status_kontrak,
    g.nama_unit AS nama_gedung,
    l.nama_unit AS nama_lantai,
    k.kode_unit AS kode_kamar,
    k.nama_unit AS nama_kamar,
    t.tagihan_id,
    t.nomor_tagihan,
    t.periode_bulan,
    t.tanggal_terbit,
    t.tanggal_jatuh_tempo,
    t.biaya_sewa,
    t.biaya_listrik,
    t.biaya_fasilitas,
    t.total_tagihan,
    t.total_terbayar,
    t.sisa_tagihan,
    t.status_tagihan
FROM penyewa py
JOIN kontrak_sewa ks ON ks.penyewa_id = py.penyewa_id
JOIN unit_properti k ON k.unit_id = ks.unit_id
LEFT JOIN unit_properti l ON l.unit_id = k.induk_unit_id
LEFT JOIN unit_properti g ON g.unit_id = l.induk_unit_id
LEFT JOIN tagihan_bulanan t ON t.kontrak_id = ks.kontrak_id;

-- View 7: Peringkat Properti per Pendapatan (Window Function DENSE_RANK)
CREATE OR REPLACE VIEW vw_peringkat_pendapatan_properti AS
SELECT
    g.unit_id AS gedung_id,
    g.kode_unit AS kode_gedung,
    g.nama_unit AS nama_gedung,
    pm.nama_pemilik,
    COUNT(DISTINCT k.unit_id) AS total_kamar,
    COUNT(DISTINCT t.tagihan_id) AS jumlah_tagihan,
    COALESCE(SUM(t.total_tagihan), 0.00) AS total_tagihan,
    COALESCE(SUM(t.total_terbayar), 0.00) AS total_pendapatan_terbayar,
    COALESCE(SUM(t.sisa_tagihan), 0.00) AS total_piutang,
    DENSE_RANK() OVER (ORDER BY COALESCE(SUM(t.total_terbayar), 0.00) DESC) AS peringkat_pendapatan
FROM unit_properti g
JOIN pemilik_properti pm ON pm.pemilik_id = g.pemilik_id
LEFT JOIN unit_properti l ON l.induk_unit_id = g.unit_id AND l.tipe_unit = 'LANTAI'
LEFT JOIN unit_properti k ON k.induk_unit_id = l.unit_id AND k.tipe_unit = 'KAMAR'
LEFT JOIN kontrak_sewa ks ON ks.unit_id = k.unit_id
LEFT JOIN tagihan_bulanan t ON t.kontrak_id = ks.kontrak_id
WHERE g.tipe_unit = 'GEDUNG'
GROUP BY g.unit_id, g.kode_unit, g.nama_unit, pm.nama_pemilik;

-- ============================================================================
-- E. SCHEDULED EVENT: Pembuatan Tagihan Otomatis Setiap Tanggal 1
-- ============================================================================
SET GLOBAL event_scheduler = ON;

DROP EVENT IF EXISTS evt_generate_tagihan_tanggal_1;
CREATE EVENT evt_generate_tagihan_tanggal_1
ON SCHEDULE EVERY 1 MONTH
STARTS DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-01 00:05:00')
DO
    CALL sp_generate_tagihan_bulanan(DATE_FORMAT(CURDATE(), '%Y-%m'), 1);

-- ============================================================================
-- F. KEAMANAN DATABASE: 3 User dengan Pemisahan Hak Akses (Least Privilege)
-- ============================================================================
CREATE USER IF NOT EXISTS 'kos_aplikasi'@'%' IDENTIFIED BY 'AppKos#2026Strong!';
CREATE USER IF NOT EXISTS 'kos_laporan'@'%' IDENTIFIED BY 'RepKos#2026ReadOnly!';
CREATE USER IF NOT EXISTS 'kos_admin'@'%' IDENTIFIED BY 'AdmKos#2026RootDb!';

-- 1. User Aplikasi Laravel (CRUD operasional & EXECUTE SP/Function, tanpa DDL)
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE
   ON db_kos_properti.*
   TO 'kos_aplikasi'@'%';

-- 2. User Laporan (HANYA boleh membaca VIEW laporan, dilarang akses tabel mentah)
GRANT SELECT ON db_kos_properti.vw_penyewa_terbatas TO 'kos_laporan'@'%';
GRANT SELECT ON db_kos_properti.vw_okupansi_properti TO 'kos_laporan'@'%';
GRANT SELECT ON db_kos_properti.vw_umur_piutang TO 'kos_laporan'@'%';
GRANT SELECT ON db_kos_properti.vw_pemakaian_listrik_bulanan TO 'kos_laporan'@'%';
GRANT SELECT ON db_kos_properti.vw_penyewa_per_pemilik TO 'kos_laporan'@'%';
GRANT SELECT ON db_kos_properti.vw_portal_tagihan_penyewa TO 'kos_laporan'@'%';
GRANT SELECT ON db_kos_properti.vw_peringkat_pendapatan_properti TO 'kos_laporan'@'%';

-- 3. User Admin DBA
GRANT ALL PRIVILEGES ON db_kos_properti.* TO 'kos_admin'@'%' WITH GRANT OPTION;

FLUSH PRIVILEGES;