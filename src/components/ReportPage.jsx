import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Lock,
  LogIn,
  Pencil,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { canManageReport } from '../utils/reportHelpers';
import ReportForm from './ReportForm';
import StatusState from './StatusState';

/**
 * Dedicated page view for creating a new flood report (Page 2)
 * or editing an existing flood report (Edit Page).
 */
export default function ReportPage({
  mode = 'create',
  initialReport = null,
  isLoadingReport = false,
  onBack = () => {},
  onSuccess = () => {},
  userLocation = null,
  currentUser = null,
  isAdmin = false,
  isAuthReady = true,
  isLoggingIn = false,
  authError = '',
  onLogin = () => {},
}) {
  const isEditMode = mode === 'edit';
  const canEditTarget = canManageReport(initialReport, currentUser, isAdmin);

  return (
    <section
      aria-labelledby="report-page-title"
      className="animate-fade-up mx-auto w-full max-w-3xl space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="hidden min-h-[44px] items-center gap-2 rounded-[20px] border-[1.5px] border-[#6D89A6] bg-[#E6DED4] px-4 py-2 text-[0.875rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/40 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#C8D9E6] sm:inline-flex"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Peta</span>
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] px-3.5 py-1.5 text-[0.75rem] font-medium text-[#263C59]">
          {isEditMode ? (
            <>
              <Pencil className="h-3.5 w-3.5 text-[#263C59]" aria-hidden="true" />
              <span>Halaman 3 • Edit Laporan Banjir</span>
            </>
          ) : (
            <>
              <ShieldCheck
                className="h-3.5 w-3.5 text-[#469A72]"
                aria-hidden="true"
              />
              <span>Halaman 2 • Lapor Titik Banjir</span>
            </>
          )}
        </span>
      </div>

      <div className="overflow-hidden rounded-[20px] border border-[#263C59]/18 bg-[#E6DED4] shadow-[0_2px_12px_rgba(17,24,39,0.06)]">
        <div className="border-b border-[#263C59]/12 bg-[#263C59] px-4 py-4 text-[#C8D9E6] sm:px-6 sm:py-5">
          <p className="text-[0.75rem] font-medium uppercase tracking-widest text-[#AFC3D4]">
            {isEditMode
              ? 'Perbarui Data Lapangan'
              : 'Kontribusi Warga Lapangan'}
          </p>
          <h1
            id="report-page-title"
            className="mt-1 text-[1.75rem] font-bold leading-tight tracking-tight text-[#E6DED4] md:text-[2rem]"
          >
            {isEditMode ? 'Edit Laporan Banjir' : 'Lapor Titik Banjir Baru'}
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-[0.925rem] text-[#C8D9E6]/90">
            {isEditMode
              ? 'Perbarui patokan lokasi, ketinggian air, titik koordinat, atau foto kondisi genangan terkini.'
              : 'Lengkapi patokan lokasi, ketinggian air, dan titik koordinat agar pengendara lain dapat memilih jalur aman.'}
          </p>
        </div>

        <div className="p-4 sm:p-7">
          {!isAuthReady ? (
            <StatusState
              type="loading"
              message="Memeriksa status login akun Google..."
            />
          ) : !currentUser ? (
            <div className="flex flex-col items-center justify-center rounded-[20px] border border-[#263C59]/18 bg-[#C8D9E6]/35 p-7 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-[20px] border border-[#263C59]/20 bg-[#E6DED4] text-[#263C59]">
                <Lock className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-[1.125rem] font-semibold text-[#111827]">
                Login Google Diperlukan
              </h2>
              <p className="mt-1.5 max-w-[46ch] text-[0.875rem] leading-relaxed text-[#263C59]">
                {isEditMode
                  ? 'Silakan masuk menggunakan akun Google Anda terlebih dahulu untuk mengedit laporan banjir.'
                  : 'Silakan masuk menggunakan akun Google Anda terlebih dahulu sebelum mengirim laporan titik banjir baru.'}
              </p>

              {authError ? (
                <p
                  role="alert"
                  className="mt-3 rounded-[16px] border border-[#C24E4A]/45 bg-[#C24E4A]/12 px-4 py-2 text-[0.8rem] font-medium text-[#7B2825]"
                >
                  {authError}
                </p>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onLogin}
                  disabled={isLoggingIn}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[20px] bg-[#263C59] px-5 py-2.5 text-[0.875rem] font-semibold text-[#E6DED4] transition duration-200 hover:bg-[#1e3048] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-wait disabled:opacity-70"
                >
                  {isLoggingIn ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {isLoggingIn ? 'Menghubungkan...' : 'Masuk Google'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[20px] border-[1.5px] border-[#6D89A6] bg-[#E6DED4] px-5 py-2.5 text-[0.875rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/40 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Kembali ke Halaman 1</span>
                </button>
              </div>
            </div>
          ) : isEditMode && isLoadingReport ? (
            <StatusState
              type="loading"
              message="Memuat data laporan yang akan diedit..."
            />
          ) : isEditMode && !initialReport ? (
            <div className="flex flex-col items-center justify-center rounded-[20px] border border-[#C24E4A]/40 bg-[#C24E4A]/10 p-7 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-[20px] border border-[#C24E4A]/35 bg-[#C24E4A]/18 text-[#7B2825]">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-[1.125rem] font-semibold text-[#111827]">
                Laporan Tidak Ditemukan
              </h2>
              <p className="mt-1.5 max-w-[42ch] text-[0.875rem] leading-relaxed text-[#263C59]">
                Laporan banjir yang ingin Anda edit mungkin sudah dihapus atau melewati batas waktu aktif 5 jam.
              </p>
              <button
                type="button"
                onClick={onBack}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[20px] bg-[#263C59] px-5 py-2.5 text-[0.875rem] font-semibold text-[#E6DED4] transition duration-200 hover:bg-[#1e3048]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Halaman 1</span>
              </button>
            </div>
          ) : isEditMode && !canEditTarget ? (
            <div className="flex flex-col items-center justify-center rounded-[20px] border border-[#C24E4A]/40 bg-[#C24E4A]/10 p-7 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-[20px] border border-[#C24E4A]/35 bg-[#C24E4A]/18 text-[#7B2825]">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-[1.125rem] font-semibold text-[#111827]">
                Akses Edit Ditolak
              </h2>
              <p className="mt-1.5 max-w-[46ch] text-[0.875rem] leading-relaxed text-[#263C59]">
                Hanya pemilik laporan asli atau Admin yang dapat mengedit laporan banjir ini.
              </p>
              <button
                type="button"
                onClick={onBack}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[20px] bg-[#263C59] px-5 py-2.5 text-[0.875rem] font-semibold text-[#E6DED4] transition duration-200 hover:bg-[#1e3048]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Halaman 1</span>
              </button>
            </div>
          ) : (
            <ReportForm
              initialReport={isEditMode ? initialReport : null}
              cancelLabel="Kembali ke Peta"
              onCancel={onBack}
              onSuccess={onSuccess}
              initialUserLocation={userLocation}
              currentUser={currentUser}
              isAdmin={isAdmin}
            />
          )}
        </div>
      </div>
    </section>
  );
}
