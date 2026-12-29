import React, { useMemo, useState } from 'react';
import { BookOpen, Calendar, Plus, Settings, Trash2 } from 'lucide-react';
import {
  KATEGORI_MATERI_OPTIONS,
  type KategoriMateri,
  type KatalogMateri,
  type KlasterJilid,
  type Majelis,
  type TpqSettings,
} from '../types/tpq';
import { validateMateriInput } from '../utils/tpqLogic';

interface Props {
  initialTab: 'majelis' | 'materi';
  majelisList: Majelis[];
  activeMajelisId: string;
  katalogMateri: KatalogMateri[];
  settings: TpqSettings;
  onSelectMajelis: (id: string) => void;
  onAddMajelis: (data: {
    nama_majelis: string;
    nama_ustadz: string;
    klaster_fokus: KlasterJilid | 'Campuran';
    jadwal_rutin: string[];
  }) => void;
  onAddMateri: (data: {
    kategori: KategoriMateri;
    judul: string;
    target_klaster: KlasterJilid | 'Semua';
    urutan: number;
  }) => void;
  onToggleMateriAktif: (materiId: string, aktif: boolean) => void;
  onUpdateSettings: (next: TpqSettings) => void;
}

export const MajelisMateriView: React.FC<Props> = ({
  initialTab,
  majelisList,
  activeMajelisId,
  katalogMateri,
  settings,
  onSelectMajelis,
  onAddMajelis,
  onAddMateri,
  onToggleMateriAktif,
  onUpdateSettings,
}) => {
  const [tab, setTab] = useState<'majelis' | 'materi' | 'pengaturan'>(initialTab);
  const [kategoriFilter, setKategoriFilter] = useState<KategoriMateri | 'Semua'>(
    'Semua'
  );

  // Add Majelis form
  const [namaMajelis, setNamaMajelis] = useState('');
  const [namaUstadz, setNamaUstadz] = useState('');
  const [klasterFokus, setKlasterFokus] = useState<KlasterJilid | 'Campuran'>(
    'Campuran'
  );
  const [jadwalText, setJadwalText] = useState('Senin 16:00 WITA, Rabu 16:00 WITA');

  // Add Materi form
  const [katMateri, setKatMateri] = useState<KategoriMateri>('Doa');
  const [judulMateri, setJudulMateri] = useState('');
  const [targetKlaster, setTargetKlaster] = useState<KlasterJilid | 'Semua'>('Semua');
  const [urutanMateri, setUrutanMateri] = useState(
    katalogMateri.filter((m) => m.majelis_id === activeMajelisId).length + 1
  );
  const [materiError, setMateriError] = useState<string | null>(null);

  // Settings form
  const [newPreset, setNewPreset] = useState('');

  const visibleMateri = useMemo(() => {
    return katalogMateri
      .filter((m) => m.majelis_id === activeMajelisId)
      .filter((m) =>
        kategoriFilter === 'Semua' ? true : m.kategori === kategoriFilter
      )
      .sort((a, b) => a.urutan - b.urutan);
  }, [katalogMateri, activeMajelisId, kategoriFilter]);

  const handleMajelisSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (namaMajelis.trim().length < 2) return;
    onAddMajelis({
      nama_majelis: namaMajelis.trim(),
      nama_ustadz: namaUstadz.trim() || 'Ustadz Pembina',
      klaster_fokus: klasterFokus,
      jadwal_rutin: jadwalText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 7),
    });
    setNamaMajelis('');
    setNamaUstadz('');
  };

  const handleMateriSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateMateriInput({ judul: judulMateri, urutan: urutanMateri });
    if (err) {
      setMateriError(err);
      return;
    }
    setMateriError(null);
    onAddMateri({
      kategori: katMateri,
      judul: judulMateri.trim(),
      target_klaster: targetKlaster,
      urutan: urutanMateri,
    });
    setJudulMateri('');
    setUrutanMateri((v) => v + 1);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#2E201D]">
            Majelis, Materi &amp; Lembaga
          </h1>
          <p className="mt-1 text-sm text-[#6E4D41]">
            Atur kelompok belajar terisolasi, katalog materi tambahan, serta identitas
            kop PDF A4.
          </p>
        </div>

        <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#C3B3A6]/50 bg-[#F0E8DE]/75 p-1">
          {[
            { id: 'majelis', label: 'Majelis & Jadwal', icon: Calendar },
            { id: 'materi', label: 'Katalog Materi', icon: BookOpen },
            { id: 'pengaturan', label: 'Pengaturan Kop', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#2E201D] text-[#F7F2E9]'
                    : 'text-[#6E4D41] hover:text-[#2E201D]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'majelis' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-7">
            {majelisList.map((m) => {
              const active = m.majelis_id === activeMajelisId;
              return (
                <div
                  key={m.majelis_id}
                  className={`glass-panel rounded-2xl p-5 transition ${
                    active ? 'ring-2 ring-[#C99A52]' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#6E4D41]">
                        Fokus Klaster: {m.klaster_fokus}
                      </p>
                      <h2 className="mt-0.5 font-serif text-lg font-bold text-[#2E201D]">
                        {m.nama_majelis}
                      </h2>
                      <p className="text-xs text-[#6E4D41]">Pembina: {m.nama_ustadz}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectMajelis(m.majelis_id)}
                      className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#3E6B48] text-[#F7F2E9]'
                          : 'border border-[#C3B3A6]/60 bg-white/80 text-[#2E201D] hover:bg-white'
                      }`}
                    >
                      {active ? 'Sedang Aktif' : 'Pilih Majelis'}
                    </button>
                  </div>
                  <div className="mt-3 border-t border-[#C3B3A6]/30 pt-3 text-xs text-[#6E4D41]">
                    Jadwal Rutin:{' '}
                    <span className="font-mono text-[#2E201D]">
                      {m.jadwal_rutin.join(' · ')}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>

          <form
            onSubmit={handleMajelisSubmit}
            className="glass-panel h-fit rounded-2xl p-5 lg:col-span-5"
          >
            <h3 className="font-serif text-lg font-bold text-[#2E201D]">
              Buat Majelis Baru
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Nama Majelis
                </label>
                <input
                  type="text"
                  required
                  value={namaMajelis}
                  onChange={(e) => setNamaMajelis(e.target.value)}
                  placeholder="cth. Majelis Al-Fatihah"
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Nama Ustadz / Ustadzah Pembina
                </label>
                <input
                  type="text"
                  value={namaUstadz}
                  onChange={(e) => setNamaUstadz(e.target.value)}
                  placeholder="cth. Ustadzah Siti Aminah"
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Klaster Fokus
                </label>
                <select
                  value={klasterFokus}
                  onChange={(e) =>
                    setKlasterFokus(e.target.value as KlasterJilid | 'Campuran')
                  }
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                >
                  <option value="Campuran">Campuran (Jilid 1–6)</option>
                  <option value="Dasar">Dasar (Jilid 1–2)</option>
                  <option value="Menengah">Menengah (Jilid 3–4)</option>
                  <option value="Lanjut">Lanjut (Jilid 5–6)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Jadwal Rutin WITA (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={jadwalText}
                  onChange={(e) => setJadwalText(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E201D] px-4 py-2 text-sm font-semibold text-[#F7F2E9] hover:bg-[#3E6B48]"
              >
                <Plus className="h-4 w-4" />
                Tambahkan Majelis
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'materi' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="glass-panel rounded-2xl p-5 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-bold text-[#2E201D]">
                Daftar Kurikulum Pendukung
              </h2>
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#C3B3A6]/45 bg-[#F0E8DE]/75 p-1">
                {(['Semua', ...KATEGORI_MATERI_OPTIONS] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKategoriFilter(k)}
                    className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      kategoriFilter === k
                        ? 'bg-[#2E201D] text-[#F7F2E9]'
                        : 'text-[#6E4D41]'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#C3B3A6]/30">
              {visibleMateri.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6E4D41]">
                  Belum ada materi pada kategori ini.
                </p>
              ) : (
                visibleMateri.map((m) => (
                  <div
                    key={m.materi_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs tabular-nums text-[#987B6D]">
                          #{m.urutan}
                        </span>
                        <span
                          className={`text-sm font-semibold ${
                            m.aktif ? 'text-[#2E201D]' : 'text-[#987B6D] line-through'
                          }`}
                        >
                          {m.judul}
                        </span>
                      </div>
                      <div className="text-xs text-[#6E4D41]">
                        {m.kategori} · Target Klaster: {m.target_klaster}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleMateriAktif(m.materi_id, !m.aktif)}
                      className={`min-h-[34px] rounded-lg border px-3 text-xs font-semibold ${
                        m.aktif
                          ? 'border-[#3E6B48]/35 bg-[#3E6B48]/10 text-[#2D5035]'
                          : 'border-[#C3B3A6]/55 bg-[#F0E8DE] text-[#6E4D41]'
                      }`}
                    >
                      {m.aktif ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          <form
            onSubmit={handleMateriSubmit}
            className="glass-panel h-fit rounded-2xl p-5 lg:col-span-5"
          >
            <h3 className="font-serif text-lg font-bold text-[#2E201D]">
              Tambah Materi Baru
            </h3>
            {materiError && (
              <p className="mt-2 rounded-lg bg-[#D49B35]/15 p-2.5 text-xs text-[#6E4D41]">
                {materiError}
              </p>
            )}
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                    Kategori
                  </label>
                  <select
                    value={katMateri}
                    onChange={(e) => setKatMateri(e.target.value as KategoriMateri)}
                    className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3 text-sm text-[#2E201D]"
                  >
                    {KATEGORI_MATERI_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                    Urutan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={urutanMateri}
                    onChange={(e) => setUrutanMateri(Number(e.target.value))}
                    className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3 font-mono text-sm tabular-nums text-[#2E201D]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Judul Materi
                </label>
                <input
                  type="text"
                  required
                  value={judulMateri}
                  onChange={(e) => setJudulMateri(e.target.value)}
                  placeholder="cth. Doa Masuk Kamar Mandi"
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Target Klaster
                </label>
                <select
                  value={targetKlaster}
                  onChange={(e) =>
                    setTargetKlaster(e.target.value as KlasterJilid | 'Semua')
                  }
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D]"
                >
                  <option value="Semua">Semua Klaster</option>
                  <option value="Dasar">Dasar (Jilid 1–2)</option>
                  <option value="Menengah">Menengah (Jilid 3–4)</option>
                  <option value="Lanjut">Lanjut (Jilid 5–6)</option>
                </select>
              </div>
              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E201D] px-4 py-2 text-sm font-semibold text-[#F7F2E9] hover:bg-[#3E6B48]"
              >
                <Plus className="h-4 w-4" />
                Simpan Materi
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'pengaturan' && (
        <section className="glass-panel max-w-2xl rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-lg font-bold text-[#2E201D]">
            Identitas Kop PDF A4 &amp; Preset Catatan Ustadz
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
              Nama Lembaga
            </label>
            <input
              type="text"
              value={settings.nama_lembaga}
              onChange={(e) =>
                onUpdateSettings({ ...settings, nama_lembaga: e.target.value })
              }
              className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
              Alamat Masjid
            </label>
            <input
              type="text"
              value={settings.alamat_masjid}
              onChange={(e) =>
                onUpdateSettings({ ...settings, alamat_masjid: e.target.value })
              }
              className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
              Subjudul Kop Laporan
            </label>
            <input
              type="text"
              value={settings.kop_subjudul}
              onChange={(e) =>
                onUpdateSettings({ ...settings, kop_subjudul: e.target.value })
              }
              className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
              Nama Kepala TPQ (Tanda Tangan PDF)
            </label>
            <input
              type="text"
              value={settings.nama_kepala_tpq}
              onChange={(e) =>
                onUpdateSettings({ ...settings, nama_kepala_tpq: e.target.value })
              }
              className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D]"
            />
          </div>

          <div className="border-t border-[#C3B3A6]/35 pt-4">
            <label className="mb-2 block text-xs font-semibold text-[#6E4D41]">
              Frasa Cepat Catatan Ustadz ({settings.preset_catatan.length}/12)
            </label>
            <div className="flex flex-wrap gap-2">
              {settings.preset_catatan.map((preset) => (
                <div
                  key={preset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C3B3A6]/50 bg-white/80 px-2.5 py-1.5 text-xs text-[#2E201D]"
                >
                  <span>{preset}</span>
                  <button
                    type="button"
                    aria-label={`Hapus preset ${preset}`}
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        preset_catatan: settings.preset_catatan.filter(
                          (p) => p !== preset
                        ),
                      })
                    }
                    className="text-[#987B6D] hover:text-[#2E201D]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newPreset}
                onChange={(e) => setNewPreset(e.target.value)}
                placeholder="Tambah frasa catatan cepat..."
                className="min-h-[40px] flex-1 rounded-xl border border-[#C3B3A6]/60 bg-white px-3 text-xs text-[#2E201D]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newPreset.trim() || settings.preset_catatan.length >= 12) return;
                  onUpdateSettings({
                    ...settings,
                    preset_catatan: [...settings.preset_catatan, newPreset.trim()],
                  });
                  setNewPreset('');
                }}
                className="min-h-[40px] rounded-xl bg-[#2E201D] px-4 text-xs font-semibold text-[#F7F2E9]"
              >
                Tambah
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
