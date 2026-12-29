import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Monitor,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { UserRole } from '../types/tpq';

interface Props {
  onGoogleLogin: () => Promise<void>;
  onEnterDemo: (role: UserRole) => void;
  authLoading: boolean;
  authError: string | null;
}

export const AuthScreen: React.FC<Props> = ({
  onGoogleLogin,
  onEnterDemo,
  authLoading,
  authError,
}) => {
  const [hoverRole, setHoverRole] = useState<UserRole | null>(null);

  return (
    <div className="tpq-ambient-canvas tpq-geo-pattern flex min-h-screen flex-col justify-between p-4 sm:p-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 py-2">
        <BrandLogo size="md" />
        <div className="text-right text-xs font-medium text-[#6E4D41]">
          <span className="font-mono">WITA (UTC+8)</span>
          <span className="mx-2 text-[#C3B3A6]" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline">Offline-First PWA</span>
        </div>
      </header>

      <main className="mx-auto my-8 grid w-full max-w-6xl items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left editorial glass card */}
        <section className="glass-panel flex flex-col justify-between rounded-3xl p-7 sm:p-10 lg:col-span-7">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#6E4D41]">
              TPQ Masjid Hidayatullah Nurul Ilahi
            </p>
            <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-[#2E201D] sm:text-4xl lg:text-[2.65rem]">
              Ekosistem Mengaji yang Tenang, Cepat, &amp; Transparan
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#6E4D41] sm:text-[15px]">
              Kelola sesi mengaji 60 menit melalui Antrean 3 Zona, catat presensi 5
              status dan progres Iqra per baris dalam ≤ 10 detik, tampilkan Mode Kios
              ramah anak, serta bagikan laporan perkembangan real-time kepada orang
              tua hingga cetak PDF A4 hemat tinta.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#C3B3A6]/40 pt-6 sm:grid-cols-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2E201D]">
                <BookOpen className="h-4 w-4 text-[#3E6B48]" />
                ≤ 10 Detik
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#6E4D41]">
                Setoran per baris Iqra &amp; Bintang Adab satu ketukan.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2E201D]">
                <Monitor className="h-4 w-4 text-[#C99A52]" />
                Mode Kios 3 Zona
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#6E4D41]">
                Misi Sunyi, Siap, dan Setor untuk tablet &amp; TV masjid.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2E201D]">
                <ShieldCheck className="h-4 w-4 text-[#6E4D41]" />
                Non-Punitif
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#6E4D41]">
                Bahasa evaluasi hangat tanpa label merah atau menghukum.
              </p>
            </div>
          </div>
        </section>

        {/* Right glass sign-in card */}
        <section className="glass-panel flex flex-col justify-center rounded-3xl p-7 sm:p-9 lg:col-span-5">
          <h2 className="font-serif text-xl font-bold text-[#2E201D]">
            Masuk ke Ruang e-TPQ HNI
          </h2>
          <p className="mt-1.5 text-sm text-[#6E4D41]">
            Gunakan akun Google untuk sinkronisasi cloud Firebase real-time, atau
            jelajahi langsung dengan data contoh TPQ HNI.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-[#C99A52]/45 bg-[#D49B35]/15 p-3 text-xs leading-relaxed text-[#6E4D41]">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={onGoogleLogin}
            className="mt-6 flex min-h-[50px] w-full items-center justify-center gap-3 rounded-xl bg-[#2E201D] px-5 py-3 text-sm font-semibold text-[#F7F2E9] shadow-sm transition hover:bg-[#6E4D41] disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path
                fill="#F7F2E9"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            {authLoading ? 'Menghubungkan...' : 'Masuk dengan Akun Google'}
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-[#987B6D]">
            <span className="h-px flex-1 bg-[#C3B3A6]/55" />
            <span>atau jelajahi langsung</span>
            <span className="h-px flex-1 bg-[#C3B3A6]/55" />
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onMouseEnter={() => setHoverRole('ustadz')}
              onMouseLeave={() => setHoverRole(null)}
              onClick={() => onEnterDemo('ustadz')}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border border-[#C3B3A6]/55 bg-white/75 px-4 py-3 text-left transition hover:border-[#C99A52] hover:bg-white"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#3E6B48]/14 text-[#2D5035]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#2E201D]">
                    Mode Demo Ustadz &amp; Pengurus
                  </div>
                  <div className="text-xs text-[#6E4D41]">
                    Antrean 3 Zona, Setoran, Kios, Santri &amp; PDF A4
                  </div>
                </div>
              </div>
              <ArrowRight
                className={`h-4 w-4 text-[#6E4D41] transition-transform ${
                  hoverRole === 'ustadz' ? 'translate-x-1' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onMouseEnter={() => setHoverRole('orang_tua')}
              onMouseLeave={() => setHoverRole(null)}
              onClick={() => onEnterDemo('orang_tua')}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border border-[#C3B3A6]/55 bg-white/60 px-4 py-3 text-left transition hover:border-[#C99A52] hover:bg-white"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C99A52]/18 text-[#8A611C]">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#2E201D]">
                    Mode Demo Portal Orang Tua
                  </div>
                  <p className="text-xs text-[#6E4D41]">
                    Pantau Iqra, materi tambahan, &amp; rekap ananda
                  </p>
                </div>
              </div>
              <ArrowRight
                className={`h-4 w-4 text-[#6E4D41] transition-transform ${
                  hoverRole === 'orang_tua' ? 'translate-x-1' : ''
                }`}
              />
            </button>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-[#C3B3A6]/35 pt-4 text-xs text-[#987B6D]">
        <span>© 2026 TPQ Masjid Hidayatullah Nurul Ilahi</span>
        <span>Palet Resmi Espresso · Mahoni · Bronze · Gold · Hijau Sage</span>
      </footer>
    </div>
  );
};
