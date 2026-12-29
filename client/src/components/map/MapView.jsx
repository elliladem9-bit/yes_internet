import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { SmartImage } from '../common/SmartImage.jsx';

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const createMarkerIcon = (marker, active = false) =>
  L.divIcon({
    className: 'yi-map-marker-wrap',
    html: `<div class="yi-map-marker ${active ? 'yi-map-marker-active' : ''}">
        <div class="yi-map-marker-pin">
          ${marker.image ? `<img src="${escapeHtml(marker.image)}" alt="" />` : '<span>📍</span>'}
        </div>
        ${marker.price ? `<span class="yi-map-marker-label">${escapeHtml(marker.price)}</span>` : ''}
      </div>`,
    iconSize: [46, 56],
    iconAnchor: [23, 52],
    popupAnchor: [0, -48],
  });

const FitBounds = ({ markers, center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (markers.length > 1) {
      const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng]));
      map.fitBounds(bounds.pad(0.22), { animate: false });
    } else if (markers.length === 1) {
      map.setView([markers[0].lat, markers[0].lng], markers[0].zoom || 14, { animate: false });
    } else if (center) {
      map.setView(center, zoom || 6, { animate: false });
    }
  }, [map, markers, center, zoom]);
  return null;
};

const FlyToMarker = ({ marker }) => {
  const map = useMap();
  useEffect(() => {
    if (marker) map.flyTo([marker.lat, marker.lng], Math.max(marker.zoom || 15, map.getZoom()), { duration: 0.8 });
  }, [map, marker]);
  return null;
};

export const MapView = ({
  markers = [],
  center,
  zoom = 6,
  height = 'h-80',
  className = '',
  fit = true,
  focusMarker = null,
  scrollWheelZoom = false,
}) => {
  const validMarkers = useMemo(
    () =>
      markers
        .filter((m) => Number.isFinite(Number(m.lat)) && Number.isFinite(Number(m.lng)))
        .map((m) => ({ ...m, lat: Number(m.lat), lng: Number(m.lng) })),
    [markers]
  );

  const validCenter = useMemo(() => {
    if (center && Number.isFinite(Number(center[0])) && Number.isFinite(Number(center[1]))) {
      return [Number(center[0]), Number(center[1])];
    }
    if (validMarkers.length) return [validMarkers[0].lat, validMarkers[0].lng];
    return [36.8, 10.18];
  }, [center, validMarkers]);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 ${height} ${className}`}>
      <MapContainer
        center={validCenter}
        zoom={zoom}
        scrollWheelZoom={scrollWheelZoom}
        className="h-full w-full"
        style={{ zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {fit && <FitBounds markers={validMarkers} center={center} zoom={zoom} />}
        {focusMarker && <FlyToMarker marker={validMarkers.find((m) => String(m.id) === String(focusMarker))} />}
        {validMarkers.map((marker) => (
          <Marker
            key={marker.id ?? `${marker.lat}-${marker.lng}`}
            position={[marker.lat, marker.lng]}
            icon={createMarkerIcon(marker, String(marker.id) === String(focusMarker))}
            eventHandlers={{
              click: () => marker.onClick?.(marker),
            }}
          >
            <Popup minWidth={220} maxWidth={280}>
              <div className="w-60 font-sans">
                {marker.image && (
                  <SmartImage
                    src={marker.image}
                    alt={marker.title}
                    className="mb-2 h-28 w-full rounded-xl object-cover"
                    loading="lazy"
                  />
                )}
                <p className="text-sm font-bold leading-snug text-brand-navy">{marker.title}</p>
                {marker.subtitle && <p className="mt-0.5 text-xs text-slate-500">{marker.subtitle}</p>}
                {marker.address && (
                  <p className="mt-1.5 flex items-start gap-1 text-[11px] text-slate-500">
                    <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-brand-cyan" />
                    <span>{marker.address}</span>
                  </p>
                )}
                {marker.price && (
                  <p className="mt-2 text-sm font-extrabold text-brand-cyan">{marker.price}</p>
                )}
                {marker.coords && (
                  <p className="mt-1 flex items-center gap-1 font-mono text-[10px] text-slate-400">
                    <Navigation className="h-3 w-3" />
                    {marker.coords}
                  </p>
                )}
                {marker.href && (
                  <Link
                    to={marker.href}
                    className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-brand-cyan px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-brand-navy"
                  >
                    {marker.linkLabel || 'Voir la fiche'}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      {validMarkers.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-100/80 text-sm text-slate-500">
          {markerEmptyLabel()}
        </div>
      )}
    </div>
  );
};

const markerEmptyLabel = () => 'Aucune coordonnée à afficher';

export default MapView;
