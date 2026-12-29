import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BookOpen,
  Calendar,
  Download,
  FileText,
  Home,
  LogOut,
  Monitor,
  Users,
  UserCheck,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  loginWithGoogle,
  logoutFirebase,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  DEFAULT_TPQ_SETTINGS,
  SEED_JADWAL_SESI,
  SEED_KATALOG_MATERI,
  SEED_MAJELIS,
  SEED_PROGRES_MATERI,
  SEED_SANTRI,
  SEED_SETORAN_IQRA,
} from './data/seedData';
import type {
  ActiveView,
  JadwalSesi,
  KategoriMateri,
  KatalogMateri,
  KlasterJilid,
  Majelis,
  PresensiStatus,
  ProgresMateri,
  Santri,
  SetoranIqra,
  StatusNonPunitif,
  SyncState,
  TpqSettings,
  UserProfile,
  UserRole,
  ZonaKey,
} from './types/tpq';
import {
  advanceQueueAfterSetoran,
  buildProgresMateriDocId,
  buildSesiDocId,
  buildSetoranDocId,
  getWitaParts,
  moveSantriToZone,
  sanitizeId,
} from './utils/tpqLogic';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo } from './components/BrandLogo';
import { SyncStatusBadge } from './components/SyncStatusBadge';
import { PWAInstallModal } from './components/PWAInstallModal';
import { AuthScreen } from './components/AuthScreen';
import { DashboardHome } from './components/DashboardHome';
import { SessionQueueView } from './components/SessionQueueView';
import { KioskView } from './components/KioskView';
import { ParentPortalView } from './components/ParentPortalView';
import { SantriManagerView } from './components/SantriManagerView';
import { MajelisMateriView } from './components/MajelisMateriView';
import { ReportPDFView } from './components/ReportPDFView';

const STORAGE_KEY = 'etpq_hni_state_v1';

interface StoredState {
  settings: TpqSettings;
  majelisList: Majelis[];
  santriList: Santri[];
  sesiMap: Record<string, JadwalSesi>;
  setoranList: SetoranIqra[];
  katalogMateri: KatalogMateri[];
  progresMateri: ProgresMateri[];
}

function loadLocalState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (parsed.majelisList && parsed.santriList && parsed.sesiMap) {
        return {
          settings: parsed.settings || DEFAULT_TPQ_SETTINGS,
          majelisList: parsed.majelisList,
          santriList: parsed.santriList,
          sesiMap: parsed.sesiMap,
          setoranList: parsed.setoranList || SEED_SETORAN_IQRA,
          katalogMateri: parsed.katalogMateri || SEED_KATALOG_MATERI,
          progresMateri: parsed.progresMateri || SEED_PROGRES_MATERI,
        };
      }
    }
  } catch {
    // Fallback to clean seed state
  }
  return {
    settings: DEFAULT_TPQ_SETTINGS,
    majelisList: SEED_MAJELIS,
    santriList: SEED_SANTRI,
    sesiMap: SEED_JADWAL_SESI,
    setoranList: SEED_SETORAN_IQRA,
    katalogMateri: SEED_KATALOG_MATERI,
    progresMateri: SEED_PROGRES_MATERI,
  };
}

function AppContent() {
  const isOnline = useOnlineStatus();
  const { isInstalled } = usePWAInstall();

  // Live WITA clock
  const [wita, setWita] = useState(() => getWitaParts());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setWita(getWitaParts());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Auth & Session Mode
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [demoRole, setDemoRole] = useState<UserRole | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'ustadz';
    return null;
  });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Sync badge state
  const [syncState, setSyncState] = useState<SyncState>('synced');
  const [pendingCount, setPendingCount] = useState(0);

  // Local / Demo persistent state
  const initialState = useMemo(() => loadLocalState(), []);
  const [settings, setSettings] = useState<TpqSettings>(initialState.settings);
  const [majelisList, setMajelisList] = useState<Majelis[]>(initialState.majelisList);
  const [santriList, setSantriList] = useState<Santri[]>(initialState.santriList);
  const [sesiMap, setSesiMap] = useState<Record<string, JadwalSesi>>(
    initialState.sesiMap
  );
  const [setoranList, setSetoranList] = useState<SetoranIqra[]>(
    initialState.setoranList
  );
  const [katalogMateri, setKatalogMateri] = useState<KatalogMateri[]>(
    initialState.katalogMateri
  );
  const [progresMateri, setProgresMateri] = useState<ProgresMateri[]>(
    initialState.progresMateri
  );

  // Navigation & UI state
  const [activeView, setActiveView] = useState<ActiveView>('beranda');
  const [activeMajelisId, setActiveMajelisId] = useState<string>(
    initialState.majelisList[0]?.majelis_id || 'majelis-ar-rahman'
  );
  const [reportSantriId, setReportSantriId] = useState<string | null>(null);
  const [pwaModalOpen, setPwaModalOpen] = useState(false);

  const isDemoMode = !firebaseUser && demoRole !== null;
  const effectiveRole: UserRole | null = firebaseUser
    ? userProfile?.role || 'orang_tua'
    : demoRole;

  // Persist local demo state seamlessly
  useEffect(() => {
    try {
      const snapshot: StoredState = {
        settings,
        majelisList,
        santriList,
        sesiMap,
        setoranList,
        katalogMateri,
        progresMateri,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    settings,
    majelisList,
    santriList,
    sesiMap,
    setoranList,
    katalogMateri,
    progresMateri,
  ]);

  // Reflect offline state in SyncStatusBadge
  useEffect(() => {
    if (!isOnline) {
      setSyncState('pending');
    } else if (pendingCount === 0) {
      setSyncState('synced');
    }
  }, [isOnline, pendingCount]);

  // Startup Firestore connectivity check + Auth state subscription
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setDemoRole(null);
        try {
          const userRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data() as Omit<UserProfile, 'uid'>;
            setUserProfile({ uid: user.uid, ...data });
            if (data.majelis_id) setActiveMajelisId(data.majelis_id);
            if (data.role === 'orang_tua') setActiveView('portal');
          } else {
            const isAdminEmail =
              user.emailVerified && user.email === 'bintoeng05@gmail.com';
            const role: UserRole = isAdminEmail ? 'ustadz' : 'orang_tua';
            const profilePayload = {
              role,
              nama: user.displayName || user.email?.split('@')[0] || 'Pengguna TPQ',
              majelis_id: isAdminEmail ? 'majelis-ar-rahman' : '',
              majelis_anak_ids: [],
              no_wa: '',
              updated_at: serverTimestamp(),
            };
            await setDoc(userRef, profilePayload);
            setUserProfile({
              uid: user.uid,
              role,
              nama: profilePayload.nama,
              email: user.email || undefined,
              majelis_id: profilePayload.majelis_id,
              majelis_anak_ids: [],
              no_wa: '',
            });
            if (role === 'orang_tua') setActiveView('portal');
          }
        } catch (err) {
          console.warn('Profil Firebase belum dapat dimuat:', err);
          setAuthError(
            'Koneksi profil cloud belum siap. Anda tetap dapat mencoba Mode Demo.'
          );
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Real-time Firestore listener when signed in as Ustadz
  useEffect(() => {
    if (!authReady || !firebaseUser || !userProfile) return;
    if (userProfile.role === 'ustadz' && userProfile.majelis_id) {
      const mId = userProfile.majelis_id;
      const qSantri = query(
        collection(db, 'santri'),
        where('majelis_id', '==', mId),
        limit(100)
      );
      const unsubSantri = onSnapshot(
        qSantri,
        (snap) => {
          if (!snap.empty) {
            const list: Santri[] = snap.docs.map((d) => ({
              santri_id: d.id,
              ...(d.data() as Omit<Santri, 'santri_id'>),
            }));
            setSantriList(list);
          }
          setSyncState(snap.metadata.hasPendingWrites ? 'syncing' : 'synced');
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'santri');
        }
      );

      const qSetoran = query(
        collection(db, 'setoran_iqra'),
        where('majelis_id', '==', mId),
        limit(150)
      );
      const unsubSetoran = onSnapshot(
        qSetoran,
        (snap) => {
          if (!snap.empty) {
            const logs: SetoranIqra[] = snap.docs.map((d) => ({
              doc_id: d.id,
              ...(d.data() as Omit<SetoranIqra, 'doc_id'>),
            }));
            setSetoranList(logs);
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'setoran_iqra');
        }
      );

      return () => {
        unsubSantri();
        unsubSetoran();
      };
    }

    if (userProfile.role === 'orang_tua') {
      const qChild = query(
        collection(db, 'santri'),
        where('wali_uid', '==', firebaseUser.uid),
        limit(20)
      );
      const unsub = onSnapshot(
        qChild,
        (snap) => {
          if (!snap.empty) {
            const list: Santri[] = snap.docs.map((d) => ({
              santri_id: d.id,
              ...(d.data() as Omit<Santri, 'santri_id'>),
            }));
            setSantriList(list);
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'santri');
        }
      );
      return () => unsub();
    }
  }, [authReady, firebaseUser, userProfile]);

  // Pulse sync animation feedback when writing locally or online
  const triggerSyncFeedback = useCallback(() => {
    if (!isOnline) {
      setPendingCount((c) => c + 1);
      setSyncState('pending');
      return;
    }
    setSyncState('syncing');
    window.setTimeout(() => {
      setSyncState('synced');
      setPendingCount(0);
    }, 450);
  }, [isOnline]);

  const activeMajelis: Majelis =
    majelisList.find((m) => m.majelis_id === activeMajelisId) ||
    majelisList[0] ||
    SEED_MAJELIS[0];

  const activeSesi: JadwalSesi = useMemo(() => {
    const existing = sesiMap[activeMajelis.majelis_id];
    if (existing) return existing;
    const ids = santriList
      .filter((s) => s.majelis_id === activeMajelis.majelis_id && s.status_aktif)
      .map((s) => s.santri_id);
    return {
      sesi_id: buildSesiDocId(activeMajelis.majelis_id, wita.tanggalWita),
      majelis_id: activeMajelis.majelis_id,
      tanggal_wita: wita.tanggalWita,
      siklus_hari: 1,
      status_sesi: 'berlangsung',
      zona_setor: ids.slice(0, 1),
      zona_siap: ids.slice(1, 3),
      zona_misi: ids.slice(3),
    };
  }, [sesiMap, activeMajelis.majelis_id, santriList, wita.tanggalWita]);

  // Handlers
  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      setAuthError(
        msg.includes('popup-closed')
          ? 'Jendela login Google ditutup sebelum selesai.'
          : 'Login Google belum dapat dilakukan di pratinjau ini. Silakan gunakan Mode Demo atau coba kembali.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEnterDemo = (role: UserRole) => {
    setAuthError(null);
    setDemoRole(role);
    setActiveView(role === 'orang_tua' ? 'portal' : 'beranda');
  };

  const handleLogout = async () => {
    if (firebaseUser) {
      await logoutFirebase();
    }
    setDemoRole(null);
    setActiveView('beranda');
  };

  const handleToggleSiklus = (hari: 1 | 2) => {
    const next: JadwalSesi = { ...activeSesi, siklus_hari: hari };
    setSesiMap((prev) => ({ ...prev, [activeMajelis.majelis_id]: next }));
    triggerSyncFeedback();
  };

  const handleMoveZone = (santriId: string, target: ZonaKey, toTop = false) => {
    const next = moveSantriToZone(activeSesi, santriId, target, toTop);
    setSesiMap((prev) => ({ ...prev, [activeMajelis.majelis_id]: next }));
    triggerSyncFeedback();
  };

  const handleSaveSetoran = async (payload: {
    santri_id: string;
    presensi_5: PresensiStatus;
    jilid: number;
    halaman: number;
    baris: number;
    status_non_punitif: StatusNonPunitif;
    bintang_adab: number;
    catatan: string;
    advanceQueue: boolean;
  }): Promise<SetoranIqra | null> => {
    const targetSantri = santriList.find((s) => s.santri_id === payload.santri_id);
    if (!targetSantri) return null;

    const docId = buildSetoranDocId(payload.santri_id, wita.tanggalWita, 1);
    const existingLog = setoranList.find((l) => l.doc_id === docId);

    const newLog: SetoranIqra = {
      doc_id: docId,
      majelis_id: targetSantri.majelis_id,
      santri_id: targetSantri.santri_id,
      wali_uid: targetSantri.wali_uid,
      tanggal_wita: wita.tanggalWita,
      sesi_ke: 1,
      presensi_5: payload.presensi_5,
      jilid: payload.jilid,
      halaman: payload.halaman,
      baris: payload.baris,
      status_non_punitif: payload.status_non_punitif,
      bintang_adab: payload.bintang_adab,
      catatan: payload.catatan,
      client_updated_ms: Date.now(),
      versi_revisi: (existingLog?.versi_revisi || 0) + 1,
    };

    const starDelta = payload.bintang_adab - (existingLog?.bintang_adab || 0);

    setSetoranList((prev) => {
      const idx = prev.findIndex((l) => l.doc_id === docId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = newLog;
        return copy;
      }
      return [newLog, ...prev];
    });

    setSantriList((prev) =>
      prev.map((s) =>
        s.santri_id === targetSantri.santri_id
          ? {
              ...s,
              jilid_aktif: payload.jilid,
              hal_aktif: payload.halaman,
              baris_aktif: payload.baris,
              status_terakhir: payload.status_non_punitif,
              total_bintang_bulan: Math.max(0, s.total_bintang_bulan + starDelta),
            }
          : s
      )
    );

    if (payload.advanceQueue) {
      const nextSesi = advanceQueueAfterSetoran(activeSesi, targetSantri.santri_id);
      setSesiMap((prev) => ({ ...prev, [activeMajelis.majelis_id]: nextSesi }));
    }

    // Real Firestore write when authenticated as verified Ustadz
    if (firebaseUser && userProfile?.role === 'ustadz' && isOnline) {
      try {
        await setDoc(doc(db, 'setoran_iqra', docId), {
          majelis_id: newLog.majelis_id,
          santri_id: newLog.santri_id,
          wali_uid: newLog.wali_uid,
          tanggal_wita: newLog.tanggal_wita,
          sesi_ke: newLog.sesi_ke,
          presensi_5: newLog.presensi_5,
          jilid: newLog.jilid,
          halaman: newLog.halaman,
          baris: newLog.baris,
          status_non_punitif: newLog.status_non_punitif,
          bintang_adab: newLog.bintang_adab,
          catatan: newLog.catatan,
          client_updated_ms: newLog.client_updated_ms,
          versi_revisi: newLog.versi_revisi,
          server_ts: serverTimestamp(),
        });
        await updateDoc(doc(db, 'santri', targetSantri.santri_id), {
          jilid_aktif: payload.jilid,
          hal_aktif: payload.halaman,
          baris_aktif: payload.baris,
          status_terakhir: payload.status_non_punitif,
          total_bintang_bulan: Math.max(
            0,
            targetSantri.total_bintang_bulan + starDelta
          ),
          updated_at: serverTimestamp(),
        });
      } catch (err) {
        // Offline / rule check error surfaced cleanly without losing local cache
        console.warn('Firestore write queued locally:', err);
      }
    }

    triggerSyncFeedback();
    return newLog;
  };

  const handleSaveMateriProgres = (payload: {
    santri_id: string;
    materi_id: string;
    status_non_punitif: StatusNonPunitif;
  }) => {
    const s = santriList.find((x) => x.santri_id === payload.santri_id);
    if (!s) return;
    const docId = buildProgresMateriDocId(payload.santri_id, payload.materi_id);
    const entry: ProgresMateri = {
      doc_id: docId,
      majelis_id: s.majelis_id,
      santri_id: s.santri_id,
      wali_uid: s.wali_uid,
      materi_id: payload.materi_id,
      status_non_punitif: payload.status_non_punitif,
      tanggal_wita: wita.tanggalWita,
      catatan: 'Diperbarui saat sesi mengaji.',
    };
    setProgresMateri((prev) => {
      const idx = prev.findIndex((p) => p.doc_id === docId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = entry;
        return copy;
      }
      return [entry, ...prev];
    });
    triggerSyncFeedback();
  };

  const handleSaveSantri = (
    data: Omit<Santri, 'santri_id' | 'status_terakhir' | 'total_bintang_bulan'> & {
      santri_id?: string;
    }
  ) => {
    if (data.santri_id) {
      setSantriList((prev) =>
        prev.map((s) =>
          s.santri_id === data.santri_id ? { ...s, ...data } : s
        )
      );
    } else {
      const newId = `santri-${sanitizeId(data.panggilan_kios)}-${Date.now().toString(36).slice(-4)}`;
      const newSantri: Santri = {
        ...data,
        santri_id: newId,
        status_terakhir: 'Mulai Dikenalkan',
        total_bintang_bulan: 0,
      };
      setSantriList((prev) => [...prev, newSantri]);
      // Automatically place newly registered santri in Zona Misi Sunyi
      setSesiMap((prev) => ({
        ...prev,
        [activeMajelis.majelis_id]: {
          ...activeSesi,
          zona_misi: [...activeSesi.zona_misi, newId],
        },
      }));
    }
    triggerSyncFeedback();
  };

  const handleToggleArchiveSantri = (santriId: string, active: boolean) => {
    setSantriList((prev) =>
      prev.map((s) =>
        s.santri_id === santriId ? { ...s, status_aktif: active } : s
      )
    );
    if (!active) {
      setSesiMap((prev) => ({
        ...prev,
        [activeMajelis.majelis_id]: {
          ...activeSesi,
          zona_misi: activeSesi.zona_misi.filter((id) => id !== santriId),
          zona_siap: activeSesi.zona_siap.filter((id) => id !== santriId),
          zona_setor: activeSesi.zona_setor.filter((id) => id !== santriId),
        },
      }));
    }
    triggerSyncFeedback();
  };

  const handleAddMajelis = (data: {
    nama_majelis: string;
    nama_ustadz: string;
    klaster_fokus: KlasterJilid | 'Campuran';
    jadwal_rutin: string[];
  }) => {
    const id = `majelis-${sanitizeId(data.nama_majelis)}-${Date.now().toString(36).slice(-3)}`;
    const created: Majelis = {
      majelis_id: id,
      nama_majelis: data.nama_majelis,
      ustadz_uid: firebaseUser?.uid || 'demo-ustadz',
      nama_ustadz: data.nama_ustadz,
      klaster_fokus: data.klaster_fokus,
      jadwal_rutin: data.jadwal_rutin,
      status_aktif: true,
    };
    setMajelisList((prev) => [...prev, created]);
    setActiveMajelisId(id);
    triggerSyncFeedback();
  };

  const handleAddMateri = (data: {
    kategori: KategoriMateri;
    judul: string;
    target_klaster: KlasterJilid | 'Semua';
    urutan: number;
  }) => {
    const id = `mat-${sanitizeId(data.judul)}-${Date.now().toString(36).slice(-3)}`;
    setKatalogMateri((prev) => [
      ...prev,
      {
        materi_id: id,
        majelis_id: activeMajelis.majelis_id,
        ...data,
        aktif: true,
      },
    ]);
    triggerSyncFeedback();
  };

  const handleToggleMateriAktif = (materiId: string, aktif: boolean) => {
    setKatalogMateri((prev) =>
      prev.map((m) => (m.materi_id === materiId ? { ...m, aktif } : m))
    );
    triggerSyncFeedback();
  };

  const handleUpdateSettings = (next: TpqSettings) => {
    setSettings(next);
    triggerSyncFeedback();
  };

  // Show loading shimmer briefly while auth initializes
  if (!authReady && demoRole === null) {
    return (
      <div className="tpq-ambient-canvas flex min-h-screen items-center justify-center">
        <div className="glass-panel rounded-2xl px-8 py-6 text-center">
          <BrandLogo size="md" />
          <p className="mt-3 text-xs font-medium text-[#6E4D41]">
            Menyiapkan ruang e-TPQ HNI...
          </p>
        </div>
      </div>
    );
  }

  // Auth Entry Screen
  if (!effectiveRole) {
    return (
      <AuthScreen
        onGoogleLogin={handleGoogleLogin}
        onEnterDemo={handleEnterDemo}
        authLoading={authLoading}
        authError={authError}
      />
    );
  }

  // Full-Screen Mode Kios Masjid (100vw x 100vh)
  if (activeView === 'kios') {
    return (
      <KioskView
        majelis={activeMajelis}
        sesi={activeSesi}
        santriList={santriList}
        tanggalWita={wita.tanggalWita}
        jamWita={wita.jamWita}
        onExit={() => setActiveView('sesi')}
      />
    );
  }

  const navItems: {
    id: ActiveView;
    label: string;
    shortLabel: string;
    icon: typeof Home;
    ustadzOnly?: boolean;
  }[] =
    effectiveRole === 'orang_tua'
      ? [
          { id: 'portal', label: 'Portal Orang Tua', shortLabel: 'Ananda', icon: UserCheck },
          { id: 'laporan', label: 'Rekap PDF A4', shortLabel: 'PDF A4', icon: FileText },
        ]
      : [
          { id: 'beranda', label: 'Beranda', shortLabel: 'Beranda', icon: Home },
          { id: 'sesi', label: 'Antrean & Setoran', shortLabel: 'Antrean', icon: BookOpen },
          { id: 'santri', label: 'Data Santri', shortLabel: 'Santri', icon: Users },
          { id: 'majelis', label: 'Majelis & Materi', shortLabel: 'Majelis', icon: Calendar },
          { id: 'portal', label: 'Portal Orang Tua', shortLabel: 'Ortu', icon: UserCheck },
          { id: 'laporan', label: 'Rekap PDF A4', shortLabel: 'PDF A4', icon: FileText },
        ];

  const mobileNavItems =
    effectiveRole === 'orang_tua' ? navItems : navItems.slice(0, 5).map((item, idx) => (idx === 4 ? navItems[5] : item));

  return (
    <div className="tpq-ambient-canvas tpq-geo-pattern min-h-[100dvh]">
      <div className="flex min-h-[100dvh]">
        {/* Desktop Fixed Frosted Sidebar (> 1024px) */}
        <aside className="no-print glass-nav sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col justify-between border-r p-5 lg:flex">
          <div className="space-y-6">
            <BrandLogo size="md" />

            {effectiveRole === 'ustadz' && (
              <div>
                <label
                  htmlFor="sidebar-majelis"
                  className="mb-1.5 block text-[11px] font-semibold text-[#6E4D41]"
                >
                  Majelis Aktif
                </label>
                <select
                  id="sidebar-majelis"
                  value={activeMajelis.majelis_id}
                  onChange={(e) => setActiveMajelisId(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-[#C3B3A6]/55 bg-white/75 px-3 text-xs font-semibold text-[#2E201D] focus:border-[#C99A52] focus:outline-none"
                >
                  {majelisList.map((m) => (
                    <option key={m.majelis_id} value={m.majelis_id}>
                      {m.nama_majelis}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <nav aria-label="Navigasi Utama" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveView(item.id)}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-[#2E201D] text-[#F7F2E9] shadow-sm'
                        : 'text-[#6E4D41] hover:bg-[#F0E8DE]/80 hover:text-[#2E201D]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              {effectiveRole === 'ustadz' && (
                <button
                  type="button"
                  onClick={() => setActiveView('kios')}
                  className="mt-2 flex min-h-[42px] w-full items-center gap-3 rounded-xl border border-[#C99A52]/45 bg-[#C99A52]/12 px-3.5 py-2 text-sm font-semibold text-[#2E201D] transition hover:bg-[#C99A52]/25 whitespace-nowrap"
                >
                  <Monitor className="h-4 w-4 shrink-0 text-[#8A611C]" />
                  <span>Mode Kios Masjid</span>
                </button>
              )}
            </nav>
          </div>

          <div className="space-y-2 border-t border-[#C3B3A6]/40 pt-4">
            {isDemoMode && (
              <button
                type="button"
                onClick={() => {
                  const nextRole = effectiveRole === 'ustadz' ? 'orang_tua' : 'ustadz';
                  setDemoRole(nextRole);
                  setActiveView(nextRole === 'orang_tua' ? 'portal' : 'beranda');
                }}
                className="flex min-h-[38px] w-full items-center justify-center rounded-xl border border-[#C3B3A6]/55 bg-white/70 px-3 text-xs font-semibold text-[#2E201D] hover:bg-white"
              >
                Ganti ke {effectiveRole === 'ustadz' ? 'Portal Orang Tua' : 'Mode Ustadz'}
              </button>
            )}
            {!isInstalled && (
              <button
                type="button"
                onClick={() => setPwaModalOpen(true)}
                className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-[#C3B3A6]/55 bg-[#F0E8DE]/75 px-3 text-xs font-semibold text-[#2E201D] hover:bg-[#F0E8DE]"
              >
                <Download className="h-3.5 w-3.5" />
                Pasang Aplikasi (PWA)
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold text-[#6E4D41] hover:bg-[#F0E8DE]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </aside>

        {/* Tablet Compact Navigation Rail (640px–1024px) */}
        <aside className="no-print glass-nav sticky top-0 hidden h-[100dvh] w-[78px] shrink-0 flex-col items-center justify-between border-r py-4 sm:flex lg:hidden">
          <div className="flex flex-col items-center gap-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E201D] font-serif text-xs font-bold text-[#C99A52]">
              HNI
            </div>
            <nav aria-label="Navigasi Tablet" className="flex flex-col items-center gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveView(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    className={`flex h-12 w-14 flex-col items-center justify-center gap-0.5 rounded-xl transition ${
                      active
                        ? 'bg-[#2E201D] text-[#F7F2E9]'
                        : 'text-[#6E4D41] hover:bg-[#F0E8DE]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-[10px] font-semibold">{item.shortLabel}</span>
                  </button>
                );
              })}
              {effectiveRole === 'ustadz' && (
                <button
                  type="button"
                  onClick={() => setActiveView('kios')}
                  title="Mode Kios"
                  aria-label="Mode Kios"
                  className="mt-1 flex h-12 w-14 flex-col items-center justify-center gap-0.5 rounded-xl border border-[#C99A52]/45 bg-[#C99A52]/14 text-[#2E201D]"
                >
                  <Monitor className="h-4 w-4 text-[#8A611C]" />
                  <span className="text-[10px] font-semibold">Kios</span>
                </button>
              )}
            </nav>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6E4D41] hover:bg-[#F0E8DE]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </aside>

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Context Bar (compact 52px on mobile) */}
          <header className="no-print glass-nav sticky top-0 z-30 flex h-[54px] items-center justify-between gap-3 border-b px-4 sm:h-16 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="sm:hidden">
                <BrandLogo size="sm" />
              </div>
              <div className="hidden min-w-0 sm:block">
                <div className="truncate text-sm font-semibold text-[#2E201D]">
                  {effectiveRole === 'orang_tua'
                    ? 'Portal Wali Santri'
                    : activeMajelis.nama_majelis}
                </div>
                <div className="font-mono text-[11px] tabular-nums text-[#6E4D41]">
                  {wita.tanggalWita} · {wita.jamWita} WITA
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SyncStatusBadge
                syncState={syncState}
                pendingCount={pendingCount}
                isDemoMode={isDemoMode}
                onSyncNow={triggerSyncFeedback}
              />
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => setPwaModalOpen(true)}
                  aria-label="Panduan instal aplikasi PWA"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C3B3A6]/55 bg-white/75 text-[#2E201D] hover:bg-white lg:hidden"
                >
                  <Download className="h-4 w-4" />
                </button>
              )}
              {effectiveRole === 'ustadz' && (
                <button
                  type="button"
                  onClick={() => setActiveView('kios')}
                  aria-label="Buka Mode Kios"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C99A52]/45 bg-[#C99A52]/15 text-[#2E201D] sm:hidden"
                >
                  <Monitor className="h-4 w-4 text-[#8A611C]" />
                </button>
              )}
            </div>
          </header>

          {/* Main View Canvas */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-20 sm:px-6 sm:pt-6 sm:pb-8">
            {activeView === 'beranda' && (
              <DashboardHome
                majelis={activeMajelis}
                santriList={santriList}
                sesi={activeSesi}
                setoranList={setoranList}
                tanggalWita={wita.tanggalWita}
                jamWita={wita.jamWita}
                onNavigate={setActiveView}
                onToggleSiklus={handleToggleSiklus}
              />
            )}

            {activeView === 'sesi' && (
              <SessionQueueView
                santriList={santriList}
                sesi={activeSesi}
                katalogMateri={katalogMateri}
                progresMateri={progresMateri}
                presetCatatan={settings.preset_catatan}
                tanggalWita={wita.tanggalWita}
                onMoveZone={handleMoveZone}
                onSaveSetoran={handleSaveSetoran}
                onSaveMateriProgres={handleSaveMateriProgres}
                onOpenKios={() => setActiveView('kios')}
              />
            )}

            {activeView === 'santri' && (
              <SantriManagerView
                majelis={activeMajelis}
                santriList={santriList}
                onSaveSantri={handleSaveSantri}
                onToggleArchive={handleToggleArchiveSantri}
              />
            )}

            {activeView === 'majelis' && (
              <MajelisMateriView
                initialTab="majelis"
                majelisList={majelisList}
                activeMajelisId={activeMajelis.majelis_id}
                katalogMateri={katalogMateri}
                settings={settings}
                onSelectMajelis={setActiveMajelisId}
                onAddMajelis={handleAddMajelis}
                onAddMateri={handleAddMateri}
                onToggleMateriAktif={handleToggleMateriAktif}
                onUpdateSettings={handleUpdateSettings}
              />
            )}

            {activeView === 'portal' && (
              <ParentPortalView
                santriList={santriList}
                majelisList={majelisList}
                setoranList={setoranList}
                katalogMateri={katalogMateri}
                progresMateri={progresMateri}
                periode={wita.periode}
                onOpenReportForSantri={(santriId) => {
                  setReportSantriId(santriId);
                  setActiveView('laporan');
                }}
              />
            )}

            {activeView === 'laporan' && (
              <ReportPDFView
                settings={settings}
                majelis={activeMajelis}
                santriList={santriList}
                setoranList={setoranList}
                katalogMateri={katalogMateri}
                progresMateri={progresMateri}
                defaultPeriode={wita.periode}
                initialSantriId={reportSantriId}
              />
            )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (< 640px, 60px height to respect 15% sticky cap) */}
      <nav
        aria-label="Navigasi Bawah"
        className="no-print glass-nav fixed bottom-0 left-0 right-0 z-40 grid h-[60px] items-center border-t pb-safe sm:hidden"
        style={{
          gridTemplateColumns: `repeat(${mobileNavItems.length}, minmax(0, 1fr))`,
        }}
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition ${
                active ? 'text-[#2E201D]' : 'text-[#987B6D]'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-[#3E6B48]' : ''}`} />
              <span className="text-[10px] font-semibold tracking-tight">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      <PWAInstallModal open={pwaModalOpen} onClose={() => setPwaModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
