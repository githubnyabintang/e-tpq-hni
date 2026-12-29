export type UserRole = 'ustadz' | 'orang_tua';

export type PresensiStatus = 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit' | 'Alpa';

export type StatusNonPunitif =
  | 'Mulai Dikenalkan'
  | 'Sedang Dimantapkan'
  | 'Lancar & Lanjut';

export type KlasterJilid = 'Dasar' | 'Menengah' | 'Lanjut';

export type KategoriMateri = 'Doa' | 'Surah' | 'Shalat' | 'Adab';

export type ZonaKey = 'misi' | 'siap' | 'setor';

export type SyncState = 'synced' | 'pending' | 'syncing';

export type ActiveView =
  | 'beranda'
  | 'sesi'
  | 'santri'
  | 'majelis'
  | 'materi'
  | 'portal'
  | 'laporan'
  | 'kios';

export const PRESENSI_OPTIONS: PresensiStatus[] = [
  'Hadir',
  'Terlambat',
  'Izin',
  'Sakit',
  'Alpa',
];

export const STATUS_NON_PUNITIF_OPTIONS: StatusNonPunitif[] = [
  'Mulai Dikenalkan',
  'Sedang Dimantapkan',
  'Lancar & Lanjut',
];

export const KATEGORI_MATERI_OPTIONS: KategoriMateri[] = [
  'Doa',
  'Surah',
  'Shalat',
  'Adab',
];

export interface TpqSettings {
  id: string;
  nama_lembaga: string;
  alamat_masjid: string;
  zona_waktu: 'WITA';
  kop_subjudul: string;
  nama_kepala_tpq: string;
  preset_catatan: string[];
  palet_aktif: string;
  owner_uid: string;
  updated_at?: string;
}

export interface UserProfile {
  uid: string;
  role: UserRole;
  nama: string;
  email?: string;
  majelis_id: string;
  majelis_anak_ids: string[];
  no_wa: string;
  updated_at?: string;
}

export interface Majelis {
  majelis_id: string;
  nama_majelis: string;
  ustadz_uid: string;
  nama_ustadz: string;
  klaster_fokus: KlasterJilid | 'Campuran';
  jadwal_rutin: string[];
  status_aktif: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Santri {
  santri_id: string;
  majelis_id: string;
  wali_uid: string;
  nama_lengkap: string;
  panggilan_kios: string;
  nama_wali: string;
  no_wa_wali: string;
  jilid_aktif: number;
  hal_aktif: number;
  baris_aktif: number;
  target_harian: string;
  status_terakhir: StatusNonPunitif;
  total_bintang_bulan: number;
  status_aktif: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface JadwalSesi {
  sesi_id: string;
  majelis_id: string;
  tanggal_wita: string;
  siklus_hari: 1 | 2;
  status_sesi: 'terjadwal' | 'berlangsung' | 'selesai';
  zona_misi: string[];
  zona_siap: string[];
  zona_setor: string[];
  updated_at?: string;
}

export interface SetoranIqra {
  doc_id: string;
  majelis_id: string;
  santri_id: string;
  wali_uid: string;
  tanggal_wita: string;
  sesi_ke: number;
  presensi_5: PresensiStatus;
  jilid: number;
  halaman: number;
  baris: number;
  status_non_punitif: StatusNonPunitif;
  bintang_adab: number;
  catatan: string;
  client_updated_ms: number;
  versi_revisi: number;
  server_ts?: string;
}

export interface KatalogMateri {
  materi_id: string;
  majelis_id: string;
  kategori: KategoriMateri;
  judul: string;
  target_klaster: KlasterJilid | 'Semua';
  urutan: number;
  aktif: boolean;
  updated_at?: string;
}

export interface ProgresMateri {
  doc_id: string;
  majelis_id: string;
  santri_id: string;
  wali_uid: string;
  materi_id: string;
  status_non_punitif: StatusNonPunitif;
  tanggal_wita: string;
  catatan: string;
  server_ts?: string;
}

export interface RekapBulanan {
  doc_id: string;
  majelis_id: string;
  santri_id: string;
  wali_uid: string;
  periode: string;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  alpa: number;
  iqra_awal: string;
  iqra_akhir: string;
  total_bintang: number;
  materi_tuntas: string[];
  updated_at?: string;
}

export interface OfflineQueueItem {
  id: string;
  collection: string;
  docId: string;
  action: string;
  label: string;
  createdAtMs: number;
}
