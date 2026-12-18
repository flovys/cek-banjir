import { AlertTriangle, RefreshCw, ShieldCheck, Sun, Waves } from 'lucide-react';

export default function StatusState({ type = 'loading', message, onRetry }) {
  if (type === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="space-y-4 rounded-[20px] border border-[#263C59]/12 bg-[#C8D9E6]/25 p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[20px] bg-[#AFC3D4]/55 text-[#263C59]">
            <Waves className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="text-[0.875rem] font-medium text-[#263C59]">
            {message || 'Memuat data titik genangan terkini...'}
          </p>
        </div>

        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="rounded-[20px] border border-[#263C59]/10 bg-[#E6DED4]/70 p-4 shadow-[0_2px_12px_rgba(17,24,39,0.04)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="skeleton-shimmer h-4 w-1/2 rounded-[20px]" />
                <div className="skeleton-shimmer h-5 w-24 rounded-[20px]" />
              </div>
              <div className="skeleton-shimmer mt-3 h-3 w-5/6 rounded-[20px]" />
              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="skeleton-shimmer h-3 w-24 rounded-[20px]" />
                <div className="skeleton-shimmer h-3 w-28 rounded-[20px]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'error') {
    return (
      <div
        role="alert"
        className="animate-fade-up flex flex-col items-center justify-center rounded-[20px] border border-[#C24E4A]/40 bg-[#C24E4A]/12 p-7 text-center shadow-[0_2px_12px_rgba(17,24,39,0.06)]"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-[20px] border border-[#C24E4A]/35 bg-[#C24E4A]/18 text-[#7B2825]">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>

        <h3 className="mt-4 text-[1.125rem] font-semibold text-[#111827]">
          Gagal Memuat Data Genangan
        </h3>

        <p className="mt-1.5 max-w-[42ch] text-[0.875rem] leading-relaxed text-[#263C59]">
          {message ||
            'Terjadi kendala saat mengambil data titik genangan terkini. Silakan muat ulang untuk mencoba kembali.'}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[20px] bg-[#263C59] px-5 py-2.5 text-[0.875rem] font-semibold text-[#C8D9E6] transition duration-200 ease-out hover:bg-[#1e3048] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Muat Ulang Data</span>
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-up flex flex-1 flex-col items-center justify-center rounded-[20px] border border-dashed border-[#6D89A6]/50 bg-[#C8D9E6]/35 p-8 text-center">
      <div className="relative flex h-16 w-16 items-center justify-center rounded-[20px] border border-[#469A72]/35 bg-[#469A72]/15 text-[#22583F]">
        <Sun className="h-8 w-8 text-[#D4873E]" aria-hidden="true" />
        <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E6DED4] bg-[#469A72] text-[#E6DED4] shadow-sm">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>

      <h3 className="mt-4 text-[1.05rem] font-semibold text-[#111827]">
        Belum Ada Laporan Genangan
      </h3>

      <p className="mt-1.5 max-w-[36ch] text-[0.875rem] leading-relaxed text-[#263C59]">
        {message ||
          'Belum ada laporan genangan pada kategori ini. Kondisi jalur sekitar terpantau cerah dan aman dilalui.'}
      </p>

      {typeof onRetry === 'function' ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[20px] border-[1.5px] border-[#6D89A6] px-4 py-2 text-[0.875rem] font-medium text-[#263C59] transition duration-200 ease-out hover:bg-[#AFC3D4]/35 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Muat Ulang Data</span>
        </button>
      ) : null}
    </div>
  );
}
