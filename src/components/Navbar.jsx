import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, LogOut, Plus, User, Waves } from 'lucide-react';
import { WATER_LEVEL_FILTERS } from '../constants/waterLevels';

function GoogleIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.2-1.5 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.3-.2-2H12z"
      />
      <path
        fill="#34A853"
        d="M3.2 7.3l3.2 2.3C7.3 7.4 9.5 6 12 6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 8.1 2 4.8 4.2 3.2 7.3z"
      />
      <path
        fill="#FBBC05"
        d="M12 22c2.6 0 4.9-.9 6.5-2.4l-3-2.5c-.8.6-1.9 1-3.5 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5C4.8 19.7 8.1 22 12 22z"
      />
      <path
        fill="#4285F4"
        d="M21.6 12.2c0-.7-.1-1.3-.2-2H12v3.9h5.5c-.3 1.4-1.1 2.5-2 3.1l3 2.5c1.8-1.6 3.1-4.1 3.1-7.5z"
      />
    </svg>
  );
}

export default function Navbar({
  currentPage = 'map',
  onNavigate = () => {},
  activeFilter = 'all',
  onFilterChange = () => {},
  onOpenReportModal,
  counts,
  currentUser = null,
  isAdmin = false,
  isLoggingIn = false,
  onLogin = () => {},
  onLogout = () => {},
}) {
  const isSubPage = currentPage === 'report' || currentPage === 'edit';
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [scrollFade, setScrollFade] = useState({ left: false, right: false });
  const filterScrollRef = useRef(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentUser?.photoURL]);

  const updateScrollFade = useCallback(() => {
    const el = filterScrollRef.current;
    if (!el) {
      setScrollFade({ left: false, right: false });
      return;
    }

    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    if (maxScrollLeft <= 2) {
      setScrollFade({ left: false, right: false });
      return;
    }

    setScrollFade({
      left: el.scrollLeft > 4,
      right: el.scrollLeft < maxScrollLeft - 4,
    });
  }, []);

  useEffect(() => {
    if (isSubPage) {
      setScrollFade({ left: false, right: false });
      return undefined;
    }

    updateScrollFade();
    const el = filterScrollRef.current;
    let observer;
    if (typeof ResizeObserver !== 'undefined' && el) {
      observer = new ResizeObserver(updateScrollFade);
      observer.observe(el);
    }

    window.addEventListener('resize', updateScrollFade);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateScrollFade);
    };
  }, [isSubPage, counts, updateScrollFade]);

  const handleOpenReport = () => {
    if (typeof onOpenReportModal === 'function') {
      onOpenReportModal();
      return;
    }
    onNavigate('report');
  };

  const displayName =
    currentUser?.displayName ||
    currentUser?.email?.split('@')[0] ||
    'Warga';

  return (
    <header className="sticky top-0 z-[100] border-b border-[#AFC3D4]/20 bg-[#263C59] text-[#C8D9E6]">
      <nav
        aria-label="Navigasi utama CekBan"
        className="mx-auto flex max-w-[1280px] flex-col gap-2.5 py-2.5 sm:py-3 xl:flex-row xl:items-center xl:justify-between xl:gap-3 xl:px-6"
      >
        {/* Row 1 on < xl: Brand left, compact auth & primary CTA right */}
        <div className="flex w-full min-w-0 items-center justify-between gap-2 px-3.5 sm:gap-3 sm:px-6 xl:contents">
          {/* Brand: Logo, Title & Subtitle (subtitle hidden < 640px) */}
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="flex min-h-[40px] min-w-0 shrink-0 items-center gap-2 rounded-[20px] py-0.5 text-left transition duration-200 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59] sm:min-h-[44px] sm:gap-3 sm:py-1 xl:order-1"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[20px] border border-[#AFC3D4]/25 bg-[#6D89A6]/35 text-[#E6DED4] sm:h-10 sm:w-10">
              <Waves className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-[1.0625rem] font-bold leading-none tracking-tight text-[#E6DED4] sm:text-[1.25rem]">
                Cek Banjir
              </span>
              <span className="mt-1 hidden truncate text-[0.75rem] font-medium leading-none tracking-wide text-[#AFC3D4] sm:block">
                Peta Genangan Komunitas
              </span>
            </div>
          </button>

          {/* Auth Controls & Page Switcher / Primary CTA Button */}
          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2 xl:order-3">
            {currentUser ? (
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <div
                  title={isAdmin ? `${displayName} (Admin)` : displayName}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-2 rounded-[20px] border border-[#AFC3D4]/25 bg-[#6D89A6]/20 p-1 text-[#E6DED4] sm:min-h-[44px] sm:min-w-[44px] md:min-w-0 md:justify-start md:px-2.5 md:py-1.5"
                >
                  {currentUser.photoURL && !avatarFailed ? (
                    <img
                      src={currentUser.photoURL}
                      alt={`Foto profil ${displayName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="h-7 w-7 shrink-0 rounded-full border border-[#E6DED4]/45 object-cover"
                    />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E6DED4]/35 bg-[#263C59] text-[#E6DED4]">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                  <span className="sr-only md:hidden">
                    {displayName}
                    {isAdmin ? ' (Admin)' : ''}
                  </span>
                  <span className="hidden max-w-[96px] truncate text-[0.8rem] font-medium text-[#E6DED4] md:inline xl:max-w-[112px]">
                    {displayName}
                  </span>
                  {isAdmin ? (
                    <span className="hidden rounded-[20px] bg-[#E6DED4] px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-[#263C59] md:inline-flex">
                      Admin
                    </span>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Keluar dari akun Google"
                  title="Keluar"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-[20px] border border-[#AFC3D4]/30 bg-[#263C59] px-2.5 py-2 text-[0.8rem] font-medium text-[#E6DED4] transition duration-200 ease-out hover:bg-[#6D89A6]/35 focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59] sm:min-h-[44px] sm:min-w-[44px] md:min-w-0 md:px-3"
                >
                  <LogOut className="h-4 w-4 shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">Keluar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onLogin}
                disabled={isLoggingIn}
                aria-label={
                  isLoggingIn ? 'Menghubungkan akun Google' : 'Masuk Google'
                }
                title={isLoggingIn ? 'Menghubungkan...' : 'Masuk Google'}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[20px] border border-[#E6DED4]/50 bg-[#263C59] px-2.5 py-2 text-[0.8rem] font-semibold text-[#E6DED4] transition duration-200 ease-out hover:border-[#E6DED4] hover:bg-[#E6DED4]/12 active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59] disabled:cursor-wait disabled:opacity-70 sm:min-h-[44px] sm:gap-2 sm:px-3.5 sm:text-[0.825rem]"
              >
                {isLoggingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E6DED4]">
                    <GoogleIcon />
                  </span>
                )}
                <span className="whitespace-nowrap sm:hidden">
                  {isLoggingIn ? 'Masuk...' : 'Masuk'}
                </span>
                <span className="hidden whitespace-nowrap sm:inline">
                  {isLoggingIn ? 'Menghubungkan...' : 'Masuk Google'}
                </span>
              </button>
            )}

            {isSubPage ? (
              <button
                type="button"
                onClick={() => onNavigate('map')}
                aria-label="Kembali ke Peta"
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[20px] bg-[#E6DED4] px-3 py-2 text-[0.8125rem] font-semibold text-[#263C59] transition duration-200 ease-out hover:bg-[#D5C9BA] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59] sm:min-h-[44px] sm:px-4 sm:py-2.5 sm:text-[0.875rem]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">Peta</span>
                <span className="hidden sm:inline">Halaman 1: Peta</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenReport}
                aria-label="Lapor banjir baru"
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[20px] bg-[#E6DED4] px-3 py-2 text-[0.8125rem] font-semibold text-[#263C59] transition duration-200 ease-out hover:bg-[#D5C9BA] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59] sm:min-h-[44px] sm:px-4 sm:py-2.5 sm:text-[0.875rem]"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">Lapor</span>
                <span className="hidden sm:inline">Lapor Banjir</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2 on < xl: Interactive Water-Level Filter Pills (shown only on Page 1) */}
        {!isSubPage ? (
          <div className="relative w-full min-w-0 xl:order-2 xl:w-auto">
            <div
              ref={filterScrollRef}
              onScroll={updateScrollFade}
              role="group"
              aria-label="Filter status ketinggian air"
              className="no-scrollbar filter-scroll-track -my-1 flex items-center gap-2 overflow-x-auto px-3.5 py-1 sm:px-6 xl:px-0"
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
                    className={`filter-scroll-item inline-flex h-9 min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[20px] border px-3 text-[0.8125rem] leading-none transition duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-[#AFC3D4] focus:ring-offset-2 focus:ring-offset-[#263C59] sm:h-10 sm:min-h-[40px] sm:gap-2 sm:px-3.5 sm:text-[0.875rem] md:h-11 md:min-h-[44px] xl:h-10 xl:min-h-[40px] xl:gap-1.5 xl:px-3 xl:text-[0.8125rem] ${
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

            {scrollFade.left ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-[#263C59] to-transparent sm:hidden"
              />
            ) : null}
            {scrollFade.right ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#263C59] to-transparent sm:hidden"
              />
            ) : null}
          </div>
        ) : null}
      </nav>
    </header>
  );
}
