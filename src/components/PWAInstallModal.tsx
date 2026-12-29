import React from 'react';
import { Download, Monitor, Share, Smartphone, Tablet, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const PWAInstallModal: React.FC<Props> = ({ open, onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E201D]/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-modal-title"
    >
      <div className="glass-panel relative w-full max-w-lg rounded-2xl bg-[#F7F2E9]/95 p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panduan instalasi"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl text-[#6E4D41] transition hover:bg-[#F0E8DE]"
        >
          <X className="h-5 w-5" />
        </button>

        <h2
          id="pwa-modal-title"
          className="pr-10 font-serif text-xl font-bold text-[#2E201D]"
        >
          Pasang Aplikasi e-TPQ HNI
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#6E4D41]">
          Pasang ke layar utama agar dapat dibuka cepat tanpa bilah browser dan tetap
          bekerja lancar saat sinyal masjid lemah.
        </p>

        {isInstalled && (
          <div className="mt-4 rounded-xl border border-[#3E6B48]/30 bg-[#3E6B48]/12 p-3 text-sm font-medium text-[#2B4E33]">
            e-TPQ HNI sudah terpasang di perangkat ini.
          </div>
        )}

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={async () => {
              await install();
              onClose();
            }}
            className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E201D] px-5 py-3 text-sm font-semibold text-[#F7F2E9] transition hover:bg-[#6E4D41]"
          >
            <Download className="h-4 w-4" />
            Pasang Sekarang ke Perangkat Ini
          </button>
        )}

        <div className="mt-5 space-y-3">
          <div
            className={`rounded-xl border p-3.5 ${
              !isIOS
                ? 'border-[#C99A52]/45 bg-white/70'
                : 'border-[#C3B3A6]/45 bg-white/45'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2E201D]">
              <Smartphone className="h-4 w-4 text-[#3E6B48]" />
              Android (Google Chrome)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6E4D41]">
              Ketuk menu titik tiga (⋮) di kanan atas Chrome, lalu pilih{' '}
              <span className="font-semibold text-[#2E201D]">
                Tambahkan ke Layar Utama
              </span>{' '}
              atau <span className="font-semibold text-[#2E201D]">Instal aplikasi</span>.
            </p>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              isIOS
                ? 'border-[#C99A52]/45 bg-white/70'
                : 'border-[#C3B3A6]/45 bg-white/45'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2E201D]">
              <Tablet className="h-4 w-4 text-[#C99A52]" />
              iPhone / iPad (Safari)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6E4D41]">
              Ketuk tombol <Share className="inline h-3.5 w-3.5 align-text-bottom" />{' '}
              <span className="font-semibold text-[#2E201D]">Bagikan</span> di bilah
              Safari, gulir ke bawah, lalu pilih{' '}
              <span className="font-semibold text-[#2E201D]">
                Tambah ke Layar Utama
              </span>
              .
            </p>
          </div>

          <div className="rounded-xl border border-[#C3B3A6]/45 bg-white/45 p-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2E201D]">
              <Monitor className="h-4 w-4 text-[#6E4D41]" />
              Web Desktop (Chrome / Edge)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6E4D41]">
              Klik ikon instal aplikasi di sisi kanan bilah alamat browser, lalu pilih{' '}
              <span className="font-semibold text-[#2E201D]">Instal</span>.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[44px] w-full rounded-xl border border-[#C3B3A6]/60 bg-[#F0E8DE]/80 py-2.5 text-sm font-semibold text-[#2E201D] transition hover:bg-[#F0E8DE]"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};
