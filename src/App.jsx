import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  AlertTriangle,
  MapPin,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import FloodMap from './components/FloodMap';
import ImagePreviewModal from './components/ImagePreviewModal';
import Navbar from './components/Navbar';
import ReportList from './components/ReportList';
import ReportPage from './components/ReportPage';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
} from './services/firebase';
import {
  deleteReport,
  fetchReports,
  purgeExpiredReports,
} from './services/reportService';
import { canManageReport, isReportExpired } from './utils/reportHelpers';

const EXPIRATION_CHECK_INTERVAL_MS = 30 * 1000;
const ADMIN_EMAILS = (import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

function isAdminEmail(email) {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

function parseRouteFromHash() {
  if (typeof window === 'undefined') {
    return { page: 'map', editId: null };
  }

  const hash = window.location.hash || '';
  if (hash === '#/lapor') {
    return { page: 'report', editId: null };
  }

  if (hash.startsWith('#/edit/')) {
    const rawId = hash.slice('#/edit/'.length);
    const editId = decodeURIComponent(rawId).trim();
    if (editId) {
      return { page: 'edit', editId };
    }
  }

  return { page: 'map', editId: null };
}

export default function App() {
  const [route, setRoute] = useState(parseRouteFromHash);
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [selectedReport, setSelectedReport] = useState(null);
  const [editingReport, setEditingReport] = useState(null);
  const [previewingReport, setPreviewingReport] = useState(null);
  const [deletingReportId, setDeletingReportId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [userLocation, setUserLocation] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle');
  const [user, setUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(!isFirebaseConfigured);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const mapSectionRef = useRef(null);
  const currentPage = route.page;
  const isAdmin = useMemo(() => isAdminEmail(user?.email), [user]);

  const navigateTo = useCallback((page, targetReport = null) => {
    if (page === 'edit' && targetReport?.id) {
      setEditingReport(targetReport);
      setRoute({ page: 'edit', editId: targetReport.id });

      if (typeof window !== 'undefined') {
        const targetHash = `#/edit/${encodeURIComponent(targetReport.id)}`;
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const targetPage = page === 'report' ? 'report' : 'map';
    setEditingReport(null);
    setRoute({ page: targetPage, editId: null });

    if (typeof window !== 'undefined') {
      const targetHash = targetPage === 'report' ? '#/lapor' : '#/';
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleHashChange = () => {
      const nextRoute = parseRouteFromHash();
      setRoute(nextRoute);
      if (nextRoute.page !== 'edit') {
        setEditingReport(null);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setIsAuthReady(true);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setActionError('Konfigurasi Firebase belum diisi (.env.local).');
      return null;
    }

    setIsLoggingIn(true);
    setActionError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setUser(result.user);
      return result.user;
    } catch (err) {
      if (
        err?.code !== 'auth/popup-closed-by-user' &&
        err?.code !== 'auth/cancelled-popup-request'
      ) {
        setActionError(err?.message || 'Gagal masuk menggunakan akun Google.');
      }
      return null;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setUser(null);
      return;
    }

    setActionError('');
    try {
      await signOut(auth);
      setUser(null);
      if (currentPage === 'report' || currentPage === 'edit') {
        navigateTo('map');
      }
    } catch (err) {
      setActionError(err?.message || 'Gagal keluar dari akun.');
    }
  }, [currentPage, navigateTo]);

  const handleOpenReport = useCallback(async () => {
    if (!user) {
      const signedInUser = await loginWithGoogle();
      if (!signedInUser) {
        setActionError(
          (prev) =>
            prev ||
            'Silakan masuk dengan Google terlebih dahulu untuk melapor banjir.'
        );
        return;
      }
    }

    setActionError('');
    navigateTo('report');
  }, [user, loginWithGoogle, navigateTo]);

  const handleEditReport = useCallback(
    async (report) => {
      if (!report?.id) return;

      let activeUser = user;
      if (!activeUser) {
        activeUser = await loginWithGoogle();
        if (!activeUser) {
          setActionError(
            (prev) =>
              prev ||
              'Silakan masuk dengan Google terlebih dahulu untuk mengedit laporan.'
          );
          return;
        }
      }

      const activeIsAdmin = isAdminEmail(activeUser?.email);
      if (!canManageReport(report, activeUser, activeIsAdmin)) {
        setActionError(
          'Anda tidak memiliki izin untuk mengedit laporan ini.'
        );
        return;
      }

      setActionError('');
      navigateTo('edit', report);
    },
    [user, loginWithGoogle, navigateTo]
  );

  const requestUserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('error');
      return;
    }

    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGpsStatus('ready');
      },
      () => {
        setGpsStatus('error');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, []);

  const loadReports = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setReports([]);
      setError('');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const data = await fetchReports();
      setReports(data);
    } catch (err) {
      setError(
        err?.message || 'Gagal memuat laporan banjir dari layanan Firestore.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
    requestUserLocation();
  }, [loadReports, requestUserLocation]);

  // Periodically update clock and automatically purge reports older than 5 hours
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, EXPIRATION_CHECK_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (reports.length === 0) return;

    const hasExpired = reports.some((item) => isReportExpired(item, nowMs));
    if (!hasExpired) return;

    let cancelled = false;

    const cleanupExpired = async () => {
      if (!isFirebaseConfigured) {
        setReports((prev) => prev.filter((item) => !isReportExpired(item, nowMs)));
        return;
      }

      const { activeReports, expiredIds } = await purgeExpiredReports(
        reports,
        nowMs
      );
      if (cancelled) return;

      setReports(activeReports);
      if (selectedReport?.id && expiredIds.includes(selectedReport.id)) {
        setSelectedReport(null);
      }
      if (editingReport?.id && expiredIds.includes(editingReport.id)) {
        setEditingReport(null);
      }
      if (previewingReport?.id && expiredIds.includes(previewingReport.id)) {
        setPreviewingReport(null);
      }
    };

    cleanupExpired();
    return () => {
      cancelled = true;
    };
  }, [reports, nowMs, selectedReport, editingReport, previewingReport]);

  const resolvedEditReport = useMemo(() => {
    if (route.page !== 'edit' || !route.editId) {
      return null;
    }

    const fromList = reports.find((item) => item.id === route.editId);
    if (fromList) {
      return fromList;
    }

    if (isLoading && editingReport?.id === route.editId) {
      return editingReport;
    }

    return null;
  }, [route, reports, isLoading, editingReport]);

  const handleReportSuccess = useCallback(
    async (createdReport) => {
      setSelectedLevel('all');
      setActionError('');
      await loadReports();
      if (createdReport) {
        setSelectedReport(createdReport);
      }
      navigateTo('map');
    },
    [loadReports, navigateTo]
  );

  const handleEditSuccess = useCallback(
    async (updatedReport) => {
      setActionError('');
      await loadReports();
      if (updatedReport?.id) {
        setSelectedReport((prev) =>
          prev?.id === updatedReport.id ? { ...prev, ...updatedReport } : updatedReport
        );
      }
      navigateTo('map');
    },
    [loadReports, navigateTo]
  );

  const handleDeleteReport = useCallback(
    async (report) => {
      if (!report?.id) return;
      if (!isFirebaseConfigured) {
        setActionError('Konfigurasi Firebase belum diisi (.env.local).');
        return;
      }
      if (!user) {
        setActionError(
          'Silakan masuk dengan Google terlebih dahulu untuk menghapus laporan.'
        );
        return;
      }
      if (!canManageReport(report, user, isAdmin)) {
        setActionError(
          'Anda tidak memiliki izin untuk menghapus laporan ini.'
        );
        return;
      }

      setDeletingReportId(report.id);
      setActionError('');

      try {
        await deleteReport(report.id);
        setReports((prev) => prev.filter((item) => item.id !== report.id));
        if (selectedReport?.id === report.id) {
          setSelectedReport(null);
        }
        if (editingReport?.id === report.id) {
          setEditingReport(null);
        }
        if (previewingReport?.id === report.id) {
          setPreviewingReport(null);
        }
      } catch (err) {
        setActionError(
          err?.message || 'Gagal menghapus laporan banjir dari Firestore.'
        );
      } finally {
        setDeletingReportId(null);
      }
    },
    [user, isAdmin, selectedReport, editingReport, previewingReport]
  );

  const handleSelectReport = useCallback((report) => {
    setSelectedReport(report);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      mapSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, []);

  const filterCounts = useMemo(() => {
    return reports.reduce(
      (acc, item) => {
        acc.all += 1;
        if (item.waterLevel && acc[item.waterLevel] !== undefined) {
          acc[item.waterLevel] += 1;
        }
        return acc;
      },
      {
        all: 0,
        semata_kaki: 0,
        selutut: 0,
        tidak_bisa_lewat: 0,
      }
    );
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (selectedLevel === 'all') {
      return reports;
    }
    return reports.filter((report) => report.waterLevel === selectedLevel);
  }, [reports, selectedLevel]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#C8D9E6] text-[#111827]">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigateTo}
        activeFilter={selectedLevel}
        onFilterChange={setSelectedLevel}
        onOpenReportModal={handleOpenReport}
        counts={filterCounts}
        currentUser={user}
        isAdmin={isAdmin}
        isLoggingIn={isLoggingIn}
        onLogin={loginWithGoogle}
        onLogout={logout}
      />

      <main
        className={`mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pt-6 sm:px-6 md:pb-6 ${
          currentPage === 'map' ? 'pb-24' : 'pb-10'
        }`}
      >
        {!isFirebaseConfigured ? (
          <div className="mb-5 flex items-start gap-3 rounded-[20px] border border-[#6D89A6]/40 bg-[#E6DED4] p-4 text-[0.875rem] text-[#263C59] shadow-[0_2px_12px_rgba(17,24,39,0.06)]">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#6D89A6]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#111827]">
                Konfigurasi Firebase belum diisi
              </p>
              <p className="mt-0.5">
                Salin <code className="font-mono">.env.example</code> menjadi{' '}
                <code className="font-mono">.env.local</code> dan lengkapi variabel{' '}
                <code className="font-mono">VITE_FIREBASE_*</code> untuk terhubung ke Firestore.
              </p>
            </div>
          </div>
        ) : null}

        {currentPage === 'report' ? (
          /* Halaman 2: Form Lapor Titik Banjir Baru */
          <ReportPage
            mode="create"
            onBack={() => navigateTo('map')}
            onSuccess={handleReportSuccess}
            userLocation={userLocation}
            currentUser={user}
            isAdmin={isAdmin}
            isAuthReady={isAuthReady}
            isLoggingIn={isLoggingIn}
            authError={actionError}
            onLogin={loginWithGoogle}
          />
        ) : currentPage === 'edit' ? (
          /* Halaman 3: Halaman Edit Laporan Banjir */
          <ReportPage
            mode="edit"
            initialReport={resolvedEditReport}
            isLoadingReport={isLoading && !resolvedEditReport}
            onBack={() => navigateTo('map')}
            onSuccess={handleEditSuccess}
            userLocation={userLocation}
            currentUser={user}
            isAdmin={isAdmin}
            isAuthReady={isAuthReady}
            isLoggingIn={isLoggingIn}
            authError={actionError}
            onLogin={loginWithGoogle}
          />
        ) : (
          /* Halaman 1: Peta Default Lokasi GPS + Daftar Laporan Terkini */
          <>
            <section className="animate-fade-up mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div className="max-w-[72ch]">
                <p className="text-[0.75rem] font-medium uppercase tracking-widest text-[#263C59]">
                  Peta Banjir &amp; Genangan Real-Time
                </p>
                <h1 className="mt-1 text-[1.75rem] font-bold leading-tight tracking-tight text-[#111827] md:text-[2.25rem]">
                  Pantau Kondisi Jalan Sebelum Melintas
                </h1>
                <p className="mt-1.5 text-[0.95rem] text-[#263C59] md:text-[1rem]">
                  Informasi titik genangan dan ketinggian air yang dihimpun langsung dari warga. Laporan otomatis terhapus setelah 5 jam.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 self-start rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] px-4 py-2.5 text-[0.875rem] font-medium text-[#263C59] shadow-[0_2px_12px_rgba(17,24,39,0.06)]">
                <MapPin className="h-4 w-4 text-[#6D89A6]" aria-hidden="true" />
                <span>Ditampilkan:</span>
                <span className="font-mono font-semibold text-[#111827]">
                  {filteredReports.length}
                </span>
              </div>
            </section>

            {/* Responsive layout: Mobile = map top + list bottom; Desktop (>= 768px) = split-screen left scrollable list + right full map */}
            <div className="grid grid-cols-1 gap-5 md:h-[calc(100dvh-13.5rem)] md:min-h-[540px] md:grid-cols-[minmax(330px,0.92fr)_1.45fr] lg:grid-cols-[420px_1fr]">
              {/* Interactive Map (Top on mobile, Right full panel on desktop) */}
              <section
                ref={mapSectionRef}
                aria-label="Peta interaktif titik banjir"
                className="animate-fade-up order-1 md:order-2 md:h-full md:min-h-0"
              >
                <FloodMap
                  reports={filteredReports}
                  selectedReport={selectedReport}
                  onSelectReport={setSelectedReport}
                  userLocation={userLocation}
                  gpsStatus={gpsStatus}
                  onRequestGps={requestUserLocation}
                />
              </section>

              {/* Scrollable Report List Panel (Bottom on mobile, Left scrollable panel on desktop) */}
              <section
                aria-label="Daftar laporan banjir terkini"
                className="animate-fade-up order-2 flex flex-col rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] p-3.5 shadow-[0_2px_12px_rgba(17,24,39,0.06)] sm:p-5 md:order-1 md:h-full md:min-h-0"
              >
                <div className="mb-4 flex shrink-0 items-center justify-between gap-3 border-b border-[#263C59]/10 pb-3">
                  <div>
                    <h2 className="text-[1.35rem] font-semibold text-[#111827] md:text-[1.5rem]">
                      Laporan Terkini
                    </h2>
                    <p className="text-[0.725rem] text-[#6D89A6]">
                      Terhapus otomatis dalam 5 jam jika tidak dihapus manual
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadReports}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[20px] border-[1.5px] border-[#6D89A6] px-3.5 py-2 text-[0.775rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/30 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Muat Ulang</span>
                  </button>
                </div>

                {actionError ? (
                  <div
                    role="alert"
                    className="mb-3 flex items-center justify-between gap-2 rounded-[16px] border border-[#C24E4A]/45 bg-[#C24E4A]/12 py-1.5 pr-1.5 pl-3.5 text-[0.8rem] text-[#7B2825]"
                  >
                    <span>{actionError}</span>
                    <button
                      type="button"
                      aria-label="Tutup pesan error"
                      onClick={() => setActionError('')}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#7B2825] hover:bg-[#C24E4A]/15"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}

                <div className="flex min-h-0 flex-1 flex-col">
                  <ReportList
                    reports={filteredReports}
                    isLoading={isLoading}
                    error={error}
                    onRetry={
                      error || reports.length === 0
                        ? loadReports
                        : () => setSelectedLevel('all')
                    }
                    onSelectReport={handleSelectReport}
                    onEditReport={handleEditReport}
                    onDeleteReport={handleDeleteReport}
                    onPreviewPhoto={setPreviewingReport}
                    deletingReportId={deletingReportId}
                    nowMs={nowMs}
                    selectedReport={selectedReport}
                    currentUser={user}
                    isAdmin={isAdmin}
                    emptyMessage={
                      reports.length === 0
                        ? 'Belum ada laporan genangan pada kategori ini. Saat laporan dari warga masuk, titik lokasi akan tampil di peta.'
                        : 'Belum ada laporan genangan pada kategori ini. Coba pilih filter lainnya atau muat ulang data.'
                    }
                  />
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      {/* Mobile Floating Action Button (+ Lapor -> Halaman 2) */}
      {currentPage === 'map' ? (
        <button
          type="button"
          onClick={handleOpenReport}
          aria-label="Buka halaman lapor titik banjir baru"
          className="fixed right-5 bottom-5 z-[200] inline-flex items-center gap-2 rounded-[20px] bg-[#263C59] px-5 py-3.5 text-[0.9rem] font-semibold text-[#E6DED4] shadow-[0_8px_24px_rgba(17,24,39,0.28)] ring-2 ring-[#E6DED4]/80 transition duration-200 ease-out hover:bg-[#1e3048] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#C8D9E6] md:hidden"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Lapor</span>
        </button>
      ) : null}

      <ImagePreviewModal
        report={previewingReport}
        onClose={() => setPreviewingReport(null)}
        onFocusMap={handleSelectReport}
      />
    </div>
  );
}
