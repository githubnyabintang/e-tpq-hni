import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  FileText,
  MessageCircle,
  Star,
} from 'lucide-react';
import type {
  KatalogMateri,
  Majelis,
  ProgresMateri,
  Santri,
  SetoranIqra,
} from '../types/tpq';
import {
  buildWhatsAppLink,
  computeRekapBulanan,
  formatPeriodeIndonesia,
  formatTanggalIndonesia,
  getKlasterJilid,
  getKlasterStyle,
  getPresensiStyle,
  getStatusNonPunitifStyle,
} from '../utils/tpqLogic';

interface Props {
  santriList: Santri[];
  majelisList: Majelis[];
  setoranList: SetoranIqra[];
  katalogMateri: KatalogMateri[];
  progresMateri: ProgresMateri[];
  periode: string;
  onOpenReportForSantri: (santriId: string) => void;
}

export const ParentPortalView: React.FC<Props> = ({
  santriList,
  majelisList,
  setoranList,
  katalogMateri,
  progresMateri,
  periode,
  onOpenReportForSantri,
}) => {
  const activeSantri = useMemo(
    () => santriList.filter((s) => s.status_aktif),
    [santriList]
  );

  const [selectedSantriId, setSelectedSantriId] = useState<string>(
    activeSantri[0]?.santri_id || ''
  );

  const santri =
    activeSantri.find((s) => s.santri_id === selectedSantriId) ||
    activeSantri[0] ||
    null;

  const majelisMap = useMemo(
    () => new Map(majelisList.map((m) => [m.majelis_id, m])),
    [majelisList]
  );

  const childLogs = useMemo(() => {
    if (!santri) return [];
    return setoranList
      .filter((l) => l.santri_id === santri.santri_id)
      .sort((a, b) =>
        a.tanggal_wita === b.tanggal_wita
          ? b.client_updated_ms - a.client_updated_ms
          : b.tanggal_wita.localeCompare(a.tanggal_wita)
      );
  }, [setoranList, santri]);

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

  const childMateri = useMemo(() => {
    if (!santri) return [];
    return katalogMateri
      .filter((m) => m.majelis_id === santri.majelis_id && m.aktif)
      .sort((a, b) => a.urutan - b.urutan)
      .map((m) => {
        const prog = progresMateri.find(
          (p) => p.santri_id === santri.santri_id && p.materi_id === m.materi_id
        );
        return {
          materi: m,
          status: prog?.status_non_punitif || 'Mulai Dikenalkan',
          catatan: prog?.catatan || '',
          tanggal: prog?.tanggal_wita || '',
        };
      });
  }, [santri, katalogMateri, progresMateri]);

  if (!santri || !rekap) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#6E4D41]">
        Belum ada data santri yang tertaut untuk ditampilkan di Portal Orang Tua.
      </div>
    );
  }

  const latestLog = childLogs[0];
  const majelis = majelisMap.get(santri.majelis_id);
  const klaster = getKlasterStyle(getKlasterJilid(santri.jilid_aktif));
  const statusStyle = getStatusNonPunitifStyle(santri.status_terakhir);

  return (
    <div className="space-y-6 pb-8">
      {/* Header + child switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#2E201D]">
            Portal Orang Tua
          </h1>
          <p className="mt-1 text-sm text-[#6E4D41]">
            Pantau capaian Iqra, materi tambahan, kehadiran, dan catatan Ustadz untuk{' '}
            {formatPeriodeIndonesia(periode)}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeSantri.length > 1 && (
            <select
              aria-label="Pilih Ananda"
              value={santri.santri_id}
              onChange={(e) => setSelectedSantriId(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[#C3B3A6]/60 bg-white/80 px-3.5 text-sm font-medium text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
            >
              {activeSantri.map((s) => (
                <option key={s.santri_id} value={s.santri_id}>
                  {s.nama_lengkap} ({s.panggilan_kios})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => onOpenReportForSantri(santri.santri_id)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#2E201D] px-4 py-2 text-xs font-semibold text-[#F7F2E9] transition hover:bg-[#6E4D41] whitespace-nowrap"
          >
            <FileText className="h-4 w-4" />
            Pratinjau PDF A4
          </button>
        </div>
      </div>

      {/* Hero Summary Split (1 col mobile, 2 cols tablet, 12 cols desktop) */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-12">
        {/* Iqra Highlight Card */}
        <section className="glass-panel min-w-0 rounded-3xl p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className={`text-xs font-semibold ${klaster.textClass}`}>
                {klaster.label} · {majelis?.nama_majelis || 'Majelis TPQ'}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#2E201D]">
                {santri.nama_lengkap}
              </h2>
              <p className="mt-0.5 text-xs text-[#6E4D41]">
                Wali: {santri.nama_wali} · Pembina: {majelis?.nama_ustadz || 'Ustadz'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-[#C99A52]/40 bg-[#C99A52]/14 px-3 py-2">
              <Star className="h-4 w-4 text-[#C99A52]" fill="#C99A52" />
              <span className="font-mono text-sm font-semibold tabular-nums text-[#2E201D]">
                {rekap.total_bintang} Bintang
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-[#C3B3A6]/35 bg-white/65 p-4 text-center">
            <div>
              <div className="text-[11px] font-medium text-[#6E4D41]">Jilid Iqra</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2E201D]">
                {santri.jilid_aktif}
              </div>
            </div>
            <div className="border-x border-[#C3B3A6]/35">
              <div className="text-[11px] font-medium text-[#6E4D41]">Halaman</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2E201D]">
                {santri.hal_aktif}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#6E4D41]">Baris</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2E201D]">
                {santri.baris_aktif}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#6E4D41]">
              Evaluasi terkini:{' '}
              <span className={`font-semibold ${statusStyle.textClass}`}>
                {santri.status_terakhir}
              </span>
            </div>
            <a
              href={buildWhatsAppLink(santri.no_wa_wali, santri, latestLog)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#3E6B48]/35 bg-[#3E6B48]/10 px-3 py-1.5 text-xs font-semibold text-[#2D5035] transition hover:bg-[#3E6B48] hover:text-[#F7F2E9]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Bagikan ke WhatsApp
            </a>
          </div>
        </section>

        {/* Attendance Breakdown */}
        <section className="glass-panel min-w-0 rounded-3xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-bold text-[#2E201D]">
              Kehadiran Bulan Ini
            </h2>
            <Calendar className="h-4 w-4 text-[#6E4D41]" />
          </div>
          <p className="mt-0.5 text-xs text-[#6E4D41]">
            {formatPeriodeIndonesia(periode)} · Rentang: {rekap.iqra_awal} →{' '}
            {rekap.iqra_akhir}
          </p>

          <div className="mt-5 grid grid-cols-5 gap-2 text-center">
            {[
              { label: 'Hadir', value: rekap.hadir, color: 'text-[#2D5035] bg-[#3E6B48]/12' },
              { label: 'Telat', value: rekap.terlambat, color: 'text-[#875D12] bg-[#D49B35]/15' },
              { label: 'Izin', value: rekap.izin, color: 'text-[#5E493F] bg-[#987B6D]/16' },
              { label: 'Sakit', value: rekap.sakit, color: 'text-[#6E4D41] bg-[#6E4D41]/12' },
              { label: 'Alpa', value: rekap.alpa, color: 'text-[#4A3B36] bg-[#2E201D]/10' },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-xl px-1.5 py-3 ${item.color}`}
              >
                <div className="font-mono text-xl font-semibold tabular-nums">
                  {item.value}
                </div>
                <div className="mt-0.5 text-[10px] font-semibold">
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          {latestLog?.catatan && (
            <div className="mt-5 rounded-xl border border-[#C3B3A6]/40 bg-white/60 p-3.5">
              <div className="text-[11px] font-semibold text-[#6E4D41]">
                Catatan Ustadz ({formatTanggalIndonesia(latestLog.tanggal_wita)})
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#2E201D]">
                “{latestLog.catatan}”
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Split: Materi Tambahan & Riwayat Setoran */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="glass-panel min-w-0 rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#C3B3A6]/35 pb-3">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#2E201D]">
                Peta Materi Tambahan
              </h3>
              <p className="text-xs text-[#6E4D41]">
                {rekap.materi_tuntas.length} materi telah lancar &amp; lanjut.
              </p>
            </div>
            <BookOpen className="h-4 w-4 text-[#3E6B48]" />
          </div>

          <ul className="mt-2 divide-y divide-[#C3B3A6]/25">
            {childMateri.map(({ materi, status, catatan }) => {
              const st = getStatusNonPunitifStyle(status);
              return (
                <li key={materi.materi_id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#2E201D]">
                        {materi.judul}
                      </div>
                      <div className="text-[11px] text-[#987B6D]">
                        {materi.kategori}
                        {catatan ? ` · ${catatan}` : ''}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[11px] font-semibold whitespace-nowrap ${st.textClass}`}
                    >
                      {status}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="glass-panel min-w-0 rounded-2xl p-6 lg:col-span-7">
          <div className="border-b border-[#C3B3A6]/35 pb-3">
            <h3 className="font-serif text-lg font-bold text-[#2E201D]">
              Riwayat Setoran &amp; Catatan
            </h3>
            <p className="text-xs text-[#6E4D41]">
              Rekam jejak belajar ananda diurutkan dari yang terbaru.
            </p>
          </div>

          {childLogs.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6E4D41]">
              Belum ada riwayat setoran tercatat untuk ananda.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#C3B3A6]/30 text-xs font-semibold text-[#6E4D41]">
                    <th className="py-3 pr-3">Tanggal</th>
                    <th className="py-3 pr-3">Presensi</th>
                    <th className="py-3 pr-3">Iqra</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Bintang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C3B3A6]/25">
                  {childLogs.map((log) => {
                    const pSt = getPresensiStyle(log.presensi_5);
                    const eSt = getStatusNonPunitifStyle(log.status_non_punitif);
                    return (
                      <tr key={log.doc_id}>
                        <td className="py-3 pr-3 font-mono text-xs tabular-nums text-[#6E4D41]">
                          {log.tanggal_wita}
                        </td>
                        <td className={`py-3 pr-3 text-xs font-semibold ${pSt.activeText}`}>
                          {log.presensi_5}
                        </td>
                        <td className="py-3 pr-3 font-mono text-xs tabular-nums text-[#2E201D]">
                          Jld {log.jilid}, Hal {log.halaman}, Brs {log.baris}
                        </td>
                        <td className="py-3 pr-3">
                          <div className={`text-xs font-semibold ${eSt.textClass}`}>
                            {log.status_non_punitif}
                          </div>
                          {log.catatan && (
                            <div className="mt-0.5 text-[11px] text-[#6E4D41]">
                              {log.catatan}
                            </div>
                          )}
                        </td>
                        <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#8A611C]">
                          {log.bintang_adab}/3 ★
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
