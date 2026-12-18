import { ArrowLeft, Plus, Waves } from 'lucide-react';
import { WATER_LEVEL_FILTERS } from '../constants/waterLevels';

export default function Navbar({
  currentPage = 'map',
  onNavigate = () => {},
  activeFilter = 'all',
  onFilterChange = () => {},
  onOpenReportModal,
  counts,
}) {
  const isSubPage = currentPage === 'report' || currentPage === 'edit';

  const handleOpenReport = () => {
    if (typeof onOpenReportModal === 'function') {
      onOpenReportModal();
      return;
    }
    onNavigate('report');
  };

  return (
    <header className="sticky top-0 z-[100] border-b border-[#AFC3D4]/20 bg-[#263C59] text-[#C8D9E6]">
      <nav
        aria-label="Navigasi utama CekBan"
        className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3.5 sm:px-6"
      >
        {/* Brand: Logo, Title & Subtitle (click returns to Page 1) */}
        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="flex min-h-[44px] min-w-0 items-center gap-3 rounded-[20px] py-1 text-left transition duration-200 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[20px] border border-[#AFC3D4]/25 bg-[#6D89A6]/35 text-[#E6DED4]">
            <Waves className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-[1.25rem] font-bold leading-none tracking-tight text-[#E6DED4]">
              Cek Banjir
            </span>
            <span className="mt-1 block truncate text-[0.75rem] font-medium leading-none tracking-wide text-[#AFC3D4]">
              Peta Genangan Komunitas
            </span>
          </div>
        </button>

        {/* Page Switcher / Primary CTA Button */}
        <div className="order-2 flex shrink-0 items-center gap-2 lg:order-3">
          {isSubPage ? (
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] bg-[#E6DED4] px-4 py-2.5 text-[0.875rem] font-semibold text-[#263C59] transition duration-200 ease-out hover:bg-[#D5C9BA] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Halaman 1: Peta</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenReport}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] bg-[#E6DED4] px-4 py-2.5 text-[0.875rem] font-semibold text-[#263C59] transition duration-200 ease-out hover:bg-[#D5C9BA] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Lapor Banjir</span>
            </button>
          )}
        </div>

        {/* Interactive Water-Level Filter Pills (shown on Page 1) */}
        {!isSubPage ? (
          <div
            role="group"
            aria-label="Filter status ketinggian air"
            className="no-scrollbar order-3 flex w-full items-center gap-2 overflow-x-auto pb-0.5 lg:order-2 lg:w-auto lg:pb-0"
          >
            {WATER_LEVEL_FILTERS.map((filter) => {
              const isActive = activeFilter === filter.value;
              const count = counts?.[filter.value];

              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onFilterChange(filter.value)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-[20px] border px-3.5 py-2 text-[0.875rem] transition duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-[#AFC3D4] focus:ring-offset-2 focus:ring-offset-[#263C59] ${
                    isActive
                      ? 'border-[#E6DED4] bg-[#E6DED4] font-medium text-[#263C59] shadow-[0_2px_10px_rgba(17,24,39,0.14)]'
                      : 'border-[#AFC3D4]/25 bg-[#6D89A6]/20 font-normal text-[#C8D9E6] hover:bg-[#6D89A6]/40 hover:text-[#E6DED4]'
                  }`}
                >
                  {filter.dotClass ? (
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ring-2 ${
                        isActive ? 'ring-[#263C59]/15' : 'ring-[#111827]/25'
                      } ${filter.dotClass}`}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{filter.label}</span>
                  {typeof count === 'number' ? (
                    <span
                      className={`font-mono text-[0.75rem] ${
                        isActive ? 'text-[#6D89A6]' : 'text-[#AFC3D4]'
                      }`}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </nav>
    </header>
  );
}
