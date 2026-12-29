import React from 'react';
import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import type { SyncState } from '../types/tpq';

interface Props {
  syncState: SyncState;
  pendingCount: number;
  isDemoMode: boolean;
  onSyncNow?: () => void;
}

export const SyncStatusBadge: React.FC<Props> = ({
  syncState,
  pendingCount,
  isDemoMode,
  onSyncNow,
}) => {
  const config =
    syncState === 'synced'
      ? {
          icon: Cloud,
          label: isDemoMode ? 'Tersimpan Lokal' : 'Tersinkron',
          shortLabel: isDemoMode ? 'Lokal' : 'Sinkron',
          cls: 'bg-[#3E6B48]/14 text-[#2B4E33] border-[#3E6B48]/30',
        }
      : syncState === 'syncing'
        ? {
            icon: RefreshCw,
            label: 'Menyinkronkan',
            shortLabel: 'Sinkron...',
            cls: 'bg-[#987B6D]/18 text-[#5C463B] border-[#987B6D]/35',
          }
        : {
            icon: CloudOff,
            label: pendingCount > 0 ? `Antrean Lokal (${pendingCount})` : 'Menunggu Koneksi',
            shortLabel: pendingCount > 0 ? `Lokal ${pendingCount}` : 'Offline',
            cls: 'bg-[#D49B35]/20 text-[#7E5610] border-[#D49B35]/40',
          };

  const Icon = config.icon;

  return (
    <button
      type="button"
      onClick={onSyncNow}
      title={config.label}
      aria-label={`Status sinkronisasi: ${config.label}`}
      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition hover:brightness-95 ${config.cls}`}
    >
      <Icon
        className={`h-3.5 w-3.5 shrink-0 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
      />
      <span className="hidden sm:inline">{config.label}</span>
      <span className="sm:hidden">{config.shortLabel}</span>
    </button>
  );
};
