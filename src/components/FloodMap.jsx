import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import {
  Camera,
  Clock,
  Crosshair,
  Droplets,
  Layers,
  Loader2,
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
const USER_GPS_ZOOM = 15;
const SELECTED_ZOOM = 16;

const LEGEND_ITEMS = ['semata_kaki', 'selutut', 'tidak_bisa_lewat'];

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
  const svgWidth = isSelected ? 38 : 32;
  const svgHeight = isSelected ? 48 : 40;
  const boxWidth = Math.max(44, svgWidth);
  const boxHeight = Math.max(44, svgHeight);

  const haloMarkup = isSelected
    ? `<circle cx="16" cy="15" r="14" fill="${pinColor}" fill-opacity="0.22" stroke="#263C59" stroke-width="1.5" />`
    : '';

  const html = `
    <div class="coastal-pin-scale" style="width:${boxWidth}px;height:${boxHeight}px;display:flex;align-items:flex-end;justify-content:center;transform-origin:50% calc(100% - 2px);filter:drop-shadow(0 3px 6px rgba(17,24,39,0.28));">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 42" width="${svgWidth}" height="${svgHeight}" aria-hidden="true">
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
    iconSize: [boxWidth, boxHeight],
    iconAnchor: [boxWidth / 2, boxHeight - 2],
    popupAnchor: [0, -(boxHeight - 6)],
  });

  markerIconCache.set(cacheKey, icon);
  return icon;
}

const userLocationIcon = L.divIcon({
  html: `
    <div class="coastal-pin-scale" style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;transform-origin:50% 50%;">
      <span style="position:absolute;width:24px;height:24px;border-radius:9999px;background:rgba(38,60,89,0.22);border:1.5px solid rgba(38,60,89,0.45);"></span>
      <span style="position:relative;width:12px;height:12px;border-radius:9999px;background:#263C59;border:2.5px solid #E6DED4;box-shadow:0 2px 6px rgba(17,24,39,0.35);"></span>
    </div>
  `,
  className: 'coastal-user-gps-pin',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
  popupAnchor: [0, -14],
});

function getZoomScaleFactor(zoom) {
  const safeZoom = Number.isFinite(zoom) ? zoom : SELECTED_ZOOM;
  return Math.min(1.35, Math.max(0.5, Math.pow(2, (safeZoom - SELECTED_ZOOM) * 0.35)));
}

function getPopupMaxHeight(map) {
  const mapHeight = map?.getSize?.().y || 0;
  if (!mapHeight) {
    return null;
  }
  return Math.max(150, mapHeight - 96);
}

function scheduleFlyToPopupCenter(map, marker, lat, lng, minZoom) {
  let raf1 = 0;
  let raf2 = 0;
  let cancelled = false;

  const maxHeight = getPopupMaxHeight(map);
  const initialPopup = marker.getPopup?.();
  if (initialPopup && maxHeight) {
    initialPopup.options.maxHeight = maxHeight;
  }

  if (!marker.isPopupOpen?.()) {
    marker.openPopup();
  } else if (initialPopup) {
    initialPopup.update();
  }

  const measureAndFly = () => {
    if (cancelled) {
      return;
    }

    const popup = marker.getPopup?.();
    if (popup && maxHeight && popup.options.maxHeight !== maxHeight) {
      popup.options.maxHeight = maxHeight;
      popup.update();
    }

    const popupEl = popup?.getElement?.();
    const wrapperEl = popupEl?.querySelector?.('.leaflet-popup-content-wrapper');
    const anchorY = marker.options?.icon?.options?.popupAnchor?.[1] ?? -38;
    const offsetY = popup?.options?.offset?.[1] ?? 7;
    const marginBottom = popupEl
      ? parseFloat(window.getComputedStyle(popupEl).marginBottom) || 20
      : 20;
    const targetZoom = Math.max(map.getZoom(), minZoom);
    const scaleFactor = getZoomScaleFactor(targetZoom);
    const unscaledWrapperHeight =
      wrapperEl?.offsetHeight || popupEl?.offsetHeight || 220;
    const scaledWrapperHeight = unscaledWrapperHeight * scaleFactor;

    // Offset upward from the pin so the vertical midpoint of the popup sits at map center
    const popupMidOffsetPx =
      Math.max(0, -anchorY - offsetY + marginBottom) * scaleFactor +
      scaledWrapperHeight / 2;

    const targetPoint = map.project([lat, lng], targetZoom);
    const centeredPoint = targetPoint.subtract([0, popupMidOffsetPx]);
    const targetCenter = map.unproject(centeredPoint, targetZoom);

    map.flyTo(targetCenter, targetZoom, {
      animate: true,
      duration: 0.75,
    });
  };

  raf1 = window.requestAnimationFrame(() => {
    raf2 = window.requestAnimationFrame(measureAndFly);
  });

  return () => {
    cancelled = true;
    if (raf1) window.cancelAnimationFrame(raf1);
    if (raf2) window.cancelAnimationFrame(raf2);
  };
}

/**
 * Flies the Leaflet map smoothly to the selected report and centers on the middle of its popup.
 */
function MapFlyToController({ selectedReport, focusTrigger, markerRefs }) {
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

    const marker = markerRefs.current[selectedReport.id];
    if (!marker) {
      map.flyTo([lat, lng], Math.max(map.getZoom(), SELECTED_ZOOM), {
        animate: true,
        duration: 0.75,
      });
      return undefined;
    }

    return scheduleFlyToPopupCenter(map, marker, lat, lng, SELECTED_ZOOM);
  }, [map, selectedReport, focusTrigger, markerRefs]);

  return null;
}

/**
 * Syncs CSS zoom scale variable on map container so pins and popups scale with map zoom,
 * guards popups against browser pinch-zoom, and constrains popup height to viewport.
 */
function PopupBehaviorController() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer?.();
    const applyZoomScale = (zoom) => {
      if (!container) {
        return;
      }
      container.style.setProperty(
        '--map-zoom-scale',
        String(getZoomScaleFactor(zoom))
      );
    };

    applyZoomScale(map.getZoom());

    const handleZoomAnim = (event) => {
      applyZoomScale(event.zoom);
    };
    const handleZoom = () => {
      applyZoomScale(map.getZoom());
    };

    const cleanups = new Map();

    const attachGuards = (popup) => {
      const popupEl = popup?.getElement?.();
      if (!popupEl) {
        return;
      }

      let scaleBox = popupEl.querySelector(':scope > .coastal-popup-scale');
      if (!scaleBox) {
        scaleBox = document.createElement('div');
        scaleBox.className = 'coastal-popup-scale';
        while (popupEl.firstChild) {
          scaleBox.appendChild(popupEl.firstChild);
        }
        popupEl.appendChild(scaleBox);
      }

      const anchorY = popup._source?.options?.icon?.options?.popupAnchor?.[1] ?? -38;
      const offsetY = popup.options?.offset?.[1] ?? 7;
      const marginBottom =
        parseFloat(window.getComputedStyle(popupEl).marginBottom) || 20;
      const originBelowPx = Math.max(0, -anchorY - offsetY + marginBottom);
      scaleBox.style.transformOrigin = `50% calc(100% + ${originBelowPx}px)`;

      if (cleanups.has(popup)) {
        return;
      }

      const maxHeight = getPopupMaxHeight(map);
      if (maxHeight && popup.options.maxHeight !== maxHeight) {
        popup.options.maxHeight = maxHeight;
        popup.update();
      }

      const preventMultiTouchZoom = (event) => {
        if (event.touches && event.touches.length > 1) {
          event.preventDefault();
        }
      };

      const preventGestureZoom = (event) => {
        event.preventDefault();
      };

      popupEl.addEventListener('touchstart', preventMultiTouchZoom, {
        passive: false,
      });
      popupEl.addEventListener('touchmove', preventMultiTouchZoom, {
        passive: false,
      });
      popupEl.addEventListener('gesturestart', preventGestureZoom, {
        passive: false,
      });
      popupEl.addEventListener('gesturechange', preventGestureZoom, {
        passive: false,
      });

      cleanups.set(popup, () => {
        popupEl.removeEventListener('touchstart', preventMultiTouchZoom);
        popupEl.removeEventListener('touchmove', preventMultiTouchZoom);
        popupEl.removeEventListener('gesturestart', preventGestureZoom);
        popupEl.removeEventListener('gesturechange', preventGestureZoom);
      });
    };

    const handlePopupOpen = (event) => {
      attachGuards(event.popup);
    };

    const handlePopupClose = (event) => {
      const cleanup = cleanups.get(event.popup);
      if (cleanup) {
        cleanup();
        cleanups.delete(event.popup);
      }
    };

    map.on('zoomanim', handleZoomAnim);
    map.on('zoom', handleZoom);
    map.on('zoomend', handleZoom);
    map.on('popupopen', handlePopupOpen);
    map.on('popupclose', handlePopupClose);

    return () => {
      map.off('zoomanim', handleZoomAnim);
      map.off('zoom', handleZoom);
      map.off('zoomend', handleZoom);
      map.off('popupopen', handlePopupOpen);
      map.off('popupclose', handlePopupClose);
      for (const cleanup of cleanups.values()) {
        cleanup();
      }
      cleanups.clear();
    };
  }, [map]);

  return null;
}

/**
 * Centers the map on the user's GPS location by default on first fix,
 * and responds to explicit "Lokasi Saya" recenter requests.
 */
function UserGpsController({ userLocation, selectedReport, recenterTrigger }) {
  const map = useMap();
  const hasCenteredInitiallyRef = useRef(false);

  useEffect(() => {
    if (!userLocation || hasCenteredInitiallyRef.current || selectedReport) {
      return;
    }

    hasCenteredInitiallyRef.current = true;
    map.flyTo([userLocation.lat, userLocation.lng], USER_GPS_ZOOM, {
      animate: true,
      duration: 0.9,
    });
  }, [map, userLocation, selectedReport]);

  useEffect(() => {
    if (!recenterTrigger || !userLocation) {
      return;
    }

    map.flyTo([userLocation.lat, userLocation.lng], USER_GPS_ZOOM, {
      animate: true,
      duration: 0.8,
    });
  }, [map, recenterTrigger, userLocation]);

  return null;
}

/**
 * Keeps Leaflet's viewport synchronized when container dimensions change across breakpoints.
 */
function MapResizeSync() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    if (!container || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);

    return () => observer.disconnect();
  }, [map]);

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
    <div className="w-[200px] max-w-full space-y-1.5 p-0.5 sm:w-[230px]">
      <div className="space-y-1">
        <h3 className="break-words pr-5 text-[0.9rem] font-bold leading-snug text-[#111827] sm:text-[0.95rem]">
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
            className="h-24 w-full object-cover"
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
        <p className="break-words text-[0.825rem] leading-snug text-[#263C59]">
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
        className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-[20px] bg-[#263C59] px-3 py-1.5 text-center text-[0.75rem] font-semibold !text-[#E6DED4] no-underline transition duration-200 ease-out hover:bg-[#1e3048] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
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
  userLocation = null,
  gpsStatus = 'idle',
  onRequestGps,
}) {
  const markerRefs = useRef({});
  const userMarkerRef = useRef(null);
  const gpsFlyCleanupRef = useRef(null);
  const [recenterTrigger, setRecenterTrigger] = useState(0);
  const [focusTrigger, setFocusTrigger] = useState(0);

  useEffect(
    () => () => {
      gpsFlyCleanupRef.current?.();
    },
    []
  );

  const validReports = useMemo(
    () =>
      reports.filter(
        (item) =>
          Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng))
      ),
    [reports]
  );

  const initialCenter = useMemo(() => {
    if (userLocation) {
      return [userLocation.lat, userLocation.lng];
    }
    return DEFAULT_CENTER;
  }, [userLocation]);

  const handleRecenterClick = () => {
    if (userLocation) {
      setRecenterTrigger((prev) => prev + 1);
    }
    if (typeof onRequestGps === 'function') {
      onRequestGps();
    }
  };

  return (
    <div className="relative flex flex-col overflow-hidden rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] shadow-[0_2px_12px_rgba(17,24,39,0.06)] md:h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263C59]/10 bg-[#263C59] px-5 py-3.5 text-[#C8D9E6]">
        <div className="flex items-center gap-2.5">
          <MapPin className="h-4 w-4 text-[#AFC3D4]" aria-hidden="true" />
          <span className="text-[0.875rem] font-medium tracking-wide">
            {userLocation
              ? 'Peta Sebaran Genangan — Sekitar Lokasi GPS Anda'
              : gpsStatus === 'locating'
                ? 'Peta Sebaran Genangan — Mendeteksi Lokasi GPS...'
                : 'Peta Sebaran Genangan — Tangerang Selatan & Ciledug'}
          </span>
        </div>
        <span className="font-mono text-[0.75rem] text-[#AFC3D4]">
          {validReports.length} titik aktif
        </span>
      </div>

      <div className="relative h-[45vh] min-h-[280px] w-full md:h-full md:min-h-[480px] md:flex-1">
        <MapContainer
          center={initialCenter}
          zoom={userLocation ? USER_GPS_ZOOM : DEFAULT_ZOOM}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapResizeSync />
          <PopupBehaviorController />

          <UserGpsController
            userLocation={userLocation}
            selectedReport={selectedReport}
            recenterTrigger={recenterTrigger}
          />

          <MapFlyToController
            selectedReport={selectedReport}
            focusTrigger={focusTrigger}
            markerRefs={markerRefs}
          />

          {userLocation ? (
            <Marker
              position={[userLocation.lat, userLocation.lng]}
              icon={userLocationIcon}
              ref={userMarkerRef}
              eventHandlers={{
                click: (event) => {
                  const marker = userMarkerRef.current || event.target;
                  const map = marker?._map;
                  if (map && marker) {
                    gpsFlyCleanupRef.current?.();
                    gpsFlyCleanupRef.current = scheduleFlyToPopupCenter(
                      map,
                      marker,
                      userLocation.lat,
                      userLocation.lng,
                      USER_GPS_ZOOM
                    );
                  }
                },
              }}
            >
              <Popup maxWidth={240} minWidth={190} keepInView={false} autoPan={false}>
                <div className="space-y-1 p-0.5 text-[0.8rem] text-[#111827]">
                  <p className="font-semibold">Lokasi GPS Anda</p>
                  <p className="font-mono text-[0.72rem] text-[#263C59]">
                    {userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)}
                  </p>
                </div>
              </Popup>
            </Marker>
          ) : null}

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
                    setFocusTrigger((prev) => prev + 1);
                  },
                }}
              >
                <Popup maxWidth={240} minWidth={190} keepInView={false} autoPan={false}>
                  <ReportPopupContent report={report} lat={lat} lng={lng} />
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Corner GPS Recenter Button */}
        <button
          type="button"
          onClick={handleRecenterClick}
          disabled={gpsStatus === 'locating'}
          aria-label="Pusatkan peta ke lokasi GPS saya"
          title="Pusatkan ke lokasi GPS saya"
          className="pointer-events-auto absolute top-3 right-3 z-[20] inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] border border-[#263C59]/20 bg-[#E6DED4]/95 px-3.5 py-2 text-[0.75rem] font-semibold text-[#263C59] shadow-[0_2px_12px_rgba(17,24,39,0.14)] backdrop-blur-sm transition duration-200 hover:bg-[#E6DED4] hover:shadow-[0_6px_18px_rgba(17,24,39,0.16)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-wait disabled:opacity-75"
        >
          {gpsStatus === 'locating' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{gpsStatus === 'locating' ? 'Mencari GPS...' : 'Lokasi Saya'}</span>
        </button>

        {/* Corner Legend */}
        <aside
          aria-label="Legenda warna ketinggian air"
          className="pointer-events-auto absolute bottom-7 left-2 z-[20] rounded-[14px] border border-[#263C59]/18 bg-[#E6DED4]/92 px-2 py-1.5 text-[#111827] shadow-[0_2px_12px_rgba(17,24,39,0.12)] backdrop-blur-sm lg:bottom-3 lg:left-3 lg:rounded-[20px] lg:px-3.5 lg:py-2.5"
        >
          <div className="mb-1 flex items-center gap-1 text-[0.6rem] font-medium uppercase tracking-wider text-[#263C59] lg:mb-1.5 lg:gap-1.5 lg:text-[0.7rem]">
            <Layers className="h-3 w-3 text-[#6D89A6] lg:h-3.5 lg:w-3.5" aria-hidden="true" />
            <span>Keterangan Pin</span>
          </div>
          <ul className="space-y-0.5 lg:space-y-1">
            {LEGEND_ITEMS.map((key) => {
              const meta = WATER_LEVEL_META[key];
              return (
                <li key={key} className="flex items-center gap-1.5 text-[0.65rem] lg:gap-2 lg:text-[0.75rem]">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ring-2 ring-[#E6DED4] lg:h-2.5 lg:w-2.5 ${meta.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-[#111827]">
                    {meta.label}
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
