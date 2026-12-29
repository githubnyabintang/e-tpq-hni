import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowUpDown,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { KlasterJilid, Majelis, Santri } from '../types/tpq';
import {
  buildWhatsAppLink,
  getKlasterJilid,
  getKlasterStyle,
  getStatusNonPunitifStyle,
  validateSantriInput,
} from '../utils/tpqLogic';

interface Props {
  majelis: Majelis;
  santriList: Santri[];
  onSaveSantri: (
    data: Omit<Santri, 'santri_id' | 'status_terakhir' | 'total_bintang_bulan'> & {
      santri_id?: string;
    }
  ) => void;
  onToggleArchive: (santriId: string, active: boolean) => void;
}

type SortKey = 'nama_lengkap' | 'jilid_aktif' | 'total_bintang_bulan';

export const SantriManagerView: React.FC<Props> = ({
  majelis,
  santriList,
  onSaveSantri,
  onToggleArchive,
}) => {
  const [query, setQuery] = useState('');
  const [klasterFilter, setKlasterFilter] = useState<KlasterJilid | 'Semua'>(
    'Semua'
  );
  const [showArchived, setShowArchived] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('nama_lengkap');
  const [sortAsc, setSortAsc] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Santri | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [namaLengkap, setNamaLengkap] = useState('');
  const [panggilanKios, setPanggilanKios] = useState('');
  const [namaWali, setNamaWali] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [jilidAktif, setJilidAktif] = useState(1);
  const [halAktif, setHalAktif] = useState(1);
  const [barisAktif, setBarisAktif] = useState(1);
  const [targetHarian, setTargetHarian] = useState('');

  const openAdd = () => {
    setEditing(null);
    setNamaLengkap('');
    setPanggilanKios('');
    setNamaWali('');
    setNoWaWali('');
    setJilidAktif(1);
    setHalAktif(1);
    setBarisAktif(1);
    setTargetHarian('Hal 1 · Baris 1–3');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (s: Santri) => {
    setEditing(s);
    setNamaLengkap(s.nama_lengkap);
    setPanggilanKios(s.panggilan_kios);
    setNamaWali(s.nama_wali);
    setNoWaWali(s.no_wa_wali);
    setJilidAktif(s.jilid_aktif);
    setHalAktif(s.hal_aktif);
    setBarisAktif(s.baris_aktif);
    setTargetHarian(s.target_harian);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(key === 'nama_lengkap');
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return santriList
      .filter((s) => s.majelis_id === majelis.majelis_id)
      .filter((s) => (showArchived ? !s.status_aktif : s.status_aktif))
      .filter((s) =>
        klasterFilter === 'Semua'
          ? true
          : getKlasterJilid(s.jilid_aktif) === klasterFilter
      )
      .filter((s) =>
        q
          ? s.nama_lengkap.toLowerCase().includes(q) ||
            s.panggilan_kios.toLowerCase().includes(q) ||
            s.nama_wali.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        if (sortKey === 'nama_lengkap') {
          return a.nama_lengkap.localeCompare(b.nama_lengkap) * dir;
        }
        return (a[sortKey] - b[sortKey]) * dir;
      });
  }, [santriList, majelis.majelis_id, showArchived, klasterFilter, query, sortKey, sortAsc]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateSantriInput({
      nama_lengkap: namaLengkap,
      panggilan_kios: panggilanKios,
      jilid_aktif: jilidAktif,
      hal_aktif: halAktif,
      baris_aktif: barisAktif,
    });
    if (err) {
      setFormError(err);
      return;
    }

    onSaveSantri({
      santri_id: editing?.santri_id,
      majelis_id: majelis.majelis_id,
      wali_uid: editing?.wali_uid || `wali-${panggilanKios.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'baru'}`,
      nama_lengkap: namaLengkap.trim(),
      panggilan_kios: panggilanKios.trim(),
      nama_wali: namaWali.trim() || 'Wali Santri',
      no_wa_wali: noWaWali.trim(),
      jilid_aktif: jilidAktif,
      hal_aktif: halAktif,
      baris_aktif: barisAktif,
      target_harian: targetHarian.trim() || `Hal ${halAktif} · Baris ${barisAktif}–${Math.min(15, barisAktif + 2)}`,
      status_aktif: editing ? editing.status_aktif : true,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#2E201D]">
            Data Santri &amp; Tautan Wali
          </h1>
          <p className="mt-1 text-sm text-[#6E4D41]">
            {majelis.nama_majelis} · Kelola jilid awal, nama panggilan Mode Kios, dan
            pengarsipan aman tanpa menghapus riwayat setoran.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2E201D] px-4 py-2.5 text-sm font-semibold text-[#F7F2E9] transition hover:bg-[#6E4D41] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Tambah Santri
        </button>
      </div>

      {/* Filters toolbar */}
      <section className="glass-panel flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#987B6D]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama santri, panggilan, atau wali..."
            className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/55 bg-white/80 pl-9 pr-3 text-sm text-[#2E201D] placeholder:text-[#987B6D] focus:border-[#C99A52] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-[#C3B3A6]/45 bg-[#F0E8DE]/75 p-1">
            {(['Semua', 'Dasar', 'Menengah', 'Lanjut'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKlasterFilter(k)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap ${
                  klasterFilter === k
                    ? 'bg-[#2E201D] text-[#F7F2E9]'
                    : 'text-[#6E4D41] hover:text-[#2E201D]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap ${
              showArchived
                ? 'border-[#6E4D41] bg-[#6E4D41] text-[#F7F2E9]'
                : 'border-[#C3B3A6]/55 bg-white/75 text-[#6E4D41] hover:bg-white'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            {showArchived ? 'Tampilkan Aktif' : 'Lihat Arsip'}
          </button>
        </div>
      </section>

      {/* Sortable Desktop Table / Responsive Scroll */}
      <section className="glass-panel overflow-hidden rounded-2xl">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6E4D41]">
            Tidak ada santri yang sesuai dengan pencarian atau filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#2E201D] text-xs font-semibold text-[#F7F2E9]">
                <tr>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort('nama_lengkap')}
                      className="inline-flex items-center gap-1.5 hover:text-[#C99A52]"
                    >
                      Nama Lengkap &amp; Kios
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">Wali Santri</th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort('jilid_aktif')}
                      className="inline-flex items-center gap-1.5 hover:text-[#C99A52]"
                    >
                      Klaster &amp; Iqra
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">Evaluasi</th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('total_bintang_bulan')}
                      className="inline-flex items-center gap-1.5 hover:text-[#C99A52]"
                    >
                      Bintang
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C3B3A6]/25">
                {filtered.map((s, idx) => {
                  const klaster = getKlasterStyle(getKlasterJilid(s.jilid_aktif));
                  const evalSt = getStatusNonPunitifStyle(s.status_terakhir);
                  return (
                    <tr
                      key={s.santri_id}
                      className={idx % 2 === 1 ? 'bg-[#F0E8DE]/35' : 'bg-white/40'}
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#2E201D]">
                          {s.nama_lengkap}
                        </div>
                        <div className="text-xs text-[#987B6D]">
                          Kios: {s.panggilan_kios}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-medium text-[#2E201D]">
                          {s.nama_wali}
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-[#6E4D41]">
                          {s.no_wa_wali || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className={`text-xs font-semibold ${klaster.textClass}`}>
                          {klaster.label}
                        </div>
                        <div className="font-mono text-xs tabular-nums text-[#6E4D41]">
                          Hal {s.hal_aktif} · Brs {s.baris_aktif}
                        </div>
                      </td>
                      <td className={`px-4 py-3 text-xs font-semibold ${evalSt.textClass}`}>
                        {s.status_terakhir}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#8A611C]">
                        {s.total_bintang_bulan} ★
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {s.no_wa_wali && (
                            <a
                              href={buildWhatsAppLink(s.no_wa_wali, s)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Kirim WA wali ${s.nama_lengkap}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3E6B48]/30 bg-[#3E6B48]/10 text-[#2D5035] hover:bg-[#3E6B48] hover:text-[#F7F2E9]"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            aria-label={`Ubah data ${s.nama_lengkap}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C3B3A6]/55 bg-white/80 text-[#2E201D] hover:border-[#C99A52]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onToggleArchive(s.santri_id, !s.status_aktif)
                            }
                            aria-label={
                              s.status_aktif
                                ? `Arsipkan ${s.nama_lengkap}`
                                : `Aktifkan kembali ${s.nama_lengkap}`
                            }
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C3B3A6]/55 bg-[#F0E8DE] text-[#6E4D41] hover:bg-[#987B6D] hover:text-[#F7F2E9]"
                          >
                            {s.status_aktif ? (
                              <Archive className="h-4 w-4" />
                            ) : (
                              <RotateCcw className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E201D]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="santri-modal-title"
        >
          <form
            onSubmit={handleFormSubmit}
            className="glass-panel relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-[#F7F2E9]/95 p-6"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Tutup form santri"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-[#6E4D41] hover:bg-[#F0E8DE]"
            >
              <X className="h-5 w-5" />
            </button>

            <h2
              id="santri-modal-title"
              className="pr-10 font-serif text-xl font-bold text-[#2E201D]"
            >
              {editing ? 'Ubah Data Santri' : 'Registrasi Santri Baru'}
            </h2>

            {formError && (
              <div className="mt-3 rounded-xl border border-[#D49B35]/45 bg-[#D49B35]/15 p-3 text-xs font-medium text-[#6E4D41]">
                {formError}
              </div>
            )}

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Nama Lengkap Santri
                </label>
                <input
                  type="text"
                  required
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  placeholder="cth. Muhammad Fathan Al-Rasyid"
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                    Nama Panggilan (Mode Kios)
                  </label>
                  <input
                    type="text"
                    required
                    value={panggilanKios}
                    onChange={(e) => setPanggilanKios(e.target.value)}
                    placeholder="cth. Fathan"
                    className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                    Nama Wali
                  </label>
                  <input
                    type="text"
                    value={namaWali}
                    onChange={(e) => setNamaWali(e.target.value)}
                    placeholder="cth. Bunda Amina"
                    className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Nomor WhatsApp Wali
                </label>
                <input
                  type="tel"
                  value={noWaWali}
                  onChange={(e) => setNoWaWali(e.target.value)}
                  placeholder="cth. 081241008812"
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                    Jilid (1–6)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={jilidAktif}
                    onChange={(e) => setJilidAktif(Number(e.target.value))}
                    className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3 font-mono text-sm tabular-nums text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                    Halaman (1–32)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={32}
                    value={halAktif}
                    onChange={(e) => setHalAktif(Number(e.target.value))}
                    className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3 font-mono text-sm tabular-nums text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                    Baris (1–15)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={barisAktif}
                    onChange={(e) => setBarisAktif(Number(e.target.value))}
                    className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3 font-mono text-sm tabular-nums text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6E4D41]">
                  Target Harian
                </label>
                <input
                  type="text"
                  value={targetHarian}
                  onChange={(e) => setTargetHarian(e.target.value)}
                  placeholder="cth. Hal 1 · Baris 1–3"
                  className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] rounded-xl border border-[#C3B3A6]/60 bg-white/80 px-4 py-2 text-sm font-semibold text-[#6E4D41]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#2E201D] px-5 py-2 text-sm font-semibold text-[#F7F2E9] hover:bg-[#3E6B48]"
              >
                Simpan Santri
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
