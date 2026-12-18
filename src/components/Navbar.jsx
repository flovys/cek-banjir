import { useEffect, useState } from 'react';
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

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentUser?.photoURL]);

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

        {/* Auth Controls & Page Switcher / Primary CTA Button */}
        <div className="order-2 flex flex-wrap items-center justify-end gap-2 lg:order-3">
          {currentUser ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex min-h-[44px] items-center gap-2 rounded-[20px] border border-[#AFC3D4]/25 bg-[#6D89A6]/20 px-2.5 py-1.5 text-[#E6DED4]">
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
                <span className="max-w-[96px] truncate text-[0.8rem] font-medium text-[#E6DED4] sm:max-w-[130px]">
                  {displayName}
                </span>
                {isAdmin ? (
                  <span className="rounded-[20px] bg-[#E6DED4] px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-[#263C59]">
                    Admin
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={onLogout}
                aria-label="Keluar dari akun Google"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] border border-[#AFC3D4]/30 bg-[#263C59] px-3 py-2 text-[0.8rem] font-medium text-[#E6DED4] transition duration-200 ease-out hover:bg-[#6D89A6]/35 focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59]"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              disabled={isLoggingIn}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[20px] border border-[#E6DED4]/50 bg-[#263C59] px-3.5 py-2 text-[0.825rem] font-semibold text-[#E6DED4] transition duration-200 ease-out hover:border-[#E6DED4] hover:bg-[#E6DED4]/12 active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59] disabled:cursor-wait disabled:opacity-70"
            >
              {isLoggingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E6DED4]">
                  <GoogleIcon />
                </span>
              )}
              <span>{isLoggingIn ? 'Menghubungkan...' : 'Masuk Google'}</span>
            </button>
          )}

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
