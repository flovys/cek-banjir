import { useEffect, useState } from 'react';
import { Camera, Clock, Droplets, MapPin, X } from 'lucide-react';
import { getWaterLevelMeta } from '../constants/waterLevels';
import {
  formatReportTimestamp,
  getReportPhotoUrl,
} from '../utils/reportHelpers';

/**
 * Modal lightbox for previewing a flood report photo in full clarity.
 */
export default function ImagePreviewModal({
  report = null,
  onClose = () => {},
  onFocusMap,
}) {
  const photoSrc = getReportPhotoUrl(report);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoSrc]);

  useEffect(() => {
    if (!report) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [report, onClose]);

  if (!report || !photoSrc) {
    return null;
  }

  const levelMeta = getWaterLevelMeta(report.waterLevel);
  const timestampLabel = formatReportTimestamp(report);
  const lat = Number(report.lat);
  const lng = Number(report.lng);
  const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lng);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-preview-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[300] flex items-center justify-center bg-[#111827]/75 p-4 backdrop-blur-[3px]"
    >
      <div className="animate-fade-up flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-y-auto rounded-[20px] border border-[#AFC3D4]/25 bg-[#E6DED4] shadow-[0_16px_40px_rgba(17,24,39,0.35)]">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#263C59]/12 bg-[#263C59] px-4 py-3.5 text-[#C8D9E6] sm:px-6 sm:py-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-[20px] border bg-[#E6DED4] px-2.5 py-0.5 text-[0.725rem] font-semibold ${levelMeta.badgeClass}`}
              >
                <Droplets className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{levelMeta.label}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[0.75rem] text-[#AFC3D4]">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{timestampLabel}</span>
              </span>
            </div>

            <h2
              id="image-preview-title"
              className="break-words text-[1.1rem] font-bold leading-snug text-[#E6DED4] sm:text-[1.25rem]"
            >
              {report.locationName || 'Foto Kondisi Genangan'}
            </h2>
          </div>

          <button
            type="button"
            autoFocus
            aria-label="Tutup preview foto"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[20px] border border-[#AFC3D4]/30 text-[#E6DED4] transition duration-200 hover:bg-[#6D89A6]/35 focus:outline-none focus:ring-2 focus:ring-[#E6DED4] focus:ring-offset-2 focus:ring-offset-[#263C59]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Full uncropped photo area */}
        <div className="flex min-h-[156px] flex-1 items-center justify-center overflow-hidden bg-[#111827] p-2 sm:p-4">
          {!imgFailed ? (
            <img
              src={photoSrc}
              alt={`Preview foto kondisi banjir di ${report.locationName || 'lokasi laporan'}`}
              onError={() => setImgFailed(true)}
              className="max-h-[clamp(140px,calc(92dvh-14.5rem),64dvh)] w-auto max-w-full rounded-[12px] object-contain"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-[#AFC3D4]">
              <Camera className="h-8 w-8 opacity-75" aria-hidden="true" />
              <p className="text-[0.875rem] font-medium">
                Gambar tidak dapat dimuat.
              </p>
            </div>
          )}
        </div>

        {/* Details & quick actions footer */}
        <div className="flex shrink-0 flex-col gap-3 border-t border-[#263C59]/12 bg-[#E6DED4] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-3.5">
          <div className="min-w-0 space-y-1">
            {report.description ? (
              <p className="break-words text-[0.875rem] leading-snug text-[#263C59]">
                {report.description}
              </p>
            ) : null}
            {hasValidCoords ? (
              <p className="font-mono text-[0.75rem] text-[#6D89A6]">
                Koordinat: {lat.toFixed(5)}, {lng.toFixed(5)}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {typeof onFocusMap === 'function' && hasValidCoords ? (
              <button
                type="button"
                onClick={() => {
                  onFocusMap(report);
                  onClose();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] bg-[#263C59] px-4 py-2 text-[0.8rem] font-semibold text-[#E6DED4] transition duration-200 ease-out hover:bg-[#1e3048] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Lihat di Peta</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[20px] border-[1.5px] border-[#6D89A6] px-4 py-2 text-[0.8rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/35 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
