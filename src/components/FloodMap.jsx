import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import {
  Camera,
  Clock,
  Droplets,
  Layers,
  MapPin,
  Navigation,
} from 'lucide-react';
import {
  WATER_LEVEL_META,
  getWaterLevelMeta,
} from '../constants/waterLevels';
import {
  formatReportTimestamp,
  getReportPhotoUrl,
} from '../utils/reportHelpers';

const DEFAULT_CENTER = [-6.2415, 106.6621];
const DEFAULT_ZOOM = 13;
const SELECTED_ZOOM = 16;

const LEGEND_ITEMS = [
  { key: 'semata_kaki', colorLabel: 'Pin Hijau' },
  { key: 'selutut', colorLabel: 'Pin Oranye' },
  { key: 'tidak_bisa_lewat', colorLabel: 'Pin Merah' },
];

const markerIconCache = new Map();

/**
 * Creates and caches a custom SVG Leaflet divIcon colored by water level.
 */
function getMarkerIcon(waterLevel, isSelected = false) {
  const cacheKey = `${waterLevel || 'unknown'}:${isSelected ? 'selected' : 'default'}`;
  if (markerIconCache.has(cacheKey)) {
    return markerIconCache.get(cacheKey);
  }

  const { pinColor } = getWaterLevelMeta(waterLevel);
  const width = isSelected ? 38 : 32;
  const height = isSelected ? 48 : 40;

  const haloMarkup = isSelected
    ? `<circle cx="16" cy="15" r="14" fill="${pinColor}" fill-opacity="0.22" stroke="#263C59" stroke-width="1.5" />`
    : '';

  const html = `
    <div style="width:${width}px;height:${height}px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 6px rgba(17,24,39,0.28));">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 42" width="${width}" height="${height}" aria-hidden="true">
        ${haloMarkup}
        <path
          d="M16 2C8.82 2 3 7.82 3 15c0 9.6 13 24.5 13 24.5S29 24.6 29 15C29 7.82 23.18 2 16 2z"
          fill="${pinColor}"
          stroke="#E6DED4"
          stroke-width="2.2"
        />
        <circle cx="16" cy="15" r="5" fill="#E6DED4" />
        <circle cx="16" cy="15" r="2.2" fill="#263C59" />
      </svg>
    </div>
  `;

  const icon = L.divIcon({
    html,
    className: 'coastal-flood-pin',
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 2],
    popupAnchor: [0, -(height - 6)],
  });

  markerIconCache.set(cacheKey, icon);
  return icon;
}

/**
 * Flies the Leaflet map smoothly to the selected report and opens its popup.
 */
function MapFlyToController({ selectedReport, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedReport) {
      return undefined;
    }

    const lat = Number(selectedReport.lat);
    const lng = Number(selectedReport.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return undefined;
    }

    const openTargetPopup = () => {
      const marker = markerRefs.current[selectedReport.id];
      if (marker) {
        marker.openPopup();
      }
    };

    map.once('moveend', openTargetPopup);
    map.flyTo([lat, lng], SELECTED_ZOOM, {
      animate: true,
      duration: 0.9,
    });

    return () => {
      map.off('moveend', openTargetPopup);
    };
  }, [map, selectedReport, markerRefs]);

  return null;
}

/**
 * Popup body for an individual flood report marker.
 */
function ReportPopupContent({ report, lat, lng }) {
  const levelMeta = getWaterLevelMeta(report.waterLevel);
  const photoSrc = getReportPhotoUrl(report);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoSrc]);

  const timestampLabel = formatReportTimestamp(report);
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="w-[240px] space-y-2.5 p-0.5 sm:w-[260px]">
      <div className="space-y-1.5">
        <h3 className="text-[0.95rem] font-bold leading-snug text-[#111827]">
          {report.locationName || 'Lokasi Genangan'}
        </h3>

        <span
          className={`inline-flex items-center gap-1.5 rounded-[20px] border px-2.5 py-0.5 text-[0.75rem] font-medium ${levelMeta.badgeClass}`}
        >
          <Droplets className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{levelMeta.label}</span>
        </span>
      </div>

      {photoSrc && !imgFailed ? (
        <div className="overflow-hidden rounded-[14px] border border-[#263C59]/15 bg-[#C8D9E6]/40">
          <img
            src={photoSrc}
            alt={`Foto kondisi terkini di ${report.locationName || 'lokasi banjir'}`}
            onError={() => setImgFailed(true)}
            className="h-28 w-full object-cover"
            loading="lazy"
          />
        </div>
      ) : (
        <div className="flex h-20 flex-col items-center justify-center gap-1 rounded-[14px] border border-dashed border-[#6D89A6]/45 bg-[#C8D9E6]/35 px-3 text-center text-[#263C59]">
          <Camera className="h-4 w-4 text-[#6D89A6]" aria-hidden="true" />
          <span className="text-[0.75rem] font-medium text-[#6D89A6]">
            Foto kondisi belum tersedia
          </span>
        </div>
      )}

      {report.description ? (
        <p className="text-[0.825rem] leading-snug text-[#263C59]">
          {report.description}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263C59]/12 pt-2 text-[0.75rem] text-[#263C59]">
        <span className="inline-flex items-center gap-1 font-medium">
          <Clock
            className="h-3.5 w-3.5 shrink-0 text-[#6D89A6]"
            aria-hidden="true"
          />
          <span>{timestampLabel}</span>
        </span>
        <span className="font-mono text-[0.7rem] text-[#6D89A6]">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </span>
      </div>

      <a
        href={googleMapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-full items-center justify-center gap-2 rounded-[20px] bg-[#263C59] px-3.5 py-2.5 text-center text-[0.8rem] font-semibold !text-[#E6DED4] no-underline transition duration-200 ease-out hover:bg-[#1e3048] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
      >
        <Navigation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Buka Rute Alternatif di Google Maps</span>
      </a>
    </div>
  );
}

/**
 * Interactive OpenStreetMap view displaying color-coded flood markers and legend.
 */
export default function FloodMap({
  reports = [],
  selectedReport = null,
  onSelectReport,
}) {
  const markerRefs = useRef({});

  const validReports = useMemo(
    () =>
      reports.filter(
        (item) =>
          Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng))
      ),
    [reports]
  );

  return (
    <div className="relative overflow-hidden rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] shadow-[0_2px_12px_rgba(17,24,39,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263C59]/10 bg-[#263C59] px-5 py-3.5 text-[#C8D9E6]">
        <div className="flex items-center gap-2.5">
          <MapPin className="h-4 w-4 text-[#AFC3D4]" aria-hidden="true" />
          <span className="text-[0.875rem] font-medium tracking-wide">
            Peta Sebaran Genangan — Tangerang Selatan &amp; Ciledug
          </span>
        </div>
        <span className="font-mono text-[0.75rem] text-[#AFC3D4]">
          {validReports.length} titik aktif
        </span>
      </div>

      <div className="relative h-[420px] w-full md:h-[520px]">
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={DEFAULT_ZOOM}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapFlyToController
            selectedReport={selectedReport}
            markerRefs={markerRefs}
          />

          {validReports.map((report) => {
            const lat = Number(report.lat);
            const lng = Number(report.lng);
            const isSelected = selectedReport?.id === report.id;

            return (
              <Marker
                key={report.id}
                position={[lat, lng]}
                icon={getMarkerIcon(report.waterLevel, isSelected)}
                ref={(node) => {
                  if (node) {
                    markerRefs.current[report.id] = node;
                  } else {
                    delete markerRefs.current[report.id];
                  }
                }}
                eventHandlers={{
                  click: () => {
                    if (typeof onSelectReport === 'function') {
                      onSelectReport(report);
                    }
                  },
                }}
              >
                <Popup>
                  <ReportPopupContent report={report} lat={lat} lng={lng} />
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Corner Legend */}
        <aside
          aria-label="Legenda warna ketinggian air"
          className="pointer-events-auto absolute bottom-3 left-3 z-[20] rounded-[20px] border border-[#263C59]/18 bg-[#E6DED4]/92 px-3.5 py-2.5 text-[#111827] shadow-[0_2px_12px_rgba(17,24,39,0.12)] backdrop-blur-sm"
        >
          <div className="mb-1.5 flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-wider text-[#263C59]">
            <Layers className="h-3.5 w-3.5 text-[#6D89A6]" aria-hidden="true" />
            <span>Keterangan Pin</span>
          </div>
          <ul className="space-y-1 text-[0.75rem]">
            {LEGEND_ITEMS.map(({ key, colorLabel }) => {
              const meta = WATER_LEVEL_META[key];
              return (
                <li key={key} className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-[#E6DED4] ${meta.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-[#111827]">
                    {meta.label}
                  </span>
                  <span className="hidden text-[#6D89A6] sm:inline">
                    ({colorLabel})
                  </span>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}
