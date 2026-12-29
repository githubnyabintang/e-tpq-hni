import React, { useMemo } from 'react';
import { Minimize2, Star } from 'lucide-react';
import type { JadwalSesi, Majelis, Santri } from '../types/tpq';
import { formatTanggalIndonesia } from '../utils/tpqLogic';

interface Props {
  majelis: Majelis;
  sesi: JadwalSesi;
  santriList: Santri[];
  tanggalWita: string;
  jamWita: string;
  onExit: () => void;
}

export const KioskView: React.FC<Props> = ({
  majelis,
  sesi,
  santriList,
  tanggalWita,
  jamWita,
  onExit,
}) => {
  const santriMap = useMemo(
    () => new Map(santriList.map((s) => [s.santri_id, s])),
    [santriList]
  );

  const totalBintangKelas = useMemo(
    () =>
      santriList
        .filter((s) => s.majelis_id === majelis.majelis_id && s.status_aktif)
        .reduce((acc, s) => acc + s.total_bintang_bulan, 0),
    [santriList, majelis.majelis_id]
  );

  const getNickname = (id: string) =>
    santriMap.get(id)?.panggilan_kios || 'Santri';

  return (
    <div className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col justify-between overflow-hidden bg-[#2E201D] p-4 text-[#F7F2E9] sm:p-7">
      {/* Subtle geometric background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 15%, rgba(201,154,82,0.35), transparent 42%), radial-gradient(circle at 82% 85%, rgba(62,107,72,0.4), transparent 46%)',
        }}
      />

      {/* Top Kiosk Header */}
      <header className="relative flex flex-wrap items-center justify-between gap-4 border-b border-[#C99A52]/30 pb-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#C99A52] sm:text-sm">
            TPQ Masjid Hidayatullah Nurul Ilahi · {majelis.nama_majelis}
          </p>
          <h1 className="kios-title font-serif font-bold text-[#F7F2E9]">
            Antrean Mengaji 3 Zona
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#C99A52] sm:text-2xl">
              {jamWita} WITA
            </div>
            <div className="text-xs text-[#F0E8DE]/75 sm:text-sm">
              {formatTanggalIndonesia(tanggalWita)} · Hari {sesi.siklus_hari}
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            aria-label="Keluar dari Mode Kios"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F0E8DE]/25 bg-white/10 text-[#F7F2E9] transition hover:bg-white/20"
          >
            <Minimize2 className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main 3-Zone Display Grid */}
      <main className="relative my-5 grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
        {/* 1. Zona Misi Sunyi */}
        <section className="flex min-h-0 flex-col rounded-3xl border border-[#987B6D]/45 bg-[#987B6D]/22 p-5 sm:p-6">
          <div className="border-b border-[#F0E8DE]/20 pb-3">
            <h2 className="font-serif text-lg font-bold text-[#F0E8DE] sm:text-2xl">
              1. Misi Sunyi
            </h2>
            <p className="mt-0.5 text-xs text-[#F0E8DE]/75 sm:text-sm">
              Latihan mandiri dengan tenang
            </p>
          </div>
          <div className="mt-4 grid flex-1 content-start grid-cols-2 gap-3 overflow-y-auto">
            {sesi.zona_misi.length === 0 ? (
              <p className="col-span-2 text-sm text-[#F0E8DE]/65">
                Semua santri sudah bersiap.
              </p>
            ) : (
              sesi.zona_misi.map((id) => (
                <div
                  key={id}
                  className="rounded-2xl border border-[#F0E8DE]/20 bg-[#F7F2E9]/10 px-4 py-3 text-center font-serif font-bold text-[#F7F2E9]"
                >
                  <span className="kios-name-sm block truncate">
                    {getNickname(id)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 2. Zona Siap */}
        <section className="flex min-h-0 flex-col rounded-3xl border border-[#D49B35]/60 bg-[#D49B35]/20 p-5 sm:p-6">
          <div className="border-b border-[#F7F2E9]/20 pb-3">
            <h2 className="font-serif text-lg font-bold text-[#F7F2E9] sm:text-2xl">
              2. Zona Siap
            </h2>
            <p className="mt-0.5 text-xs text-[#F0E8DE]/85 sm:text-sm">
              Bersiap mendekat &amp; murojaah
            </p>
          </div>
          <div className="mt-4 flex flex-1 flex-col justify-center gap-4 overflow-y-auto">
            {sesi.zona_siap.length === 0 ? (
              <p className="text-center text-sm text-[#F0E8DE]/70">
                Menunggu panggilan berikutnya.
              </p>
            ) : (
              sesi.zona_siap.map((id) => (
                <div
                  key={id}
                  className="rounded-2xl border border-[#C99A52]/65 bg-[#F7F2E9] px-5 py-6 text-center shadow-md"
                >
                  <span className="kios-name-md block truncate font-serif font-bold text-[#2E201D]">
                    {getNickname(id)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 3. Zona Setor */}
        <section className="flex min-h-0 flex-col rounded-3xl border border-[#3E6B48] bg-[#3E6B48]/42 p-5 sm:p-6">
          <div className="border-b border-[#F7F2E9]/25 pb-3">
            <h2 className="font-serif text-lg font-bold text-[#F7F2E9] sm:text-2xl">
              3. Zona Setor
            </h2>
            <p className="mt-0.5 text-xs text-[#F0E8DE]/90 sm:text-sm">
              Giliran menyimak bersama Ustadz
            </p>
          </div>
          <div className="mt-4 flex flex-1 flex-col justify-center gap-4">
            {sesi.zona_setor.length === 0 ? (
              <p className="text-center text-base text-[#F0E8DE]/80">
                Silakan panggil santri dari Zona Siap.
              </p>
            ) : (
              sesi.zona_setor.map((id) => (
                <div
                  key={id}
                  className="rounded-3xl border-2 border-[#C99A52] bg-[#F7F2E9] px-6 py-10 text-center shadow-xl"
                >
                  <span className="kios-name-lg block truncate font-serif font-bold text-[#2E201D]">
                    {getNickname(id)}
                  </span>
                  <span className="mt-2 block text-xs font-semibold tracking-wide text-[#3E6B48] sm:text-sm">
                    Selamat menyimak, tetap tenang &amp; percaya diri
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Bottom Collective Star Appreciation (no ranking!) */}
      <footer className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C99A52]/35 bg-white/8 px-5 py-3">
        <div className="flex items-center gap-3">
          <Star className="h-6 w-6 text-[#C99A52]" fill="#C99A52" />
          <div>
            <div className="text-xs text-[#F0E8DE]/80 sm:text-sm">
              Apresiasi Bintang Adab Bersama ({majelis.nama_majelis})
            </div>
            <div className="font-mono text-lg font-semibold tabular-nums text-[#C99A52] sm:text-xl">
              {totalBintangKelas} Bintang Bulan Ini
            </div>
          </div>
        </div>
        <div className="text-xs text-[#F0E8DE]/70">
          Tampilan ramah anak · Nama panggilan saja · Tanpa perbandingan peringkat
        </div>
      </footer>
    </div>
  );
};
