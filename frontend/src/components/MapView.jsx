import { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Navigation } from 'lucide-react';

// Fix default Leaflet marker assets under Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const createColoredPin = (colorHex, label) =>
  L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;">
      <span style="background:${colorHex};color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);">${label}</span>
      <span style="width:12px;height:12px;border-radius:9999px;background:${colorHex};border:2px solid #fff;margin-top:2px;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></span>
    </div>`,
    iconSize: [80, 34],
    iconAnchor: [40, 32],
  });

const customerPin = createColoredPin('#2563eb', 'Customer');
const techPin = createColoredPin('#059669', 'Technician');

const RecenterMap = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
};

const ClickPicker = ({ onPick }) => {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

/**
 * Reusable OpenStreetMap / React-Leaflet Map component.
 * Supports:
 * 1) Interactive location picking (`selectable=true`, `lat`, `lng`, `onLocationChange`)
 * 2) Live tracking view (`customerCoords: [lat, lng]`, `technicianCoords: [lat, lng]`, `showNavigate`)
 */
const MapView = ({
  lat,
  lng,
  selectable = false,
  onLocationChange,
  customerCoords,
  technicianCoords,
  showNavigate = false,
  heightClass = 'h-64',
}) => {
  const defaultLat = Number(lat) || customerCoords?.[0] || 28.6139;
  const defaultLng = Number(lng) || customerCoords?.[1] || 77.209;
  const center = [defaultLat, defaultLng];

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation || !onLocationChange) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onLocationChange(
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6))
        );
      },
      () => {
        // Geolocation denied/unavailable; user can click map manually
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const navLat = customerCoords?.[0] || defaultLat;
  const navLng = customerCoords?.[1] || defaultLng;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {selectable && onLocationChange && (
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 font-medium transition"
            >
              <Crosshair className="w-3.5 h-3.5" />
              Use GPS Location
            </button>
            <span>or click anywhere on map ({defaultLat.toFixed(4)}, {defaultLng.toFixed(4)})</span>
          </div>
        )}

        {showNavigate && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${navLat},${navLng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold shadow-sm transition"
          >
            <Navigation className="w-3.5 h-3.5" />
            Navigate in Google Maps
          </a>
        )}
      </div>

      <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-slate-200`}>
        <MapContainer center={center} zoom={13} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterMap center={center} />

          {selectable && onLocationChange && (
            <>
              <ClickPicker onPick={onLocationChange} />
              <Marker position={[defaultLat, defaultLng]}>
                <Popup>Selected Location</Popup>
              </Marker>
            </>
          )}

          {!selectable && customerCoords && (
            <Marker position={customerCoords} icon={customerPin}>
              <Popup>Customer Service Location</Popup>
            </Marker>
          )}

          {!selectable && technicianCoords && (
            <Marker position={technicianCoords} icon={techPin}>
              <Popup>Technician Current Location</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapView;
