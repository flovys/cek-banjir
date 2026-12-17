import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Droplets,
  MapPin,
  RefreshCw,
  X,
} from 'lucide-react';
import FloodMap from './components/FloodMap';
import Navbar from './components/Navbar';
import StatusState from './components/StatusState';
import { getWaterLevelMeta } from './constants/waterLevels';
import { isFirebaseConfigured } from './services/firebase';
import { fetchReports } from './services/reportService';

export default function App() {
  const [reports, setReports] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setReports([]);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await fetchReports();
      setReports(data);
    } catch (err) {
      setError(
        err?.message || 'Gagal memuat laporan banjir dari layanan Firestore.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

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
    if (activeFilter === 'all') {
      return reports;
    }
    return reports.filter((report) => report.waterLevel === activeFilter);
  }, [reports, activeFilter]);

  return (
    <div className="min-h-[100dvh] bg-[#C8D9E6] text-[#111827]">
      <Navbar
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        onOpenReportModal={() => setIsReportModalOpen(true)}
        counts={filterCounts}
      />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <section className="animate-fade-up mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[72ch]">
            <p className="text-[0.75rem] font-medium uppercase tracking-widest text-[#263C59]">
              Peta Banjir &amp; Genangan Real-Time
            </p>
            <h1 className="mt-1 text-[2.25rem] font-bold leading-tight tracking-tight text-[#111827]">
              Pantau Kondisi Jalan Sebelum Melintas
            </h1>
            <p className="mt-2 text-[1rem] text-[#263C59]">
              Informasi titik genangan dan ketinggian air yang dihimpun langsung dari warga di lapangan.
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

        {!isFirebaseConfigured ? (
          <div className="mb-6 flex items-start gap-3 rounded-[20px] border border-[#6D89A6]/40 bg-[#E6DED4] p-4 text-[0.875rem] text-[#263C59] shadow-[0_2px_12px_rgba(17,24,39,0.06)]">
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
                <code className="font-mono">.env</code> dan lengkapi variabel{' '}
                <code className="font-mono">VITE_FIREBASE_*</code> untuk terhubung ke Firestore.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="animate-fade-up">
            <FloodMap reports={filteredReports} />
          </section>

          <section className="animate-fade-up flex flex-col rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] p-6 shadow-[0_2px_12px_rgba(17,24,39,0.06)]">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#263C59]/10 pb-3">
              <h2 className="text-[1.5rem] font-semibold text-[#111827]">
                Laporan Terkini
              </h2>
              <button
                type="button"
                onClick={loadReports}
                className="inline-flex items-center gap-1.5 rounded-[20px] border-[1.5px] border-[#6D89A6] px-3 py-1.5 text-[0.75rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/30"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Muat Ulang
              </button>
            </div>

            {loading ? (
              <StatusState type="loading" />
            ) : error ? (
              <StatusState
                type="error"
                message={error}
                onRetry={loadReports}
              />
            ) : filteredReports.length === 0 ? (
              <StatusState
                type="empty"
                message={
                  reports.length === 0
                    ? 'Belum ada laporan genangan pada kategori ini. Saat laporan dari warga masuk, titik lokasi akan tampil di peta.'
                    : 'Belum ada laporan genangan pada kategori ini. Coba pilih filter lainnya atau muat ulang data.'
                }
                onRetry={
                  reports.length === 0
                    ? loadReports
                    : () => setActiveFilter('all')
                }
              />
            ) : (
              <ul className="space-y-3 overflow-y-auto pr-1">
                {filteredReports.map((report) => {
                  const levelMeta = getWaterLevelMeta(report.waterLevel);
                  return (
                    <li
                      key={report.id}
                      className="rounded-[20px] border border-[#263C59]/12 bg-[#C8D9E6]/45 p-4 transition duration-200 hover:bg-[#C8D9E6]/75"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-[1rem] font-semibold text-[#111827]">
                          {report.locationName}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-[20px] border px-2.5 py-0.5 text-[0.75rem] font-medium ${levelMeta.badgeClass}`}
                        >
                          <Droplets className="h-3 w-3" aria-hidden="true" />
                          {levelMeta.label}
                        </span>
                      </div>

                      {report.description ? (
                        <p className="mt-2 text-[0.875rem] text-[#263C59]">
                          {report.description}
                        </p>
                      ) : null}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-[#6D89A6]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {report.timestampText || 'Baru saja'}
                        </span>
                        <span className="font-mono">
                          {Number(report.lat).toFixed(4)},{' '}
                          {Number(report.lng).toFixed(4)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>

      {isReportModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          className="fixed inset-0 z-[300] flex items-center justify-center bg-[#111827]/55 p-4 backdrop-blur-[2px]"
        >
          <div className="animate-fade-up w-full max-w-md rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] p-6 shadow-[0_12px_32px_rgba(17,24,39,0.2)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[0.75rem] font-medium uppercase tracking-wider text-[#6D89A6]">
                  Laporan Baru
                </p>
                <h2
                  id="report-modal-title"
                  className="mt-0.5 text-[1.5rem] font-semibold text-[#111827]"
                >
                  Lapor Titik Banjir
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup modal"
                onClick={() => setIsReportModalOpen(false)}
                className="rounded-[20px] border border-[#6D89A6]/35 p-2 text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/40"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 text-[0.95rem] text-[#263C59]">
              Formulir pengiriman laporan baru siap dihubungkan ke modal laporan pada tahap berikutnya.
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="rounded-[20px] bg-[#263C59] px-5 py-2.5 text-[0.875rem] font-semibold text-[#C8D9E6] transition duration-200 hover:bg-[#1e3048] active:-translate-y-[1px]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
