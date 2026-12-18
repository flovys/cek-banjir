import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Crosshair,
  Droplets,
  Loader2,
  Map as MapIcon,
  MapPin,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  WATER_LEVEL_META,
  getWaterLevelMeta,
} from '../constants/waterLevels';
import { isFirebaseConfigured } from '../services/firebase';
import {
  WATER_LEVELS,
  createReport,
  updateReport,
} from '../services/reportService';
import {
  formatWibTimestamp,
  getDataUrlByteSize,
  processReportImage,
} from '../utils/imageHelper';
import { getReportPhotoUrl, canManageReport } from '../utils/reportHelpers';

const DEFAULT_MAP_CENTER = [-6.2415, 106.6621];
const MINI_MAP_ZOOM = 15;

const WATER_LEVEL_DESCRIPTIONS = {
  semata_kaki: 'Kendaraan masih dapat melintas perlahan',
  selutut: 'Motor berisiko mogok, hindari jalur',
  tidak_bisa_lewat: 'Akses terputus, cari rute alternatif',
};

const pickerIconCache = new Map();

/**
 * Creates a cached custom SVG Leaflet pin icon matching the chosen water level.
 */
function getPickerMarkerIcon(waterLevel) {
  const key = waterLevel || 'semata_kaki';
  if (pickerIconCache.has(key)) {
    return pickerIconCache.get(key);
  }

  const { pinColor } = getWaterLevelMeta(key);
  const html = `
    <div style="width:44px;height:44px;display:flex;align-items:flex-end;justify-content:center;filter:drop-shadow(0 3px 6px rgba(17,24,39,0.28));">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 42" width="34" height="42" aria-hidden="true">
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
    className: 'coastal-picker-pin',
    iconSize: [44, 44],
    iconAnchor: [22, 42],
  });

  pickerIconCache.set(key, icon);
  return icon;
}

/**
 * Handles Leaflet sizing, map clicks, and external coordinate updates inside the mini map.
 */
function MiniMapController({ lat, lng, hasValidCoords, onPickCoordinates }) {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (hasValidCoords) {
      map.setView([lat, lng], Math.max(map.getZoom(), MINI_MAP_ZOOM), {
        animate: true,
      });
    }
  }, [map, lat, lng, hasValidCoords]);

  useMapEvents({
    click(event) {
      onPickCoordinates(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

/**
 * Reusable flood report submission form (Firestore POST via createReport).
 */
export default function ReportForm({
  initialReport = null,
  onCancel = () => {},
  onSuccess = () => {},
  cancelLabel = 'Batal',
  initialUserLocation = null,
  resetTrigger = 0,
  onSubmittingChange,
  currentUser = null,
  isAdmin = false,
  className = '',
}) {
  const isEditMode = Boolean(initialReport?.id);
  const [locationName, setLocationName] = useState(
    () => initialReport?.locationName || ''
  );
  const [waterLevel, setWaterLevel] = useState(() =>
    WATER_LEVELS.includes(initialReport?.waterLevel)
      ? initialReport.waterLevel
      : 'semata_kaki'
  );
  const [description, setDescription] = useState(
    () => initialReport?.description || ''
  );
  const [latInput, setLatInput] = useState(() =>
    Number.isFinite(Number(initialReport?.lat)) ? String(initialReport.lat) : ''
  );
  const [lngInput, setLngInput] = useState(() =>
    Number.isFinite(Number(initialReport?.lng)) ? String(initialReport.lng) : ''
  );

  const [photoDataUrl, setPhotoDataUrl] = useState(() =>
    getReportPhotoUrl(initialReport)
  );
  const [photoTimestamp, setPhotoTimestamp] = useState(
    () => initialReport?.timestampText || ''
  );
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const [isLocating, setIsLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [showMiniMap, setShowMiniMap] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const fileInputRef = useRef(null);

  const parsedLat = latInput.trim() === '' ? Number.NaN : Number(latInput);
  const parsedLng = lngInput.trim() === '' ? Number.NaN : Number(lngInput);
  const hasValidCoords =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const miniMapCenter = useMemo(() => {
    if (hasValidCoords) {
      return [parsedLat, parsedLng];
    }
    if (initialUserLocation) {
      return [initialUserLocation.lat, initialUserLocation.lng];
    }
    return DEFAULT_MAP_CENTER;
  }, [hasValidCoords, parsedLat, parsedLng, initialUserLocation]);

  const photoSizeKb = useMemo(() => {
    if (!photoDataUrl) return 0;
    return Math.max(1, Math.round(getDataUrlByteSize(photoDataUrl) / 1024));
  }, [photoDataUrl]);

  useEffect(() => {
    if (typeof onSubmittingChange === 'function') {
      onSubmittingChange(isSubmitting);
    }
  }, [isSubmitting, onSubmittingChange]);

  useEffect(() => {
    if (!resetTrigger && !initialReport) return;

    if (initialReport) {
      setLocationName(initialReport.locationName || '');
      setWaterLevel(
        WATER_LEVELS.includes(initialReport.waterLevel)
          ? initialReport.waterLevel
          : 'semata_kaki'
      );
      setDescription(initialReport.description || '');
      setLatInput(
        Number.isFinite(Number(initialReport.lat))
          ? String(initialReport.lat)
          : ''
      );
      setLngInput(
        Number.isFinite(Number(initialReport.lng))
          ? String(initialReport.lng)
          : ''
      );
      setPhotoDataUrl(getReportPhotoUrl(initialReport));
      setPhotoTimestamp(initialReport.timestampText || '');
    } else {
      setLocationName('');
      setWaterLevel('semata_kaki');
      setDescription('');
      setLatInput('');
      setLngInput('');
      setPhotoDataUrl('');
      setPhotoTimestamp('');
    }

    setIsProcessingPhoto(false);
    setPhotoError('');
    setIsLocating(false);
    setGpsError('');
    setShowMiniMap(false);
    setFieldErrors({});
    setIsSubmitting(false);
    setSubmitError('');
  }, [resetTrigger, initialReport]);

  const updateCoordinates = (nextLat, nextLng) => {
    setLatInput(Number(nextLat).toFixed(6));
    setLngInput(Number(nextLng).toFixed(6));
    setGpsError('');
    setFieldErrors((prev) => ({ ...prev, coordinates: '' }));
  };

  const handleGetCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        'Browser Anda tidak mendukung fitur GPS. Silakan pilih titik lewat peta mini.'
      );
      return;
    }

    setIsLocating(true);
    setGpsError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateCoordinates(position.coords.latitude, position.coords.longitude);
        setIsLocating(false);
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setGpsError(
            'Izin lokasi ditolak. Aktifkan izin lokasi browser atau pilih titik di peta mini.'
          );
        } else if (error.code === error.TIMEOUT) {
          setGpsError(
            'Waktu pencarian GPS habis. Coba lagi atau pilih titik di peta mini.'
          );
        } else {
          setGpsError(
            'Lokasi GPS tidak tersedia saat ini. Gunakan peta mini untuk menandai lokasi.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsProcessingPhoto(true);
    setPhotoError('');

    try {
      const processedBase64 = await processReportImage(file);
      setPhotoDataUrl(processedBase64);
      setPhotoTimestamp(formatWibTimestamp(new Date()));
    } catch (err) {
      setPhotoError(
        err?.message || 'Gagal memproses foto. Silakan pilih gambar lain.'
      );
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoDataUrl('');
    setPhotoTimestamp('');
    setPhotoError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!locationName.trim()) {
      errors.locationName = 'Nama lokasi atau patokan jalan wajib diisi.';
    }

    if (!WATER_LEVELS.includes(waterLevel)) {
      errors.waterLevel = 'Pilih salah satu kategori ketinggian air.';
    }

    if (!hasValidCoords) {
      errors.coordinates =
        'Titik koordinat (lat, lng) wajib diisi via GPS atau peta mini.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    if (isProcessingPhoto) {
      setSubmitError('Tunggu proses kompresi foto selesai sebelum mengirim.');
      return;
    }

    if (!validateForm()) {
      return;
    }

    if (!isFirebaseConfigured) {
      setSubmitError(
        'Konfigurasi Firebase belum diisi (.env.local). Laporan tidak dapat dikirim ke Firestore.'
      );
      return;
    }

    if (!isEditMode && !currentUser?.uid) {
      setSubmitError(
        'Silakan masuk dengan akun Google terlebih dahulu untuk mengirim laporan.'
      );
      return;
    }

    if (isEditMode && !canManageReport(initialReport, currentUser, isAdmin)) {
      setSubmitError(
        'Anda tidak memiliki izin untuk mengedit laporan banjir ini.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        locationName: locationName.trim(),
        waterLevel,
        description: description.trim(),
        lat: parsedLat,
        lng: parsedLng,
        imageUrl: photoDataUrl,
        timestampText:
          photoTimestamp ||
          initialReport?.timestampText ||
          formatWibTimestamp(new Date()),
      };

      const savedReport = isEditMode
        ? await updateReport(initialReport.id, payload)
        : await createReport(payload, currentUser);

      await onSuccess(savedReport);
    } catch (err) {
      setSubmitError(
        err?.message ||
          (isEditMode
            ? 'Gagal memperbarui laporan. Periksa koneksi internet lalu coba lagi.'
            : 'Gagal mengirim laporan ke server. Periksa koneksi internet lalu coba lagi.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`flex flex-col ${className}`}
    >
      <div className="space-y-5">
        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[20px] border border-[#C24E4A]/45 bg-[#C24E4A]/15 px-4 py-3 text-[0.875rem] text-[#7B2825]"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#C24E4A]"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        ) : null}

        {/* 1. Nama Lokasi / Patokan Jalan */}
        <div>
          <label
            htmlFor="report-location-name"
            className="mb-1.5 block text-[0.875rem] font-medium text-[#111827]"
          >
            Nama Lokasi / Patokan Jalan{' '}
            <span className="text-[#C24E4A]" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="report-location-name"
            type="text"
            required
            value={locationName}
            onChange={(event) => {
              setLocationName(event.target.value);
              if (fieldErrors.locationName) {
                setFieldErrors((prev) => ({ ...prev, locationName: '' }));
              }
            }}
            placeholder="Contoh: Jl. Ciledug Raya depan Pasar Lembang"
            className={`min-h-[44px] w-full rounded-[20px] border bg-[#FAF7F2] px-4 py-2.5 text-[0.95rem] text-[#111827] placeholder:text-[#6D89A6] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] ${
              fieldErrors.locationName
                ? 'border-[#C24E4A]'
                : 'border-[#6D89A6]/50'
            }`}
          />
          {fieldErrors.locationName ? (
            <p className="mt-1.5 text-[0.8rem] font-medium text-[#C24E4A]">
              {fieldErrors.locationName}
            </p>
          ) : null}
        </div>

        {/* 2. Pilihan Ketinggian Air */}
        <fieldset>
          <legend className="mb-2 block text-[0.875rem] font-medium text-[#111827]">
            Ketinggian Air{' '}
            <span className="text-[#C24E4A]" aria-hidden="true">
              *
            </span>
          </legend>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {WATER_LEVELS.map((levelKey) => {
              const meta = WATER_LEVEL_META[levelKey];
              const isSelected = waterLevel === levelKey;

              return (
                <label
                  key={levelKey}
                  className={`flex cursor-pointer flex-col gap-1 rounded-[20px] border p-3.5 transition duration-200 ease-out ${
                    isSelected
                      ? 'border-[#263C59] bg-[#C8D9E6]/80 shadow-[0_2px_12px_rgba(17,24,39,0.08)] ring-2 ring-[#263C59]/25'
                      : 'border-[#6D89A6]/35 bg-[#FAF7F2]/75 hover:border-[#263C59]/45 hover:bg-[#C8D9E6]/35'
                  }`}
                >
                  <input
                    type="radio"
                    name="waterLevel"
                    value={levelKey}
                    checked={isSelected}
                    onChange={() => {
                      setWaterLevel(levelKey);
                      if (fieldErrors.waterLevel) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          waterLevel: '',
                        }));
                      }
                    }}
                    className="sr-only"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[0.875rem] font-semibold text-[#111827]">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-[#E6DED4] ${meta.dotClass}`}
                        aria-hidden="true"
                      />
                      <span>{meta.label}</span>
                    </span>
                    <Droplets
                      className="h-3.5 w-3.5 shrink-0 text-[#6D89A6]"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="text-[0.75rem] leading-snug text-[#263C59]">
                    {WATER_LEVEL_DESCRIPTIONS[levelKey]}
                  </span>
                </label>
              );
            })}
          </div>
          {fieldErrors.waterLevel ? (
            <p className="mt-1.5 text-[0.8rem] font-medium text-[#C24E4A]">
              {fieldErrors.waterLevel}
            </p>
          ) : null}
        </fieldset>

        {/* 3. Titik Koordinat + GPS + Peta Mini */}
        <div className="rounded-[20px] border border-[#263C59]/14 bg-[#C8D9E6]/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-[#111827]">
              <MapPin
                className="h-4 w-4 text-[#263C59]"
                aria-hidden="true"
              />
              <span>
                Titik Koordinat{' '}
                <span className="text-[#C24E4A]" aria-hidden="true">
                  *
                </span>
              </span>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGetCurrentLocation}
                disabled={isLocating || isSubmitting}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] bg-[#263C59] px-4 py-2 text-[0.8rem] font-semibold text-[#E6DED4] transition duration-200 ease-out hover:bg-[#1e3048] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLocating ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {isLocating ? 'Mencari GPS...' : 'Ambil Lokasi GPS Saya'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowMiniMap((prev) => !prev)}
                aria-expanded={showMiniMap}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[20px] border-[1.5px] border-[#6D89A6] bg-[#E6DED4] px-4 py-2 text-[0.8rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/35 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {showMiniMap ? 'Tutup Peta Mini' : 'Pilih di Peta Mini'}
                </span>
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="report-lat"
                className="mb-1 block text-[0.75rem] font-medium uppercase tracking-wider text-[#263C59]"
              >
                Latitude (lat)
              </label>
              <input
                id="report-lat"
                type="number"
                step="any"
                value={latInput}
                onChange={(event) => {
                  setLatInput(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, coordinates: '' }));
                }}
                placeholder="-6.241500"
                className={`min-h-[44px] w-full rounded-[20px] border bg-[#FAF7F2] px-3.5 py-2 font-mono text-[0.85rem] text-[#111827] placeholder:text-[#6D89A6]/80 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] ${
                  fieldErrors.coordinates
                    ? 'border-[#C24E4A]'
                    : 'border-[#6D89A6]/50'
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="report-lng"
                className="mb-1 block text-[0.75rem] font-medium uppercase tracking-wider text-[#263C59]"
              >
                Longitude (lng)
              </label>
              <input
                id="report-lng"
                type="number"
                step="any"
                value={lngInput}
                onChange={(event) => {
                  setLngInput(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, coordinates: '' }));
                }}
                placeholder="106.662100"
                className={`min-h-[44px] w-full rounded-[20px] border bg-[#FAF7F2] px-3.5 py-2 font-mono text-[0.85rem] text-[#111827] placeholder:text-[#6D89A6]/80 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] ${
                  fieldErrors.coordinates
                    ? 'border-[#C24E4A]'
                    : 'border-[#6D89A6]/50'
                }`}
              />
            </div>
          </div>

          {gpsError ? (
            <p className="mt-2 text-[0.8rem] font-medium text-[#C24E4A]">
              {gpsError}
            </p>
          ) : null}

          {fieldErrors.coordinates ? (
            <p className="mt-2 text-[0.8rem] font-medium text-[#C24E4A]">
              {fieldErrors.coordinates}
            </p>
          ) : null}

          {showMiniMap ? (
            <div className="mt-3 overflow-hidden rounded-[20px] border border-[#263C59]/20 bg-[#E6DED4]">
              <div className="flex items-center justify-between border-b border-[#263C59]/10 bg-[#263C59]/90 px-3.5 py-2 text-[0.75rem] text-[#E6DED4]">
                <span>
                  Klik pada peta atau geser pin untuk menentukan lokasi manual
                </span>
                {hasValidCoords ? (
                  <span className="font-mono text-[#AFC3D4]">
                    {parsedLat.toFixed(4)}, {parsedLng.toFixed(4)}
                  </span>
                ) : null}
              </div>
              <div className="h-[240px] w-full">
                <MapContainer
                  center={miniMapCenter}
                  zoom={MINI_MAP_ZOOM}
                  scrollWheelZoom
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MiniMapController
                    lat={parsedLat}
                    lng={parsedLng}
                    hasValidCoords={hasValidCoords}
                    onPickCoordinates={updateCoordinates}
                  />
                  {hasValidCoords ? (
                    <Marker
                      position={[parsedLat, parsedLng]}
                      icon={getPickerMarkerIcon(waterLevel)}
                      draggable
                      eventHandlers={{
                        dragend(event) {
                          const pos = event.target.getLatLng();
                          updateCoordinates(pos.lat, pos.lng);
                        },
                      }}
                    />
                  ) : null}
                </MapContainer>
              </div>
            </div>
          ) : null}
        </div>

        {/* 4. Deskripsi Kondisi */}
        <div>
          <label
            htmlFor="report-description"
            className="mb-1.5 block text-[0.875rem] font-medium text-[#111827]"
          >
            Deskripsi Kondisi{' '}
            <span className="text-[0.75rem] font-normal text-[#6D89A6]">
              (Opsional)
            </span>
          </label>
          <textarea
            id="report-description"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Jelaskan kondisi arus air, kendaraan yang masih bisa lewat, atau jalur alternatif..."
            className="w-full rounded-[20px] border border-[#6D89A6]/50 bg-[#FAF7F2] px-4 py-2.5 text-[0.925rem] text-[#111827] placeholder:text-[#6D89A6] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4]"
          />
        </div>

        {/* 5. Upload Foto + Preview Hasil Watermark */}
        <div>
          <label
            htmlFor="report-photo"
            className="mb-1.5 block text-[0.875rem] font-medium text-[#111827]"
          >
            Upload Foto Kondisi{' '}
            <span className="text-[0.75rem] font-normal text-[#6D89A6]">
              (Opsional — otomatis dikompres &lt; 250KB + watermark waktu)
            </span>
          </label>

          <input
            ref={fileInputRef}
            id="report-photo"
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="sr-only"
          />

          {!photoDataUrl ? (
            <label
              htmlFor="report-photo"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border border-dashed border-[#6D89A6]/60 bg-[#C8D9E6]/30 px-4 py-6 text-center transition duration-200 hover:border-[#263C59] hover:bg-[#C8D9E6]/50"
            >
              {isProcessingPhoto ? (
                <>
                  <Loader2
                    className="h-6 w-6 animate-spin text-[#263C59]"
                    aria-hidden="true"
                  />
                  <span className="text-[0.875rem] font-medium text-[#263C59]">
                    Mengompres foto dan menempelkan watermark waktu...
                  </span>
                </>
              ) : (
                <>
                  <div className="flex h-11 w-11 items-center justify-center rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] text-[#263C59]">
                    <Camera className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-[#263C59]">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>Pilih atau Ambil Foto Lapangan</span>
                    </span>
                    <p className="mt-0.5 text-[0.75rem] text-[#6D89A6]">
                      Maksimal lebar 800px • JPEG kualitas 0.7 • Watermark cekBanjir WIB
                    </p>
                  </div>
                </>
              )}
            </label>
          ) : (
            <div className="overflow-hidden rounded-[20px] border border-[#263C59]/18 bg-[#FAF7F2]">
              <div className="relative bg-[#111827]/10">
                <img
                  src={photoDataUrl}
                  alt="Preview foto laporan dengan watermark timestamp"
                  className="max-h-60 w-full object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263C59]/12 px-4 py-2.5 text-[0.8rem]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#22583F]">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#469A72]"
                    aria-hidden="true"
                  />
                  <span>Watermark aktif</span>
                  <span className="font-mono text-[0.75rem] text-[#6D89A6]">
                    ({photoSizeKb} KB / 250 KB)
                  </span>
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="report-photo"
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[20px] border border-[#6D89A6]/50 px-3.5 py-2 text-[0.775rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#C8D9E6]/50"
                  >
                    Ganti Foto
                  </label>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[20px] border border-[#C24E4A]/40 px-3.5 py-2 text-[0.775rem] font-medium text-[#7B2825] transition duration-200 hover:bg-[#C24E4A]/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {photoError ? (
            <p className="mt-1.5 text-[0.8rem] font-medium text-[#C24E4A]">
              {photoError}
            </p>
          ) : null}
        </div>
      </div>

      {/* Form Footer Actions */}
      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#263C59]/12 pt-4">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onCancel}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[20px] border-[1.5px] border-[#6D89A6] px-5 py-2.5 text-[0.875rem] font-medium text-[#263C59] transition duration-200 hover:bg-[#AFC3D4]/30 focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cancelLabel}
        </button>

        <button
          type="submit"
          disabled={isSubmitting || isProcessingPhoto}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[20px] bg-[#263C59] px-5 py-2.5 text-[0.875rem] font-semibold text-[#E6DED4] transition duration-200 ease-out hover:bg-[#1e3048] hover:shadow-[0_6px_18px_rgba(17,24,39,0.12)] active:-translate-y-[1px] focus:outline-none focus:ring-2 focus:ring-[#111827] focus:ring-offset-2 focus:ring-offset-[#E6DED4] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>
                {isEditMode ? 'Menyimpan Perubahan...' : 'Mengirim Laporan...'}
              </span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isEditMode ? 'Simpan Perubahan' : 'Kirim Laporan'}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
