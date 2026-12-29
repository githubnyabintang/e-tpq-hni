import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Minus,
  Monitor,
  Plus,
  Star,
} from 'lucide-react';
import {
  PRESENSI_OPTIONS,
  STATUS_NON_PUNITIF_OPTIONS,
  type JadwalSesi,
  type KatalogMateri,
  type PresensiStatus,
  type ProgresMateri,
  type Santri,
  type SetoranIqra,
  type StatusNonPunitif,
  type ZonaKey,
} from '../types/tpq';
import {
  buildWhatsAppLink,
  clampNumber,
  getKlasterJilid,
  getKlasterStyle,
  getPresensiStyle,
  getStatusNonPunitifStyle,
} from '../utils/tpqLogic';

interface Props {
  santriList: Santri[];
  sesi: JadwalSesi;
  katalogMateri: KatalogMateri[];
  progresMateri: ProgresMateri[];
  presetCatatan: string[];
  tanggalWita: string;
  onMoveZone: (santriId: string, target: ZonaKey, toTop?: boolean) => void;
  onSaveSetoran: (payload: {
    santri_id: string;
    presensi_5: PresensiStatus;
    jilid: number;
    halaman: number;
    baris: number;
    status_non_punitif: StatusNonPunitif;
    bintang_adab: number;
    catatan: string;
    advanceQueue: boolean;
  }) => Promise<SetoranIqra | null>;
  onSaveMateriProgres: (payload: {
    santri_id: string;
    materi_id: string;
    status_non_punitif: StatusNonPunitif;
  }) => void;
  onOpenKios: () => void;
}

const ZONE_META: Record<
  ZonaKey,
  {
    title: string;
    subtitle: string;
    panelClass: string;
    headerText: string;
  }
> = {
  setor: {
    title: '3. Zona Setor',
    subtitle: 'Menyimak langsung bersama Ustadz',
    panelClass: 'border-[#3E6B48]/40 bg-[#3E6B48]/8',
    headerText: 'text-[#2B4E33]',
  },
  siap: {
    title: '2. Zona Siap',
    subtitle: 'Murojaah tenang sebelum maju',
    panelClass: 'border-[#D49B35]/45 bg-[#D49B35]/10',
    headerText: 'text-[#875D12]',
  },
  misi: {
    title: '1. Zona Misi Sunyi',
    subtitle: 'Latihan mandiri menunggu giliran',
    panelClass: 'border-[#987B6D]/35 bg-[#F0E8DE]/55',
    headerText: 'text-[#5E493F]',
  },
};

export const SessionQueueView: React.FC<Props> = ({
  santriList,
  sesi,
  katalogMateri,
  progresMateri,
  presetCatatan,
  tanggalWita,
  onMoveZone,
  onSaveSetoran,
  onSaveMateriProgres,
  onOpenKios,
}) => {
  const santriMap = useMemo(
    () => new Map(santriList.map((s) => [s.santri_id, s])),
    [santriList]
  );

  const defaultSelectedId =
    sesi.zona_setor[0] ||
    sesi.zona_siap[0] ||
    sesi.zona_misi[0] ||
    santriList.find((s) => s.majelis_id === sesi.majelis_id && s.status_aktif)
      ?.santri_id ||
    '';

  const [selectedId, setSelectedId] = useState<string>(defaultSelectedId);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverZone, setDragOverZone] = useState<ZonaKey | null>(null);

  // Rapid <=10s form state
  const [presensi, setPresensi] = useState<PresensiStatus>('Hadir');
  const [jilid, setJilid] = useState<number>(1);
  const [halaman, setHalaman] = useState<number>(1);
  const [baris, setBaris] = useState<number>(1);
  const [statusEval, setStatusEval] =
    useState<StatusNonPunitif>('Sedang Dimantapkan');
  const [bintang, setBintang] = useState<number>(3);
  const [catatan, setCatatan] = useState<string>('');
  const [showMateri, setShowMateri] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<{
    santri: Santri;
    log: SetoranIqra;
  } | null>(null);

  const selectedSantri = santriMap.get(selectedId) || null;

  useEffect(() => {
    if (!selectedSantri && defaultSelectedId) {
      setSelectedId(defaultSelectedId);
    }
  }, [defaultSelectedId, selectedSantri]);

  useEffect(() => {
    if (selectedSantri) {
      setJilid(selectedSantri.jilid_aktif);
      setHalaman(selectedSantri.hal_aktif);
      setBaris(selectedSantri.baris_aktif);
      setStatusEval(selectedSantri.status_terakhir);
      setPresensi('Hadir');
      setBintang(3);
      setCatatan('');
    }
  }, [selectedSantri?.santri_id]);

  const majelisMateri = useMemo(
    () =>
      katalogMateri
        .filter((m) => m.majelis_id === sesi.majelis_id && m.aktif)
        .sort((a, b) => a.urutan - b.urutan),
    [katalogMateri, sesi.majelis_id]
  );

  const getMateriStatus = (materiId: string): StatusNonPunitif => {
    const found = progresMateri.find(
      (p) => p.santri_id === selectedId && p.materi_id === materiId
    );
    return found?.status_non_punitif || 'Mulai Dikenalkan';
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedSantri || saving) return;
    setSaving(true);
    try {
      const savedLog = await onSaveSetoran({
        santri_id: selectedSantri.santri_id,
        presensi_5: presensi,
        jilid,
        halaman,
        baris,
        status_non_punitif: statusEval,
        bintang_adab: bintang,
        catatan: catatan.trim(),
        advanceQueue: true,
      });
      if (savedLog) {
        setSavedBanner({ santri: selectedSantri, log: savedLog });
        const nextCandidate = sesi.zona_siap[0] || sesi.zona_misi[0];
        if (nextCandidate && nextCandidate !== selectedSantri.santri_id) {
          setSelectedId(nextCandidate);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const renderZoneList = (zone: ZonaKey, ids: string[]) => {
    const meta = ZONE_META[zone];
    return (
      <div
        key={zone}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverZone(zone);
        }}
        onDragLeave={() => setDragOverZone(null)}
        onDrop={(e) => {
          e.preventDefault();
          const droppedId = e.dataTransfer.getData('text/plain') || draggingId;
          setDragOverZone(null);
          setDraggingId(null);
          if (droppedId) onMoveZone(droppedId, zone, zone === 'setor');
        }}
        className={`rounded-2xl border p-3.5 transition ${meta.panelClass} ${
          dragOverZone === zone ? 'ring-2 ring-[#C99A52]' : ''
        }`}
      >
        <div className="mb-2.5 flex items-baseline justify-between gap-2">
          <div>
            <h3 className={`font-serif text-sm font-bold ${meta.headerText}`}>
              {meta.title}
            </h3>
            <p className="text-[11px] text-[#6E4D41]">{meta.subtitle}</p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#2E201D]">
            {ids.length}
          </span>
        </div>

        {ids.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#C3B3A6]/60 py-4 text-center text-xs text-[#987B6D]">
            Tarik atau pindahkan santri ke sini
          </div>
        ) : (
          <div className="space-y-2">
            {ids.map((id) => {
              const s = santriMap.get(id);
              if (!s) return null;
              const isSelected = s.santri_id === selectedId;
              const klaster = getKlasterStyle(getKlasterJilid(s.jilid_aktif));
              return (
                <div
                  key={s.santri_id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(s.santri_id);
                    e.dataTransfer.setData('text/plain', s.santri_id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverZone(null);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                    isSelected
                      ? 'border-[#C99A52] bg-white/95 shadow-sm'
                      : 'border-white/80 bg-white/70 hover:bg-white/90'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(s.santri_id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-sm font-semibold text-[#2E201D]">
                      {s.nama_lengkap}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#6E4D41]">
                      <span className={`font-semibold ${klaster.textClass}`}>
                        Jld {s.jilid_aktif}
                      </span>
                      <span className="mx-1.5 text-[#C3B3A6]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        Hal {s.hal_aktif} / Brs {s.baris_aktif}
                      </span>
                    </div>
                  </button>

                  {/* Quick move buttons (accessible on mobile & desktop) */}
                  <div className="flex items-center gap-1 shrink-0">
                    {zone !== 'setor' && (
                      <button
                        type="button"
                        onClick={() =>
                          onMoveZone(
                            s.santri_id,
                            zone === 'misi' ? 'siap' : 'setor',
                            zone === 'siap'
                          )
                        }
                        title={
                          zone === 'misi'
                            ? `Naikkan ${s.panggilan_kios} ke Zona Siap`
                            : `Majukan ${s.panggilan_kios} ke Zona Setor`
                        }
                        aria-label={
                          zone === 'misi'
                            ? `Naikkan ${s.panggilan_kios} ke Zona Siap`
                            : `Majukan ${s.panggilan_kios} ke Zona Setor`
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3E6B48]/30 bg-[#3E6B48]/10 text-[#2D5035] transition hover:bg-[#3E6B48] hover:text-[#F7F2E9]"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                    )}
                    {zone !== 'misi' && (
                      <button
                        type="button"
                        onClick={() =>
                          onMoveZone(
                            s.santri_id,
                            zone === 'setor' ? 'siap' : 'misi'
                          )
                        }
                        title={
                          zone === 'setor'
                            ? `Pindahkan ${s.panggilan_kios} ke Zona Siap`
                            : `Kembalikan ${s.panggilan_kios} ke Zona Misi Sunyi`
                        }
                        aria-label={
                          zone === 'setor'
                            ? `Pindahkan ${s.panggilan_kios} ke Zona Siap`
                            : `Kembalikan ${s.panggilan_kios} ke Zona Misi Sunyi`
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C3B3A6]/50 bg-[#F0E8DE]/80 text-[#6E4D41] transition hover:bg-[#987B6D] hover:text-[#F7F2E9]"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const activeKlaster = getKlasterStyle(getKlasterJilid(jilid));

  return (
    <div className="space-y-5 pb-8">
      {/* Header strip */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#2E201D]">
            Antrean 3 Zona &amp; Setoran Cepat
          </h1>
          <p className="mt-1 text-sm text-[#6E4D41]">
            <span className="font-mono tabular-nums">{tanggalWita}</span>
            <span className="mx-2 text-[#C3B3A6]" aria-hidden="true">
              ·
            </span>
            <span>
              Siklus Hari {sesi.siklus_hari} (
              {sesi.siklus_hari === 1 ? 'Pengenalan Materi' : 'Setoran Terukur'})
            </span>
            <span className="mx-2 text-[#C3B3A6]" aria-hidden="true">
              ·
            </span>
            <span>Tarik kartu atau gunakan tombol panah</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenKios}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C99A52]/55 bg-white/80 px-4 py-2 text-sm font-semibold text-[#2E201D] transition hover:bg-white whitespace-nowrap"
        >
          <Monitor className="h-4 w-4 text-[#C99A52]" />
          Mode Kios Layar Penuh
        </button>
      </div>

      {/* Confirmation Banner with 1-click WA */}
      {savedBanner && (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[#3E6B48]/40 bg-[#3E6B48]/12 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-[#2B4E33]">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#3E6B48]" />
            <span>
              Setoran <span className="font-semibold">{savedBanner.santri.nama_lengkap}</span>{' '}
              (Jld {savedBanner.log.jilid}, Hal {savedBanner.log.halaman}, Brs{' '}
              {savedBanner.log.baris}) tersimpan &amp; antrean diperbarui.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={buildWhatsAppLink(
                savedBanner.santri.no_wa_wali,
                savedBanner.santri,
                savedBanner.log
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#3E6B48] px-3.5 py-1.5 text-xs font-semibold text-[#F7F2E9] transition hover:bg-[#2D5035] whitespace-nowrap"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Kirim WA Wali
            </a>
            <button
              type="button"
              onClick={() => setSavedBanner(null)}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#2B4E33] hover:bg-[#3E6B48]/10"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Responsive Split-View Master-Detail (2 cols on tablet/desktop, stacked on mobile) */}
      <div className="grid items-start gap-6 md:grid-cols-12">
        {/* Left Master: 3-Zone Queue */}
        <section className="space-y-3.5 md:col-span-5 lg:col-span-5">
          {renderZoneList('setor', sesi.zona_setor)}
          {renderZoneList('siap', sesi.zona_siap)}
          {renderZoneList('misi', sesi.zona_misi)}
        </section>

        {/* Right Detail: Rapid Setoran Form (<=10 seconds) */}
        <section className="glass-panel rounded-3xl p-4 sm:p-5 md:col-span-7 lg:col-span-7 md:sticky md:top-20">
          {!selectedSantri ? (
            <div className="py-12 text-center text-sm text-[#6E4D41]">
              Pilih seorang santri dari Antrean 3 Zona untuk mulai mencatat setoran.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Selected Santri Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#C3B3A6]/35 pb-3">
                <div>
                  <p className={`text-xs font-semibold ${activeKlaster.textClass}`}>
                    {activeKlaster.label}
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl font-bold text-[#2E201D]">
                    {selectedSantri.nama_lengkap}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6E4D41]">
                    Panggilan Kios: <span className="font-semibold text-[#2E201D]">{selectedSantri.panggilan_kios}</span>
                    <span className="mx-2 text-[#C3B3A6]" aria-hidden="true">
                      ·
                    </span>
                    <span>Wali: {selectedSantri.nama_wali}</span>
                  </p>
                </div>
                <a
                  href={buildWhatsAppLink(selectedSantri.no_wa_wali, selectedSantri)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#3E6B48]/35 bg-[#3E6B48]/10 px-3 py-1.5 text-xs font-semibold text-[#2D5035] transition hover:bg-[#3E6B48] hover:text-[#F7F2E9] whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>

              {/* 1. Presensi 5 Status */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6E4D41]">
                  1. Presensi Sesi (Satu Ketukan)
                </label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {PRESENSI_OPTIONS.map((opt) => {
                    const active = presensi === opt;
                    const st = getPresensiStyle(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPresensi(opt)}
                        className={`min-h-[42px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition ${
                          active
                            ? `${st.activeBg} shadow-sm`
                            : 'border-[#C3B3A6]/50 bg-white/70 text-[#2E201D] hover:bg-white'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Iqra Per Baris Tactile Steppers */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6E4D41]">
                  2. Posisi Iqra per Baris (Steppers / Ketik Langsung)
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[
                    {
                      label: 'Jilid (1–6)',
                      value: jilid,
                      min: 1,
                      max: 6,
                      set: setJilid,
                    },
                    {
                      label: 'Halaman (1–32)',
                      value: halaman,
                      min: 1,
                      max: 32,
                      set: setHalaman,
                    },
                    {
                      label: 'Baris (1–15)',
                      value: baris,
                      min: 1,
                      max: 15,
                      set: setBaris,
                    },
                  ].map((field) => (
                    <div
                      key={field.label}
                      className="rounded-xl border border-[#C3B3A6]/45 bg-white/70 p-2"
                    >
                      <div className="mb-1 text-center text-[11px] font-medium text-[#6E4D41]">
                        {field.label}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          aria-label={`Kurangi ${field.label}`}
                          onClick={() =>
                            field.set((v) => clampNumber(v - 1, field.min, field.max))
                          }
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C3B3A6]/50 bg-[#F0E8DE] text-[#2E201D] transition hover:bg-[#C3B3A6]/40 active:scale-95"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <input
                          type="number"
                          aria-label={field.label}
                          min={field.min}
                          max={field.max}
                          value={field.value}
                          onChange={(e) =>
                            field.set(
                              clampNumber(Number(e.target.value), field.min, field.max)
                            )
                          }
                          className="w-12 flex-1 bg-transparent p-0 text-center font-mono text-xl font-semibold tabular-nums text-[#2E201D] focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={`Tambah ${field.label}`}
                          onClick={() =>
                            field.set((v) => clampNumber(v + 1, field.min, field.max))
                          }
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C3B3A6]/50 bg-[#F0E8DE] text-[#2E201D] transition hover:bg-[#C3B3A6]/40 active:scale-95"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Evaluasi Non-Punitif */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6E4D41]">
                  3. Status Perkembangan (Bahasa Non-Punitif)
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {STATUS_NON_PUNITIF_OPTIONS.map((opt) => {
                    const active = statusEval === opt;
                    const st = getStatusNonPunitifStyle(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setStatusEval(opt)}
                        className={`min-h-[42px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? `${st.bgClass} ${st.textClass} border-current shadow-sm`
                            : 'border-[#C3B3A6]/50 bg-white/65 text-[#6E4D41] hover:bg-white'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Bintang Adab (1-3) */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C99A52]/35 bg-[#C99A52]/10 px-4 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-[#2E201D]">
                    4. Apresiasi Bintang Adab
                  </div>
                  <div className="text-[11px] text-[#6E4D41]">
                    Ketenangan, disiplin, dan sopan santun selama sesi.
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((starVal) => {
                    const lit = starVal <= bintang;
                    return (
                      <button
                        key={starVal}
                        type="button"
                        aria-label={`Beri ${starVal} Bintang Adab`}
                        onClick={() => setBintang(starVal)}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95 ${
                          lit
                            ? 'border-[#C99A52] bg-[#C99A52]/20 text-[#C99A52]'
                            : 'border-[#C3B3A6]/45 bg-white/70 text-[#C3B3A6]'
                        }`}
                      >
                        <Star
                          className="h-5 w-5"
                          fill={lit ? '#C99A52' : 'none'}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Catatan & Preset Cepat */}
              <div>
                <label
                  htmlFor="setoran-catatan"
                  className="mb-1.5 block text-xs font-semibold text-[#6E4D41]"
                >
                  5. Catatan Ustadz (Opsional)
                </label>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  {presetCatatan.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setCatatan((prev) =>
                          prev.includes(preset)
                            ? prev
                            : prev
                              ? `${prev}; ${preset}`
                              : preset
                        )
                      }
                      className="rounded-lg border border-[#C3B3A6]/50 bg-[#F0E8DE]/80 px-2 py-1 text-[11px] font-medium text-[#2E201D] transition hover:border-[#C99A52] hover:bg-white"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  id="setoran-catatan"
                  rows={2}
                  maxLength={400}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Tulis catatan lembut untuk orang tua..."
                  className="w-full rounded-xl border border-[#C3B3A6]/55 bg-white/80 px-3 py-2 text-sm text-[#2E201D] placeholder:text-[#987B6D] focus:border-[#C99A52] focus:outline-none focus:ring-2 focus:ring-[#C99A52]/25"
                />
              </div>

              {/* Optional Collapsible: Progres Materi Tambahan */}
              <div className="rounded-2xl border border-[#C3B3A6]/45 bg-white/50">
                <button
                  type="button"
                  onClick={() => setShowMateri((v) => !v)}
                  className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[#2E201D]"
                >
                  <span>Progres Materi Tambahan (Doa, Surah, Shalat, Adab)</span>
                  {showMateri ? (
                    <ChevronUp className="h-4 w-4 text-[#6E4D41]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#6E4D41]" />
                  )}
                </button>
                {showMateri && (
                  <div className="divide-y divide-[#C3B3A6]/30 border-t border-[#C3B3A6]/35 px-4 pb-2">
                    {majelisMateri.map((m) => {
                      const current = getMateriStatus(m.materi_id);
                      return (
                        <div
                          key={m.materi_id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-[#2E201D]">
                              {m.judul}
                            </div>
                            <div className="text-[11px] text-[#987B6D]">
                              {m.kategori} · {m.target_klaster}
                            </div>
                          </div>
                          <select
                            aria-label={`Status materi ${m.judul}`}
                            value={current}
                            onChange={(e) =>
                              onSaveMateriProgres({
                                santri_id: selectedSantri.santri_id,
                                materi_id: m.materi_id,
                                status_non_punitif: e.target.value as StatusNonPunitif,
                              })
                            }
                            className="min-h-[36px] rounded-lg border border-[#C3B3A6]/55 bg-white px-2.5 text-xs font-medium text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                          >
                            {STATUS_NON_PUNITIF_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={saving}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E201D] px-6 py-3 text-sm font-semibold text-[#F7F2E9] shadow-sm transition hover:bg-[#3E6B48] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving
                  ? 'Menyimpan...'
                  : 'Simpan Setoran & Lanjut Antrean'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
