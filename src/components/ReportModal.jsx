import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ReportForm from './ReportForm';

/**
 * Modal dialog wrapper around ReportForm for creating or editing a flood report.
 */
export default function ReportModal({
  isOpen = false,
  initialReport = null,
  onClose = () => {},
  onSuccess = () => {},
  initialUserLocation = null,
  currentUser = null,
  isAdmin = false,
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetTrigger, setResetTrigger] = useState(0);
  const isEditMode = Boolean(initialReport?.id);

  useEffect(() => {
    if (isOpen) {
      setResetTrigger((prev) => prev + 1);
    }
  }, [isOpen, initialReport?.id]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[300] flex items-center justify-center bg-[#111827]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="animate-fade-up flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[20px] border border-[#263C59]/18 bg-[#E6DED4] shadow-[0_12px_32px_rgba(17,24,39,0.24)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#263C59]/12 bg-[#263C59] px-6 py-4 text-[#C8D9E6]">
          <div>
            <p className="text-[0.75rem] font-medium uppercase tracking-wider text-[#AFC3D4]">
              {isEditMode ? 'Perbarui Data Laporan' : 'Laporan Warga'}
            </p>
            <h2
              id="report-modal-title"
              className="mt-0.5 text-[1.35rem] font-bold leading-tight text-[#E6DED4]"
            >
              {isEditMode ? 'Edit Laporan Banjir' : 'Lapor Titik Banjir Baru'}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Tutup modal laporan"
            disabled={isSubmitting}
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[20px] border border-[#AFC3D4]/30 text-[#E6DED4] transition duration-200 hover:bg-[#6D89A6]/35 focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ReportForm
          initialReport={initialReport}
          onCancel={onClose}
          onSuccess={async (savedReport) => {
            await onSuccess(savedReport);
            onClose();
          }}
          initialUserLocation={initialUserLocation}
          resetTrigger={resetTrigger}
          onSubmittingChange={setIsSubmitting}
          currentUser={currentUser}
          isAdmin={isAdmin}
          className="flex-1 overflow-y-auto px-6 py-5"
        />
      </div>
    </div>
  );
}
