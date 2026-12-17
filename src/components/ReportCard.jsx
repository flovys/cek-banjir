import { useEffect, useState } from 'react';
import { Camera, Clock, Droplets, MapPin } from 'lucide-react';
import { getWaterLevelMeta } from '../constants/waterLevels';
import {
  formatReportTimestamp,
  getReportPhotoUrl,
} from '../utils/reportHelpers';

/**
 * Flood report card displaying status badge, location, description, photo with timestamp overlay,
 * and a button to focus the map on the report's coordinates.
 */
export default function ReportCard({
  report,
  isSelected = false,
  onSelect,
}) {
  const levelMeta = getWaterLevelMeta(report?.waterLevel);
  const photoSrc = getReportPhotoUrl(report);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoSrc]);

  const lat = Number(report?.lat);
  const lng = Number(report?.lng);
  const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const timestampLabel = formatReportTimestamp(report);

  return (
    <article
      className={`group overflow-hidden rounded-[20px] border p-4 transition duration-200 ease-out ${
        isSelected
          ? 'border-[#263C59] bg-[#C8D9E6]/75 shadow-[0_6px_18px_rgba(17,24,39,0.12)] ring-2 ring-[#263C59]/20'
          : 'border-[#263C59]/14 bg-[#C8D9E6]/40 shadow-[0_2px_12px_rgba(17,24,39,0.06)] hover:bg-[#C8D9E6]/65 hover:shadow-[0_6px_18px_rgba(17,24,39,0.10)]'
      }`}
    >
      {/* Condition photo with semi-transparent timestamp overlay */}
      <div className="relative h-40 w-full overflow-hidden rounded-[16px] border border-[#263C59]/12 bg-[#AFC3D4]/30">
        {photoSrc && !imgFailed ? (
          <img
            src={photoSrc}
            alt={`Foto kondisi banjir di ${report?.locationName || 'lokasi laporan'}`}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#AFC3D4]/45 to-[#6D89A6]/25 px-4 text-center">
            <Camera className="h-6 w-6 text-[#263C59]/65" aria-hidden="true" />
            <span className="text-[0.75rem] font-medium text-[#263C59]/75">
              Foto kondisi belum tersedia
            </span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#111827]/45 to-transparent"
        />

        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-[20px] border border-[#AFC3D4]/35 bg-[#263C59]/85 px-2.5 py-1 text-[0.75rem] font-medium text-[#E6DED4] shadow-sm backdrop-blur-sm">
          <Clock className="h-3 w-3 shrink-0 text-[#AFC3D4]" aria-hidden="true" />
          <span>{timestampLabel}</span>
        </span>
      </div>

      {/* Location header & water-level badge */}
      <div className="mt-3.5 flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-[1rem] font-semibold leading-snug text-[#111827]">
          {report?.locationName || 'Lokasi Tidak Diketahui'}
        </h3>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-[20px] border px-2.5 py-0.5 text-[0.75rem] font-medium ${levelMeta.badgeClass}`}
        >
          <Droplets className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{levelMeta.label}</span>
        </span>
      </div>

      {/* Short description */}
      {report?.description ? (
        <p className="mt-2 line-clamp-2 text-[0.875rem] leading-relaxed text-[#263C59]">
          {report.description}
        </p>
      ) : null}

      {/* Footer: coordinates & map focus button */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#263C59]/12 pt-3">
        <span className="font-mono text-[0.75rem] text-[#6D89A6]">
          {hasValidCoords
            ? `${lat.toFixed(4)}, ${lng.toFixed(4)}`
            : 'Koordinat tidak tersedia'}
        </span>

        <button
          type="button"
          onClick={() => {
            if (typeof onSelect === 'function') {
              onSelect(report);
            }
          }}
          disabled={!hasValidCoords}
          className="inline-flex items-center gap-1.5 rounded-[20px] bg-[#263C59] px-3.5 py-2 text-[0.8rem] font-semibold text-[#E6DED4] transition duration-200 ease-out hover:bg-[#1e3048] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Lihat di Peta</span>
        </button>
      </div>
    </article>
  );
}
