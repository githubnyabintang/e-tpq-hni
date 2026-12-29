import React, { useMemo, useState } from 'react';
import { MessageCircle, Printer } from 'lucide-react';
import type {
  KatalogMateri,
  Majelis,
  ProgresMateri,
  Santri,
  SetoranIqra,
  TpqSettings,
} from '../types/tpq';
import {
  buildWhatsAppLink,
  computeRekapBulanan,
  formatPeriodeIndonesia,
  formatTanggalIndonesia,
} from '../utils/tpqLogic';

interface Props {
  settings: TpqSettings;
  majelis: Majelis;
  santriList: Santri[];
  setoranList: SetoranIqra[];
  katalogMateri: KatalogMateri[];
  progresMateri: ProgresMateri[];
  defaultPeriode: string;
  initialSantriId?: string | null;
}

export const ReportPDFView: React.FC<Props> = ({
  settings,
  majelis,
  santriList,
  setoranList,
  katalogMateri,
  progresMateri,
  defaultPeriode,
  initialSantriId,
}) => {
  const majelisSantri = useMemo(
    () => santriList.filter((s) => s.majelis_id === majelis.majelis_id && s.status_aktif),
    [santriList, majelis.majelis_id]
  );

  const [periode, setPeriode] = useState(defaultPeriode);
  const [selectedId, setSelectedId] = useState<string>(
    initialSantriId || majelisSantri[0]?.santri_id || ''
  );

  const santri =
    majelisSantri.find((s) => s.santri_id === selectedId) ||
    majelisSantri[0] ||
    null;

  const rekap = useMemo(() => {
    if (!santri) return null;
    return computeRekapBulanan(
      santri,
      setoranList,
      progresMateri,
      katalogMateri,
      periode
    );
  }, [santri, setoranList, progresMateri, katalogMateri, periode]);

  const monthLogs = useMemo(() => {
    if (!santri) return [];
    return setoranList
      .filter(
        (l) => l.santri_id === santri.santri_id && l.tanggal_wita.startsWith(periode)
      )
      .sort((a, b) => a.tanggal_wita.localeCompare(b.tanggal_wita));
  }, [setoranList, santri, periode]);

  return (
    <div className="space-y-5 pb-8">
      {/* Control bar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#2E201D]">
            Rekap Bulanan PDF A4
          </h1>
          <p className="mt-1 text-sm text-[#6E4D41]">
            Pratinjau hemat tinta siap cetak dengan kop resmi {settings.nama_lembaga}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2E201D] px-5 py-2.5 text-sm font-semibold text-[#F7F2E9] shadow-sm transition hover:bg-[#3E6B48] whitespace-nowrap"
        >
          <Printer className="h-4 w-4" />
          Cetak / Simpan PDF A4
        </button>
      </div>

      {/* Side-by-side Controls + A4 Live Preview */}
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <aside className="no-print glass-panel space-y-4 rounded-2xl p-5 xl:col-span-4">
          <h2 className="font-serif text-base font-bold text-[#2E201D]">
            Filter Laporan
          </h2>
          <div>
            <label
              htmlFor="pdf-periode"
              className="mb-1 block text-xs font-semibold text-[#6E4D41]"
            >
              Periode Bulan
            </label>
            <input
              id="pdf-periode"
              type="month"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 font-mono text-sm text-[#2E201D]"
            />
          </div>
          <div>
            <label
              htmlFor="pdf-santri"
              className="mb-1 block text-xs font-semibold text-[#6E4D41]"
            >
              Pilih Santri ({majelis.nama_majelis})
            </label>
            <select
              id="pdf-santri"
              value={santri?.santri_id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-[#C3B3A6]/60 bg-white px-3.5 text-sm text-[#2E201D]"
            >
              {majelisSantri.map((s) => (
                <option key={s.santri_id} value={s.santri_id}>
                  {s.nama_lengkap} (Jilid {s.jilid_aktif})
                </option>
              ))}
            </select>
          </div>

          {santri && (
            <div className="border-t border-[#C3B3A6]/35 pt-4 space-y-2">
              <p className="text-xs leading-relaxed text-[#6E4D41]">
                Format dioptimalkan untuk kertas <span className="font-semibold text-[#2E201D]">A4 Portrait</span> hemat tinta dengan garis tipis taupe dan latar putih bersih.
              </p>
              <a
                href={buildWhatsAppLink(
                  santri.no_wa_wali,
                  santri,
                  monthLogs[monthLogs.length - 1]
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#3E6B48]/35 bg-[#3E6B48]/10 px-4 text-xs font-semibold text-[#2D5035] transition hover:bg-[#3E6B48] hover:text-[#F7F2E9]"
              >
                <MessageCircle className="h-4 w-4" />
                Kirim Ringkasan ke WA Wali
              </a>
            </div>
          )}
        </aside>

        {/* Live Ink-Saving A4 Sheet Preview */}
        <div className="print-only-full min-w-0 xl:col-span-8">
          {!santri || !rekap ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#6E4D41]">
              Pilih santri untuk melihat pratinjau laporan A4.
            </div>
          ) : (
            <article className="print-sheet mx-auto max-w-[794px] rounded-xl border border-[#C3B3A6]/65 bg-white p-6 text-[#2E201D] shadow-sm sm:p-10">
              {/* Official Letterhead (Kop TPQ) */}
              <header className="border-b-2 border-[#2E201D] pb-4 text-center">
                <p className="text-xs font-semibold tracking-wide text-[#6E4D41]">
                  Laporan Perkembangan Santri · {formatPeriodeIndonesia(periode)}
                </p>
                <h2 className="mt-1 font-serif text-xl font-bold text-[#2E201D] sm:text-2xl">
                  {settings.nama_lembaga}
                </h2>
                <p className="mt-1 text-xs text-[#6E4D41]">
                  {settings.kop_subjudul} · {settings.alamat_masjid}
                </p>
              </header>

              {/* Student metadata table */}
              <section className="mt-5 grid grid-cols-1 gap-2 border-b border-[#C3B3A6]/60 pb-4 text-xs sm:grid-cols-2">
                <div className="space-y-1">
                  <div>
                    <span className="inline-block w-28 text-[#6E4D41]">Nama Santri</span>
                    <span className="font-semibold">: {santri.nama_lengkap}</span>
                  </div>
                  <div>
                    <span className="inline-block w-28 text-[#6E4D41]">Nama Wali</span>
                    <span>: {santri.nama_wali}</span>
                  </div>
                  <div>
                    <span className="inline-block w-28 text-[#6E4D41]">Majelis</span>
                    <span>: {majelis.nama_majelis}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div>
                    <span className="inline-block w-28 text-[#6E4D41]">Ustadz Pembina</span>
                    <span>: {majelis.nama_ustadz}</span>
                  </div>
                  <div>
                    <span className="inline-block w-28 text-[#6E4D41]">Periode</span>
                    <span className="font-semibold">: {formatPeriodeIndonesia(periode)}</span>
                  </div>
                  <div>
                    <span className="inline-block w-28 text-[#6E4D41]">Zona Waktu</span>
                    <span className="font-mono">: WITA (UTC+8)</span>
                  </div>
                </div>
              </section>

              {/* Summary KPIs (Ink-saving hairline cells) */}
              <section className="mt-5">
                <h3 className="font-serif text-sm font-bold text-[#2E201D]">
                  A. Ringkasan Kehadiran &amp; Apresiasi Adab
                </h3>
                <div className="mt-2 grid grid-cols-3 border border-[#C3B3A6] text-center text-xs sm:grid-cols-6">
                  {[
                    ['Hadir', rekap.hadir],
                    ['Terlambat', rekap.terlambat],
                    ['Izin', rekap.izin],
                    ['Sakit', rekap.sakit],
                    ['Alpa', rekap.alpa],
                    ['Bintang Adab', rekap.total_bintang],
                  ].map(([label, val], idx) => (
                    <div
                      key={String(label)}
                      className={`p-2.5 ${idx > 0 ? 'sm:border-l border-[#C3B3A6]' : ''} border-t sm:border-t-0 border-[#C3B3A6]`}
                    >
                      <div className="text-[10px] font-semibold text-[#6E4D41]">
                        {label}
                      </div>
                      <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#2E201D]">
                        {val}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Iqra range & completed materi */}
              <section className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div className="border border-[#C3B3A6] p-3">
                  <h3 className="font-serif text-xs font-bold text-[#2E201D]">
                    B. Rentang Capaian Iqra Bulan Ini
                  </h3>
                  <div className="mt-2 space-y-1 text-[#2E201D]">
                    <div>
                      <span className="text-[#6E4D41]">Awal Bulan:</span>{' '}
                      <span className="font-mono font-semibold">{rekap.iqra_awal}</span>
                    </div>
                    <div>
                      <span className="text-[#6E4D41]">Akhir Bulan:</span>{' '}
                      <span className="font-mono font-semibold">{rekap.iqra_akhir}</span>
                    </div>
                  </div>
                </div>

                <div className="border border-[#C3B3A6] p-3">
                  <h3 className="font-serif text-xs font-bold text-[#2E201D]">
                    C. Materi Tambahan Tuntas (Lancar &amp; Lanjut)
                  </h3>
                  {rekap.materi_tuntas.length === 0 ? (
                    <p className="mt-2 text-[#6E4D41]">
                      Sedang dalam tahap pengenalan dan pemantapan bersama.
                    </p>
                  ) : (
                    <ul className="mt-2 list-inside list-disc space-y-0.5 text-[#2E201D]">
                      {rekap.materi_tuntas.map((title) => (
                        <li key={title}>{title}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              {/* Log Table */}
              <section className="mt-5">
                <h3 className="font-serif text-sm font-bold text-[#2E201D]">
                  D. Rincian Setoran Harian
                </h3>
                <div className="overflow-x-auto print:overflow-visible">
                <table className="mt-2 w-full min-w-[480px] border-collapse border border-[#C3B3A6] text-left text-[11px] sm:min-w-0">
                  <thead className="bg-[#F0E8DE] text-[#2E201D]">
                    <tr>
                      <th className="border border-[#C3B3A6] px-2 py-1.5">Tanggal</th>
                      <th className="border border-[#C3B3A6] px-2 py-1.5">Presensi</th>
                      <th className="border border-[#C3B3A6] px-2 py-1.5">Posisi Iqra</th>
                      <th className="border border-[#C3B3A6] px-2 py-1.5">Evaluasi Non-Punitif</th>
                      <th className="border border-[#C3B3A6] px-2 py-1.5 text-center">Bintang</th>
                      <th className="border border-[#C3B3A6] px-2 py-1.5">Catatan Ustadz</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthLogs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="border border-[#C3B3A6] px-3 py-4 text-center text-[#6E4D41]"
                        >
                          Belum ada catatan setoran pada periode {formatPeriodeIndonesia(periode)}.
                        </td>
                      </tr>
                    ) : (
                      monthLogs.map((log) => (
                        <tr key={log.doc_id}>
                          <td className="border border-[#C3B3A6] px-2 py-1.5 font-mono tabular-nums whitespace-nowrap">
                            {formatTanggalIndonesia(log.tanggal_wita)}
                          </td>
                          <td className="border border-[#C3B3A6] px-2 py-1.5">
                            {log.presensi_5}
                          </td>
                          <td className="border border-[#C3B3A6] px-2 py-1.5 font-mono tabular-nums whitespace-nowrap">
                            Jld {log.jilid}, Hal {log.halaman}, Brs {log.baris}
                          </td>
                          <td className="border border-[#C3B3A6] px-2 py-1.5 font-medium">
                            {log.status_non_punitif}
                          </td>
                          <td className="border border-[#C3B3A6] px-2 py-1.5 text-center font-mono">
                            {log.bintang_adab}/3
                          </td>
                          <td className="border border-[#C3B3A6] px-2 py-1.5 text-[#6E4D41]">
                            {log.catatan || '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                </div>
              </section>

              {/* Signature Block */}
              <footer className="mt-10 grid grid-cols-3 gap-4 text-center text-[11px]">
                <div>
                  <p className="text-[#6E4D41]">Mengetahui,</p>
                  <p className="font-semibold">Orang Tua / Wali</p>
                  <div className="mt-12 border-t border-[#2E201D]/50 pt-1">
                    {santri.nama_wali}
                  </div>
                </div>
                <div>
                  <p className="text-[#6E4D41]">Pembina Majelis,</p>
                  <p className="font-semibold">Ustadz / Ustadzah</p>
                  <div className="mt-12 border-t border-[#2E201D]/50 pt-1">
                    {majelis.nama_ustadz}
                  </div>
                </div>
                <div>
                  <p className="text-[#6E4D41]">Kepala Lembaga,</p>
                  <p className="font-semibold">TPQ HNI</p>
                  <div className="mt-12 border-t border-[#2E201D]/50 pt-1">
                    {settings.nama_kepala_tpq}
                  </div>
                </div>
              </footer>
            </article>
          )}
        </div>
      </div>
    </div>
  );
};
