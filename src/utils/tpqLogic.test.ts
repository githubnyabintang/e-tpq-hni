import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceQueueAfterSetoran,
  buildProgresMateriDocId,
  buildRekapDocId,
  buildSetoranDocId,
  buildWhatsAppLink,
  clampNumber,
  computeRekapBulanan,
  formatPeriodeIndonesia,
  formatTanggalIndonesia,
  getKlasterJilid,
  getSessionPhase,
  getWitaParts,
  moveSantriToZone,
  validateMateriInput,
  validateSantriInput,
} from './tpqLogic';
import type { JadwalSesi, KatalogMateri, ProgresMateri, Santri, SetoranIqra } from '../types/tpq';

test('getWitaParts converts UTC timestamp strictly to WITA (UTC+8)', () => {
  // 2026-12-28 20:30:00 UTC => 2026-12-29 04:30:00 WITA
  const utc = new Date(Date.UTC(2026, 11, 28, 20, 30, 0));
  const parts = getWitaParts(utc);
  assert.equal(parts.tanggalWita, '2026-12-29');
  assert.equal(parts.periode, '2026-12');
  assert.equal(parts.jamWita, '04:30');
});

test('formatTanggalIndonesia and formatPeriodeIndonesia render readable Indonesian dates', () => {
  assert.equal(formatTanggalIndonesia('2026-12-28'), '28 Desember 2026');
  assert.equal(formatPeriodeIndonesia('2026-12'), 'Desember 2026');
});

test('deterministic doc IDs prevent duplicates across offline retries', () => {
  assert.equal(buildSetoranDocId('santri-01', '2026-12-28', 1), 'santri-01_2026-12-28_1');
  assert.equal(buildProgresMateriDocId('Santri 01', 'Doa Makan'), 'santri-01_doa-makan');
  assert.equal(buildRekapDocId('santri-01', '2026-12'), 'santri-01_202612');
});

test('getKlasterJilid maps Jilid 1-6 into 3 color-coded clusters', () => {
  assert.equal(getKlasterJilid(1), 'Dasar');
  assert.equal(getKlasterJilid(2), 'Dasar');
  assert.equal(getKlasterJilid(3), 'Menengah');
  assert.equal(getKlasterJilid(4), 'Menengah');
  assert.equal(getKlasterJilid(5), 'Lanjut');
  assert.equal(getKlasterJilid(6), 'Lanjut');
});

test('moveSantriToZone removes duplicates and moves santri cleanly', () => {
  const sesi: JadwalSesi = {
    sesi_id: 'm1_2026-12-28',
    majelis_id: 'm1',
    tanggal_wita: '2026-12-28',
    siklus_hari: 1,
    status_sesi: 'berlangsung',
    zona_misi: ['s3', 's4'],
    zona_siap: ['s2'],
    zona_setor: ['s1'],
  };
  const updated = moveSantriToZone(sesi, 's3', 'setor', true);
  assert.deepEqual(updated.zona_setor, ['s3', 's1']);
  assert.deepEqual(updated.zona_misi, ['s4']);
});

test('advanceQueueAfterSetoran rotates finished santri to back of misi and promotes next', () => {
  const sesi: JadwalSesi = {
    sesi_id: 'm1_2026-12-28',
    majelis_id: 'm1',
    tanggal_wita: '2026-12-28',
    siklus_hari: 2,
    status_sesi: 'berlangsung',
    zona_misi: ['s4', 's5'],
    zona_siap: ['s2', 's3'],
    zona_setor: ['s1'],
  };
  const next = advanceQueueAfterSetoran(sesi, 's1');
  assert.deepEqual(next.zona_setor, ['s2']);
  assert.deepEqual(next.zona_siap, ['s3', 's4']);
  assert.deepEqual(next.zona_misi, ['s5', 's1']);
});

test('computeRekapBulanan aggregates attendance, iqra range, stars, and completed materials', () => {
  const santri: Santri = {
    santri_id: 's1',
    majelis_id: 'm1',
    wali_uid: 'w1',
    nama_lengkap: 'Aisyah Putri Rahma',
    panggilan_kios: 'Aisyah',
    nama_wali: 'Bunda Rahma',
    no_wa_wali: '081234567890',
    jilid_aktif: 2,
    hal_aktif: 15,
    baris_aktif: 4,
    target_harian: 'Baris 4–6',
    status_terakhir: 'Lancar & Lanjut',
    total_bintang_bulan: 0,
    status_aktif: true,
  };
  const logs: SetoranIqra[] = [
    {
      doc_id: 's1_2026-12-01_1',
      majelis_id: 'm1',
      santri_id: 's1',
      wali_uid: 'w1',
      tanggal_wita: '2026-12-01',
      sesi_ke: 1,
      presensi_5: 'Hadir',
      jilid: 2,
      halaman: 10,
      baris: 2,
      status_non_punitif: 'Sedang Dimantapkan',
      bintang_adab: 2,
      catatan: 'Fokus makhraj',
      client_updated_ms: 1000,
      versi_revisi: 1,
    },
    {
      doc_id: 's1_2026-12-08_1',
      majelis_id: 'm1',
      santri_id: 's1',
      wali_uid: 'w1',
      tanggal_wita: '2026-12-08',
      sesi_ke: 1,
      presensi_5: 'Terlambat',
      jilid: 2,
      halaman: 15,
      baris: 4,
      status_non_punitif: 'Lancar & Lanjut',
      bintang_adab: 3,
      catatan: 'Lancar',
      client_updated_ms: 2000,
      versi_revisi: 1,
    },
  ];
  const katalog: KatalogMateri[] = [
    {
      materi_id: 'mat1',
      majelis_id: 'm1',
      kategori: 'Doa',
      judul: 'Doa Sebelum Belajar',
      target_klaster: 'Dasar',
      urutan: 1,
      aktif: true,
    },
  ];
  const progres: ProgresMateri[] = [
    {
      doc_id: 's1_mat1',
      majelis_id: 'm1',
      santri_id: 's1',
      wali_uid: 'w1',
      materi_id: 'mat1',
      status_non_punitif: 'Lancar & Lanjut',
      tanggal_wita: '2026-12-08',
      catatan: 'Hafal lancar',
    },
  ];

  const rekap = computeRekapBulanan(santri, logs, progres, katalog, '2026-12');
  assert.equal(rekap.hadir, 1);
  assert.equal(rekap.terlambat, 1);
  assert.equal(rekap.total_bintang, 5);
  assert.equal(rekap.iqra_awal, 'Jilid 2, Hal 10, Brs 2');
  assert.equal(rekap.iqra_akhir, 'Jilid 2, Hal 15, Brs 4');
  assert.deepEqual(rekap.materi_tuntas, ['Doa Sebelum Belajar']);
});

test('buildWhatsAppLink normalizes 08... to 628... and encodes warm message', () => {
  const santri: Santri = {
    santri_id: 's1',
    majelis_id: 'm1',
    wali_uid: 'w1',
    nama_lengkap: 'Rayyan Malik',
    panggilan_kios: 'Rayyan',
    nama_wali: 'Ayah Malik',
    no_wa_wali: '0812-3456-7890',
    jilid_aktif: 3,
    hal_aktif: 12,
    baris_aktif: 5,
    target_harian: 'Baris 5–7',
    status_terakhir: 'Lancar & Lanjut',
    total_bintang_bulan: 9,
    status_aktif: true,
  };
  const url = buildWhatsAppLink(santri.no_wa_wali, santri);
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(decodeURIComponent(url).includes('Rayyan Malik'));
  assert.ok(decodeURIComponent(url).includes('Jilid 3'));
});

test('validators and helpers enforce PRD bounds cleanly', () => {
  assert.equal(clampNumber(99, 1, 32), 32);
  assert.equal(clampNumber(-2, 1, 6), 1);
  assert.equal(getSessionPhase(3).range, '00–05 mnt');
  assert.equal(getSessionPhase(22).range, '10–48 mnt');
  assert.equal(getSessionPhase(58).range, '55–60 mnt');
  assert.ok(
    validateSantriInput({
      nama_lengkap: 'A',
      panggilan_kios: 'Ali',
      jilid_aktif: 1,
      hal_aktif: 1,
      baris_aktif: 1,
    })
  );
  assert.equal(
    validateSantriInput({
      nama_lengkap: 'Ali Imran',
      panggilan_kios: 'Ali',
      jilid_aktif: 2,
      hal_aktif: 12,
      baris_aktif: 4,
    }),
    null
  );
  assert.ok(validateMateriInput({ judul: 'X', urutan: 1 }));
  assert.equal(validateMateriInput({ judul: 'Surah Al-Fatihah', urutan: 1 }), null);
});
