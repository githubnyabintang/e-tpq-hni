import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
  MessageCircle,
  Monitor,
  Star,
  Users,
} from 'lucide-react';
import type {
  ActiveView,
  JadwalSesi,
  Majelis,
  Santri,
  SetoranIqra,
} from '../types/tpq';
import {
  buildWhatsAppLink,
  formatTanggalIndonesia,
  getKlasterJilid,
  getKlasterStyle,
  getPresensiStyle,
  getSessionPhase,
  getStatusNonPunitifStyle,
} from '../utils/tpqLogic';

interface Props {
  majelis: Majelis;
  santriList: Santri[];
  sesi: JadwalSesi;
  setoranList: SetoranIqra[];
  tanggalWita: string;
  jamWita: string;
  onNavigate: (view: ActiveView) => void;
  onToggleSiklus: (hari: 1 | 2) => void;
}

const SESSION_PHASES = [
  { range: '00–05 mnt', title: 'Pembukaan & Presensi', note: 'Buka sesi & Mode Kios' },
  { range: '05–10 mnt', title: 'Distribusi 3 Zona', note: 'Misi Sunyi, Siap, Setor' },
  { range: '10–48 mnt', title: 'Siklus Setoran', note: '≤ 10 detik per santri' },
  { range: '48–55 mnt', title: 'Sinkron & Pesan Wali', note: 'Cek cloud & WA wali' },
  { range: '55–60 mnt', title: 'Penutup & Doa', note: 'Apresiasi bintang bersama' },
];

export const DashboardHome: React.FC<Props> = ({
  majelis,
  santriList,
  sesi,
  setoranList,
  tanggalWita,
  jamWita,
  onNavigate,
  onToggleSiklus,
}) => {
  const activeSantri = useMemo(
    () => santriList.filter((s) => s.majelis_id === majelis.majelis_id && s.status_aktif),
    [santriList, majelis.majelis_id]
  );

  const todayLogs = useMemo(
    () =>
      setoranList.filter(
        (log) =>
          log.majelis_id === majelis.majelis_id && log.tanggal_wita === tanggalWita
      ),
    [setoranList, majelis.majelis_id, tanggalWita]
  );

  const hadirHariIni = useMemo(() => {
    const ids = new Set(
      todayLogs
        .filter((l) => l.presensi_5 === 'Hadir' || l.presensi_5 === 'Terlambat')
        .map((l) => l.santri_id)
    );
    return ids.size;
  }, [todayLogs]);

  const totalBintangBulan = useMemo(
    () => activeSantri.reduce((sum, s) => sum + s.total_bintang_bulan, 0),
    [activeSantri]
  );

  const recentLogs = useMemo(() => {
    return [...setoranList]
      .filter((l) => l.majelis_id === majelis.majelis_id)
      .sort((a, b) => b.client_updated_ms - a.client_updated_ms)
      .slice(0, 6);
  }, [setoranList, majelis.majelis_id]);

  const santriMap = useMemo(
    () => new Map(santriList.map((s) => [s.santri_id, s])),
    [santriList]
  );

  const klasterCounts = useMemo(() => {
    const counts = { Dasar: 0, Menengah: 0, Lanjut: 0 };
    for (const s of activeSantri) {
      counts[getKlasterJilid(s.jilid_aktif)] += 1;
    }
    return counts;
  }, [activeSantri]);

  const activePhase = getSessionPhase(22);

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Banner */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#6E4D41]">
              <span>{majelis.nama_majelis}</span>
              <span className="mx-2 text-[#C3B3A6]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums">
                {formatTanggalIndonesia(tanggalWita)}
              </span>
              <span className="mx-2 text-[#C3B3A6]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums">{jamWita} WITA</span>
            </p>
            <h1 className="mt-2 font-serif text-2xl font-bold text-[#2E201D] sm:text-3xl">
              Assalamu’alaikum, {majelis.nama_ustadz}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6E4D41]">
              Fase berjalan: <span className="font-semibold text-[#2E201D]">{activePhase.label}</span> ({activePhase.range}).{' '}
              {activePhase.description}
            </p>

            {/* Siklus Belajar 2 Hari Toggle */}
            <div className="mt-5 inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#C3B3A6]/45 bg-[#F0E8DE]/75 p-1">
              <button
                type="button"
                onClick={() => onToggleSiklus(1)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  sesi.siklus_hari === 1
                    ? 'bg-[#2E201D] text-[#F7F2E9] shadow-sm'
                    : 'text-[#6E4D41] hover:text-[#2E201D]'
                }`}
              >
                Hari 1 · Pengenalan Materi
              </button>
              <button
                type="button"
                onClick={() => onToggleSiklus(2)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  sesi.siklus_hari === 2
                    ? 'bg-[#3E6B48] text-[#F7F2E9] shadow-sm'
                    : 'text-[#6E4D41] hover:text-[#2E201D]'
                }`}
              >
                Hari 2 · Setoran Terukur
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('kios')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#C3B3A6]/60 bg-white/75 px-4 py-2.5 text-sm font-semibold text-[#2E201D] transition hover:border-[#C99A52] hover:bg-white whitespace-nowrap"
            >
              <Monitor className="h-4 w-4 text-[#C99A52]" />
              Buka Mode Kios
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sesi')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#2E201D] px-5 py-2.5 text-sm font-semibold text-[#F7F2E9] shadow-sm transition hover:bg-[#6E4D41] whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4" />
              Mulai Antrean &amp; Setoran
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E4D41]">
            <span>Santri Aktif</span>
            <Users className="h-4 w-4 text-[#6E4D41]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#2E201D] sm:text-3xl">
            {activeSantri.length}
          </div>
          <p className="mt-1 text-xs text-[#987B6D]">
            Dasar {klasterCounts.Dasar} · Menengah {klasterCounts.Menengah} · Lanjut{' '}
            {klasterCounts.Lanjut}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E4D41]">
            <span>Setoran Hari Ini</span>
            <Clock className="h-4 w-4 text-[#3E6B48]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#2E201D] sm:text-3xl">
            {hadirHariIni}
            <span className="text-base font-normal text-[#987B6D]">
              /{activeSantri.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#987B6D]">
            {todayLogs.length} catatan sesi tercatat
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E4D41]">
            <span>Antrean 3 Zona</span>
            <BookOpen className="h-4 w-4 text-[#C99A52]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#2E201D] sm:text-3xl">
            {sesi.zona_setor.length + sesi.zona_siap.length + sesi.zona_misi.length}
          </div>
          <p className="mt-1 text-xs text-[#987B6D]">
            Setor {sesi.zona_setor.length} · Siap {sesi.zona_siap.length} · Misi{' '}
            {sesi.zona_misi.length}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E4D41]">
            <span>Bintang Adab</span>
            <Star className="h-4 w-4 text-[#C99A52]" fill="#C99A52" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#2E201D] sm:text-3xl">
            {totalBintangBulan}
          </div>
          <p className="mt-1 text-xs text-[#987B6D]">
            Apresiasi kolektif bulan berjalan
          </p>
        </div>
      </section>

      {/* Main Split: Recent Setoran + 60-min Rhythm & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="glass-panel min-w-0 rounded-2xl p-5 sm:p-6 lg:col-span-8">
          <div className="flex items-center justify-between gap-4 border-b border-[#C3B3A6]/35 pb-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-[#2E201D]">
                Riwayat Setoran Terkini
              </h2>
              <p className="text-xs text-[#6E4D41]">
                Menampilkan 6 pembaruan terakhir beserta pintasan ringkasan WhatsApp wali.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('laporan')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C3B3A6]/55 bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#2E201D] transition hover:bg-white whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5 text-[#6E4D41]" />
              Rekap PDF
            </button>
          </div>

          {recentLogs.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#6E4D41]">
                Belum ada catatan setoran pada majelis ini.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('sesi')}
                className="mt-3 min-h-[42px] rounded-xl bg-[#2E201D] px-4 py-2 text-xs font-semibold text-[#F7F2E9]"
              >
                Catat Setoran Pertama
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#C3B3A6]/35 text-xs font-semibold text-[#6E4D41]">
                    <th className="py-3 pr-4">Santri</th>
                    <th className="py-3 pr-4">Tanggal</th>
                    <th className="py-3 pr-4">Iqra</th>
                    <th className="py-3 pr-4">Presensi &amp; Evaluasi</th>
                    <th className="py-3 text-right">Bintang / WA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C3B3A6]/25">
                  {recentLogs.map((log) => {
                    const santri = santriMap.get(log.santri_id);
                    if (!santri) return null;
                    const klaster = getKlasterStyle(getKlasterJilid(log.jilid));
                    const evalStyle = getStatusNonPunitifStyle(log.status_non_punitif);
                    const presStyle = getPresensiStyle(log.presensi_5);
                    return (
                      <tr
                        key={log.doc_id}
                        className="transition hover:bg-[#F0E8DE]/40"
                      >
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-[#2E201D]">
                            {santri.nama_lengkap}
                          </div>
                          <div className="text-xs text-[#987B6D]">
                            {santri.nama_wali}
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#6E4D41]">
                          {log.tanggal_wita}
                        </td>
                        <td className="py-3 pr-4">
                          <div className={`text-xs font-semibold ${klaster.textClass}`}>
                            Jilid {log.jilid} · Hal {log.halaman} · Brs {log.baris}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          <span className={`font-semibold ${presStyle.activeText}`}>
                            {log.presensi_5}
                          </span>
                          <span className="mx-1.5 text-[#C3B3A6]" aria-hidden="true">
                            ·
                          </span>
                          <span className={evalStyle.textClass}>
                            {log.status_non_punitif}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span className="font-mono text-xs font-semibold tabular-nums text-[#8A611C]">
                              {log.bintang_adab}★
                            </span>
                            <a
                              href={buildWhatsAppLink(santri.no_wa_wali, santri, log)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Kirim ringkasan WhatsApp untuk ${santri.nama_lengkap}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3E6B48]/30 bg-[#3E6B48]/10 text-[#2D5035] transition hover:bg-[#3E6B48] hover:text-[#F7F2E9]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </a>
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

        {/* Right column: 60-min Operational Flow & Cluster legend */}
        <aside className="space-y-6 lg:col-span-4">
          <section className="glass-panel rounded-2xl p-5 sm:p-6">
            <h2 className="font-serif text-lg font-bold text-[#2E201D]">
              Alur Sesi 60 Menit
            </h2>
            <p className="mt-1 text-xs text-[#6E4D41]">
              Ritme ruang masjid yang tenang tanpa gaduh.
            </p>
            <ol className="mt-4 divide-y divide-[#C3B3A6]/30">
              {SESSION_PHASES.map((p) => {
                const isActive = p.range === activePhase.range;
                return (
                  <li key={p.range} className="flex items-start justify-between gap-3 py-2.5">
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          isActive ? 'text-[#3E6B48]' : 'text-[#2E201D]'
                        }`}
                      >
                        {p.title}
                      </div>
                      <div className="text-xs text-[#6E4D41]">{p.note}</div>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#987B6D] whitespace-nowrap">
                      {p.range}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="glass-panel rounded-2xl p-5 sm:p-6">
            <h3 className="font-serif text-base font-bold text-[#2E201D]">
              Klaster Jilid Iqra
            </h3>
            <div className="mt-3 space-y-2.5">
              {(['Dasar', 'Menengah', 'Lanjut'] as const).map((k) => {
                const st = getKlasterStyle(k);
                return (
                  <div
                    key={k}
                    className={`rounded-xl border px-3.5 py-2.5 ${st.bgClass} ${st.borderClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold ${st.textClass}`}>
                        {st.label}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#2E201D]">
                        {klasterCounts[k]} santri
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#6E4D41]">{st.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
