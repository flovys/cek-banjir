import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { Clock, Droplets, MapPin } from 'lucide-react';
import { getWaterLevelMeta } from '../constants/waterLevels';

const DEFAULT_CENTER = [-6.2088, 106.8456];
const DEFAULT_ZOOM = 12;

export default function FloodMap({ reports = [] }) {
  const validReports = reports.filter(
    (item) => Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng))
  );

  return (
    <div className="relative overflow-hidden rounded-[20px] border border-[#263C59]/15 bg-[#E6DED4] shadow-[0_2px_12px_rgba(17,24,39,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263C59]/10 bg-[#263C59] px-5 py-3.5 text-[#C8D9E6]">
        <div className="flex items-center gap-2.5">
          <MapPin className="h-4 w-4 text-[#AFC3D4]" aria-hidden="true" />
          <span className="text-[0.875rem] font-medium tracking-wide">
            Peta Sebaran Genangan
          </span>
        </div>
        <span className="font-mono text-[0.75rem] text-[#AFC3D4]">
          {validReports.length} titik aktif
        </span>
      </div>

      <div className="h-[420px] w-full md:h-[520px]">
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

          {validReports.map((report) => {
            const levelMeta = getWaterLevelMeta(report.waterLevel);
            const lat = Number(report.lat);
            const lng = Number(report.lng);

            return (
              <Marker key={report.id} position={[lat, lng]}>
                <Popup>
                  <div className="min-w-[200px] space-y-2 p-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[0.95rem] font-semibold text-[#111827]">
                        {report.locationName}
                      </h3>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-[20px] border px-2.5 py-0.5 text-[0.75rem] font-medium ${levelMeta.badgeClass}`}
                    >
                      <Droplets className="h-3 w-3" aria-hidden="true" />
                      {levelMeta.label}
                    </span>

                    {report.description ? (
                      <p className="text-[0.875rem] leading-snug text-[#263C59]">
                        {report.description}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263C59]/10 pt-2 text-[0.75rem] text-[#6D89A6]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {report.timestampText || 'Baru saja'}
                      </span>
                      <span className="font-mono">
                        {lat.toFixed(4)}, {lng.toFixed(4)}
                      </span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
