import { useEffect, useState } from 'react';
import {
  Camera,
  Clock,
  Droplets,
  Loader2,
  MapPin,
  Pencil,
  Timer,
  Trash2,
  User,
  ZoomIn,
} from 'lucide-react';
import { getWaterLevelMeta } from '../constants/waterLevels';
import {
  canManageReport,
  formatRemainingTime,
  formatReportTimestamp,
  getReportPhotoUrl,
} from '../utils/reportHelpers';

/**
 * Flood report card displaying status badge, location, description, photo with timestamp overlay,
 * remaining auto-delete countdown, and actions to view on map, edit, or delete.
 */
export default function ReportCard({
  report,
  isSelected = false,
  isDeleting = false,
  nowMs,
  currentUser = null,
  isAdmin = false,
  onSelect,
  onEdit,
  onDelete,
  onPreviewPhoto,
}) {
  const levelMeta = getWaterLevelMeta(report?.waterLevel);
  const photoSrc = getReportPhotoUrl(report);
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoSrc]);

  useEffect(() => {
    if (!isDeleting) {
      setConfirmingDelete(false);
    }
  }, [report?.id, isDeleting]);

  const lat = Number(report?.lat);
  const lng = Number(report?.lng);
  const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const timestampLabel = formatReportTimestamp(report);
  const remainingLabel = formatRemainingTime(report, nowMs);
  const canModify = canManageReport(report, currentUser, isAdmin);

  useEffect(() => {
    if (!canModify) {
      setConfirmingDelete(false);
    }
  }, [canModify]);

  const handleConfirmDelete = async () => {
    if (typeof onDelete !== 'function') return;
    await onDelete(report);
  };

  return (
    <article
      className={`group overflow-hidden rounded-[20px] border p-3.5 transition duration-200 ease-out sm:p-4 ${
        isSelected
          ? 'border-[#263C59] bg-[#C8D9E6]/75 shadow-[0_6px_18px_rgba(17,24,39,0.12)] ring-2 ring-[#263C59]/20'
          : 'border-[#263C59]/14 bg-[#C8D9E6]/40 shadow-[0_2px_12px_rgba(17,24,39,0.06)] hover:bg-[#C8D9E6]/65 hover:shadow-[0_6px_18px_rgba(17,24,39,0.10)]'
      }`}
    >
      {/* Condition photo with semi-transparent timestamp overlay */}
      <div className="relative h-40 w-full overflow-hidden rounded-[16px] border border-[#263C59]/12 bg-[#AFC3D4]/30">
        {photoSrc && !imgFailed ? (
          <button
            type="button"
            onClick={() => {
              if (typeof onPreviewPhoto === 'function') {
                onPreviewPhoto(report);
              }
            }}
            aria-label={`Perbesar foto kondisi banjir di ${report?.locationName || 'lokasi laporan'}`}
            className="group/photo relative block h-full w-full cursor-zoom-in text-left focus:outline-none focus:ring-2 focus:ring-[#263C59] focus:ring-inset"
          >
            <img
              src={photoSrc}
              alt={`Foto kondisi banjir di ${report?.locationName || 'lokasi laporan'}`}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.02]"
              loading="lazy"
            />
            <span className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-[20px] border border-[#AFC3D4]/40 bg-[#111827]/65 px-2.5 py-0.5 text-[0.7rem] font-medium text-[#E6DED4] opacity-90 backdrop-blur-sm transition duration-200 group-hover/photo:bg-[#263C59]/90 group-hover/photo:opacity-100">
              <ZoomIn className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Perbesar</span>
            </span>
          </button>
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

        <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-[20px] border border-[#AFC3D4]/35 bg-[#263C59]/85 px-2.5 py-1 text-[0.75rem] font-medium text-[#E6DED4] shadow-sm backdrop-blur-sm">
          <Clock className="h-3 w-3 shrink-0 text-[#AFC3D4]" aria-hidden="true" />
          <span>{timestampLabel}</span>
        </span>

        {remainingLabel ? (
          <span
            title="Laporan akan terhapus otomatis setelah 5 jam"
            className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-[20px] border border-[#AFC3D4]/40 bg-[#111827]/72 px-2.5 py-0.5 font-mono text-[0.7rem] font-medium text-[#E6DED4] backdrop-blur-sm"
          >
            <Timer className="h-3 w-3 shrink-0 text-[#AFC3D4]" aria-hidden="true" />
            <span>{remainingLabel}</span>
          </span>
        ) : null}
      </div>

      {/* Location header & water-level badge */}
      <div className="mt-3.5 flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 break-words text-[1rem] font-semibold leading-snug text-[#111827]">
          {report?.locationName || 'Lokasi Tidak Diketahui'}
        </h3>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-[20px] border px-2.5 py-0.5 text-[0.75rem] font-medium ${levelMeta.badgeClass}`}
        >
          <Droplets className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{levelMeta.label}</span>
        </span>
      </div>

      {/* Reporter name */}
      {report?.userName ? (
        <p className="mt-1.5 inline-flex max-w-full items-center gap-1.5 text-[0.75rem] font-medium text-[#263C59]/80">
          <User className="h-3.5 w-3.5 shrink-0 text-[#6D89A6]" aria-hidden="true" />
          <span className="truncate">Pelapor: {report.userName}</span>
        </p>
      ) : null}

      {/* Short description */}
      {report?.description ? (
        <p className="mt-2 line-clamp-2 break-words text-[0.875rem] leading-relaxed text-[#263C59]">
          {report.description}
        </p>
      ) : null}

      {/* Footer: coordinates & action buttons */}
      <div className="mt-3.5 space-y-2.5 border-t border-[#263C59]/12 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[0.75rem] text-[#6D89A6]">
            {hasValidCoords
              ? `${lat.toFixed(4)}, ${lng.toFixed(4)}`
              : 'Koordinat tidak tersedia'}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {canModify && typeof onEdit === 'function' ? (
              <button
                type="button"
                onClick={() => onEdit(report)}
                disabled={isDeleting}
                aria-label={`Edit laporan ${report?.locationName || ''}`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[20px] border-[1.5px] border-[#6D89A6]/70 bg-[#E6DED4]/85 px-3 py-2 text-[0.775rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/45 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Edit</span>
              </button>
            ) : null}

            {canModify && typeof onDelete === 'function' && !confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={isDeleting}
                aria-label={`Hapus laporan ${report?.locationName || ''}`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[20px] border-[1.5px] border-[#C24E4A]/55 bg-[#C24E4A]/10 px-3 py-2 text-[0.775rem] font-medium text-[#7B2825] transition duration-200 hover:bg-[#C24E4A]/20 focus:outline-none focus:ring-2 focus:ring-[#C24E4A] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                if (typeof onSelect === 'function') {
                  onSelect(report);
                }
              }}
              disabled={!hasValidCoords || isDeleting}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[20px] bg-[#263C59] px-3.5 py-2 text-[0.775rem] font-semibold text-[#E6DED4] transition duration-200 ease-out hover:bg-[#1e3048] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Lihat di Peta</span>
            </button>
          </div>
        </div>

        {/* Inline delete confirmation bar */}
        {canModify && confirmingDelete ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#C24E4A]/40 bg-[#C24E4A]/12 px-3 py-2 text-[0.775rem] text-[#7B2825]">
            <span className="font-medium">Hapus laporan ini?</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmingDelete(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[20px] border border-[#6D89A6]/55 bg-[#E6DED4] px-3.5 py-2 text-[0.775rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/40 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[20px] bg-[#C24E4A] px-3.5 py-2 text-[0.775rem] font-semibold text-[#FAF7F2] transition duration-200 hover:bg-[#a63f3b] disabled:cursor-wait disabled:opacity-70"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <span>Ya, Hapus</span>
                )}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}
