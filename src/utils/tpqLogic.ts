import type {
  JadwalSesi,
  KatalogMateri,
  KlasterJilid,
  PresensiStatus,
  ProgresMateri,
  RekapBulanan,
  Santri,
  SetoranIqra,
  StatusNonPunitif,
  ZonaKey,
} from '../types/tpq';

/**
 * Operational timezone lock: WITA (UTC+8 — Makassar / Sulawesi Selatan)
 */
const WITA_OFFSET_MS = 8 * 60 * 60 * 1000;

export function getWitaParts(date: Date = new Date()): {
  year: string;
  month: string;
  day: string;
  hours: string;
  minutes: string;
  seconds: string;
  tanggalWita: string;
  periode: string;
  jamWita: string;
} {
  const wita = new Date(date.getTime() + WITA_OFFSET_MS);
  const year = String(wita.getUTCFullYear());
  const month = String(wita.getUTCMonth() + 1).padStart(2, '0');
  const day = String(wita.getUTCDate()).padStart(2, '0');
  const hours = String(wita.getUTCHours()).padStart(2, '0');
  const minutes = String(wita.getUTCMinutes()).padStart(2, '0');
  const seconds = String(wita.getUTCSeconds()).padStart(2, '0');
  return {
    year,
    month,
    day,
    hours,
    minutes,
    seconds,
    tanggalWita: `${year}-${month}-${day}`,
    periode: `${year}-${month}`,
    jamWita: `${hours}:${minutes}`,
  };
}

export function formatTanggalIndonesia(tanggalWita: string): string {
  const bulan = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const parts = tanggalWita.split('-');
  if (parts.length !== 3) return tanggalWita;
  const [y, m, d] = parts;
  const idx = parseInt(m, 10) - 1;
  if (idx < 0 || idx > 11) return tanggalWita;
  return `${parseInt(d, 10)} ${bulan[idx]} ${y}`;
}

export function formatPeriodeIndonesia(periode: string): string {
  const bulan = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const parts = periode.split('-');
  if (parts.length !== 2) return periode;
  const [y, m] = parts;
  const idx = parseInt(m, 10) - 1;
  if (idx < 0 || idx > 11) return periode;
  return `${bulan[idx]} ${y}`;
}

/**
 * Deterministic IDs prevent duplicate writes on offline retry
 */
export function buildSetoranDocId(
  santriId: string,
  tanggalWita: string,
  sesiKe = 1
): string {
  return `${sanitizeId(santriId)}_${tanggalWita}_${sesiKe}`;
}

export function buildProgresMateriDocId(santriId: string, materiId: string): string {
  return `${sanitizeId(santriId)}_${sanitizeId(materiId)}`;
}

export function buildRekapDocId(santriId: string, periode: string): string {
  return `${sanitizeId(santriId)}_${periode.replace('-', '')}`;
}

export function buildSesiDocId(majelisId: string, tanggalWita: string): string {
  return `${sanitizeId(majelisId)}_${tanggalWita}`;
}

export function sanitizeId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

/**
 * Jilid Iqra cluster color-coding (no glaring red!)
 */
export function getKlasterJilid(jilid: number): KlasterJilid {
  if (jilid <= 2) return 'Dasar';
  if (jilid <= 4) return 'Menengah';
  return 'Lanjut';
}

export function getKlasterStyle(klaster: KlasterJilid): {
  label: string;
  hex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  desc: string;
} {
  switch (klaster) {
    case 'Dasar':
      return {
        label: 'Dasar (Jilid 1–2)',
        hex: '#D49B35',
        bgClass: 'bg-[#D49B35]/15',
        textClass: 'text-[#8C6115]',
        borderClass: 'border-[#D49B35]/35',
        desc: 'Pengenalan huruf hijaiyah & bacaan dasar',
      };
    case 'Menengah':
      return {
        label: 'Menengah (Jilid 3–4)',
        hex: '#3E6B48',
        bgClass: 'bg-[#3E6B48]/14',
        textClass: 'text-[#2D5035]',
        borderClass: 'border-[#3E6B48]/30',
        desc: 'Penguatan harakat panjang & sambung kata',
      };
    case 'Lanjut':
      return {
        label: 'Lanjut (Jilid 5–6)',
        hex: '#6E3F22',
        bgClass: 'bg-[#6E3F22]/14',
        textClass: 'text-[#5A321A]',
        borderClass: 'border-[#6E3F22]/30',
        desc: 'Pemantapan tajwid praktis menuju Al-Qur’an',
      };
  }
}

export function getStatusNonPunitifStyle(status: StatusNonPunitif): {
  bgClass: string;
  textClass: string;
  borderClass: string;
  hex: string;
  short: string;
} {
  switch (status) {
    case 'Mulai Dikenalkan':
      return {
        bgClass: 'bg-[#987B6D]/16',
        textClass: 'text-[#5E493F]',
        borderClass: 'border-[#987B6D]/35',
        hex: '#987B6D',
        short: 'Mulai Dikenalkan',
      };
    case 'Sedang Dimantapkan':
      return {
        bgClass: 'bg-[#D49B35]/18',
        textClass: 'text-[#875D12]',
        borderClass: 'border-[#D49B35]/40',
        hex: '#D49B35',
        short: 'Sedang Dimantapkan',
      };
    case 'Lancar & Lanjut':
      return {
        bgClass: 'bg-[#3E6B48]/16',
        textClass: 'text-[#2B4E33]',
        borderClass: 'border-[#3E6B48]/35',
        hex: '#3E6B48',
        short: 'Lancar & Lanjut',
      };
  }
}

/**
 * All 5 attendance statuses with calm, child-friendly non-red tones
 */
export function getPresensiStyle(status: PresensiStatus): {
  activeBg: string;
  activeText: string;
  dotColor: string;
} {
  switch (status) {
    case 'Hadir':
      return {
        activeBg: 'bg-[#3E6B48] text-[#F7F2E9] border-[#3E6B48]',
        activeText: 'text-[#2D5035]',
        dotColor: 'bg-[#3E6B48]',
      };
    case 'Terlambat':
      return {
        activeBg: 'bg-[#C99A52] text-[#2E201D] border-[#C99A52]',
        activeText: 'text-[#8A611C]',
        dotColor: 'bg-[#C99A52]',
      };
    case 'Izin':
      return {
        activeBg: 'bg-[#987B6D] text-[#F7F2E9] border-[#987B6D]',
        activeText: 'text-[#6A5449]',
        dotColor: 'bg-[#987B6D]',
      };
    case 'Sakit':
      return {
        activeBg: 'bg-[#6E4D41] text-[#F7F2E9] border-[#6E4D41]',
        activeText: 'text-[#6E4D41]',
        dotColor: 'bg-[#6E4D41]',
      };
    case 'Alpa':
      return {
        activeBg: 'bg-[#2E201D] text-[#F0E8DE] border-[#2E201D]',
        activeText: 'text-[#5C4B45]',
        dotColor: 'bg-[#2E201D]/60',
      };
  }
}

/**
 * 3-Zone Queue Movement Reducer (pure & immutable)
 */
export function moveSantriToZone(
  sesi: JadwalSesi,
  santriId: string,
  targetZone: ZonaKey,
  insertAtTop = false
): JadwalSesi {
  const remove = (list: string[]) => list.filter((id) => id !== santriId);
  const misi = remove(sesi.zona_misi);
  const siap = remove(sesi.zona_siap);
  const setor = remove(sesi.zona_setor);

  const push = (list: string[]) => (insertAtTop ? [santriId, ...list] : [...list, santriId]);

  if (targetZone === 'misi') {
    return { ...sesi, zona_misi: push(misi), zona_siap: siap, zona_setor: setor };
  }
  if (targetZone === 'siap') {
    return { ...sesi, zona_misi: misi, zona_siap: push(siap), zona_setor: setor };
  }
  return { ...sesi, zona_misi: misi, zona_siap: siap, zona_setor: push(setor) };
}

/**
 * Automatically advance queue after a santri completes setoran:
 * move finished santri to end of Zona Misi Sunyi, promote first Zona Siap -> Setor,
 * and promote first Zona Misi -> Siap (keeping flow smooth and calm).
 */
export function advanceQueueAfterSetoran(
  sesi: JadwalSesi,
  finishedSantriId: string
): JadwalSesi {
  let misi = sesi.zona_misi.filter((id) => id !== finishedSantriId);
  let siap = sesi.zona_siap.filter((id) => id !== finishedSantriId);
  let setor = sesi.zona_setor.filter((id) => id !== finishedSantriId);

  // Move finished santri calmly to back of Misi Sunyi
  misi = [...misi, finishedSantriId];

  if (setor.length === 0 && siap.length > 0) {
    const [nextSetor, ...restSiap] = siap;
    setor = [nextSetor];
    siap = restSiap;
  }

  if (siap.length < 2 && misi.length > 1) {
    const candidate = misi[0];
    if (candidate !== finishedSantriId) {
      siap = [...siap, candidate];
      misi = misi.slice(1);
    }
  }

  return {
    ...sesi,
    zona_misi: misi,
    zona_siap: siap,
    zona_setor: setor,
  };
}

/**
 * Clamp helper for numeric steppers
 */
export function clampNumber(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

/**
 * Build monthly aggregate (rekap_bulanan) for a single santri
 */
export function computeRekapBulanan(
  santri: Santri,
  setoranList: SetoranIqra[],
  progresList: ProgresMateri[],
  katalogList: KatalogMateri[],
  periode: string
): RekapBulanan {
  const logs = setoranList
    .filter((s) => s.santri_id === santri.santri_id && s.tanggal_wita.startsWith(periode))
    .sort((a, b) =>
      a.tanggal_wita === b.tanggal_wita
        ? a.sesi_ke - b.sesi_ke
        : a.tanggal_wita.localeCompare(b.tanggal_wita)
    );

  const counts = { Hadir: 0, Terlambat: 0, Izin: 0, Sakit: 0, Alpa: 0 };
  let totalBintang = 0;

  for (const log of logs) {
    counts[log.presensi_5] += 1;
    totalBintang += log.bintang_adab;
  }

  const iqraAwal =
    logs.length > 0
      ? `Jilid ${logs[0].jilid}, Hal ${logs[0].halaman}, Brs ${logs[0].baris}`
      : `Jilid ${santri.jilid_aktif}, Hal ${santri.hal_aktif}, Brs ${santri.baris_aktif}`;

  const iqraAkhir =
    logs.length > 0
      ? `Jilid ${logs[logs.length - 1].jilid}, Hal ${logs[logs.length - 1].halaman}, Brs ${logs[logs.length - 1].baris}`
      : `Jilid ${santri.jilid_aktif}, Hal ${santri.hal_aktif}, Brs ${santri.baris_aktif}`;

  const katalogMap = new Map(katalogList.map((m) => [m.materi_id, m.judul]));
  const materiTuntas = progresList
    .filter(
      (p) =>
        p.santri_id === santri.santri_id &&
        p.status_non_punitif === 'Lancar & Lanjut'
    )
    .map((p) => katalogMap.get(p.materi_id) || p.materi_id)
    .slice(0, 30);

  return {
    doc_id: buildRekapDocId(santri.santri_id, periode),
    majelis_id: santri.majelis_id,
    santri_id: santri.santri_id,
    wali_uid: santri.wali_uid,
    periode,
    hadir: counts.Hadir,
    terlambat: counts.Terlambat,
    izin: counts.Izin,
    sakit: counts.Sakit,
    alpa: counts.Alpa,
    iqra_awal: iqraAwal,
    iqra_akhir: iqraAkhir,
    total_bintang: totalBintang,
    materi_tuntas: materiTuntas,
  };
}

/**
 * Generate a warm, child-friendly WhatsApp deep-link (wa.me) without paid gateway APIs
 */
export function buildWhatsAppLink(
  noWa: string,
  santri: Santri,
  latestSetoran?: SetoranIqra
): string {
  const digits = noWa.replace(/\D/g, '');
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;

  const tanggal = latestSetoran
    ? formatTanggalIndonesia(latestSetoran.tanggal_wita)
    : formatTanggalIndonesia(getWitaParts().tanggalWita);

  const jilid = latestSetoran?.jilid ?? santri.jilid_aktif;
  const hal = latestSetoran?.halaman ?? santri.hal_aktif;
  const baris = latestSetoran?.baris ?? santri.baris_aktif;
  const status = latestSetoran?.status_non_punitif ?? santri.status_terakhir;
  const presensi = latestSetoran?.presensi_5 ?? 'Hadir';
  const bintang = latestSetoran?.bintang_adab ?? 3;
  const catatan = latestSetoran?.catatan || 'Semangat murojaah bersama di rumah ya, ayah/bunda.';

  const message = [
    `Assalamu'alaikum warahmatullahi wabarakatuh, ${santri.nama_wali || 'Ayah/Bunda'}.`,
    ``,
    `Berikut ringkasan belajar ananda *${santri.nama_lengkap}* di *TPQ Masjid Hidayatullah Nurul Ilahi* (${tanggal}, WITA):`,
    `• Presensi: ${presensi}`,
    `• Capaian Iqra: Jilid ${jilid}, Halaman ${hal}, Baris ${baris}`,
    `• Evaluasi: ${status}`,
    `• Bintang Adab: ${'★'.repeat(bintang)}${'☆'.repeat(Math.max(0, 3 - bintang))} (${bintang}/3)`,
    `• Catatan Ustadz: ${catatan}`,
    ``,
    `Jazakumullahu khairan katsiran atas pendampingan belajar di rumah.`,
  ].join('\n');

  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Current 60-minute session phase descriptor based on elapsed minutes
 */
export function getSessionPhase(elapsedMinutes: number): {
  label: string;
  range: string;
  description: string;
} {
  if (elapsedMinutes < 5) {
    return {
      label: 'Pembukaan & Presensi',
      range: '00–05 mnt',
      description: 'Buka sesi WITA, aktifkan Mode Kios, dan catat presensi santri yang tiba.',
    };
  }
  if (elapsedMinutes < 10) {
    return {
      label: 'Distribusi Antrean 3 Zona',
      range: '05–10 mnt',
      description: 'Atur santri ke Zona Misi Sunyi, 2 terdepan di Siap, 1 di Setor.',
    };
  }
  if (elapsedMinutes < 48) {
    return {
      label: 'Siklus Setoran & Materi',
      range: '10–48 mnt',
      description: 'Catat presensi, baris Iqra, status non-punitif, dan Bintang Adab (≤ 10 dtk/santri).',
    };
  }
  if (elapsedMinutes < 55) {
    return {
      label: 'Sinkronisasi & Pesan Wali',
      range: '48–55 mnt',
      description: 'Pastikan sinkronisasi cloud hijau sage dan kirim ringkasan WhatsApp bila perlu.',
    };
  }
  return {
    label: 'Penutup & Doa Bersama',
    range: '55–60 mnt',
    description: 'Tampilkan apresiasi bintang bersama tanpa membandingkan peringkat santri.',
  };
}

/**
 * Input validators synchronized with firebase-blueprint.json maxLength / bounds
 */
export function validateSantriInput(input: {
  nama_lengkap: string;
  panggilan_kios: string;
  jilid_aktif: number;
  hal_aktif: number;
  baris_aktif: number;
}): string | null {
  if (input.nama_lengkap.trim().length < 2 || input.nama_lengkap.trim().length > 100) {
    return 'Nama lengkap santri harus 2–100 karakter.';
  }
  if (input.panggilan_kios.trim().length < 1 || input.panggilan_kios.trim().length > 24) {
    return 'Nama panggilan Mode Kios harus 1–24 karakter.';
  }
  if (input.jilid_aktif < 1 || input.jilid_aktif > 6) {
    return 'Jilid Iqra harus antara 1 sampai 6.';
  }
  if (input.hal_aktif < 1 || input.hal_aktif > 32) {
    return 'Halaman Iqra harus antara 1 sampai 32.';
  }
  if (input.baris_aktif < 1 || input.baris_aktif > 15) {
    return 'Baris Iqra harus antara 1 sampai 15.';
  }
  return null;
}

export function validateMateriInput(input: { judul: string; urutan: number }): string | null {
  if (input.judul.trim().length < 2 || input.judul.trim().length > 120) {
    return 'Judul materi harus 2–120 karakter.';
  }
  if (input.urutan < 1 || input.urutan > 200) {
    return 'Urutan materi harus antara 1 sampai 200.';
  }
  return null;
}
