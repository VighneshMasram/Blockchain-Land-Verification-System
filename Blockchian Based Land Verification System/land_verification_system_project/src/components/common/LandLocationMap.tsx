import L from "leaflet";
import type { GeoJsonObject } from "geojson";
import { useEffect, useMemo } from "react";
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Polygon,
  Polyline,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

type LandLocationMapProps = {
  latitude?: number | null;
  longitude?: number | null;
  landMap?: string | null;
  interactive?: boolean;
  drawingBoundary?: boolean;
  boundaryPoints?: [number, number][];
  onSelect?: (latitude: number, longitude: number) => void;
  onBoundaryPoint?: (latitude: number, longitude: number) => void;
};

const defaultCenter: [number, number] = [20.5937, 78.9629];

function parseBoundary(raw?: string | null): GeoJsonObject | null {
  if (!raw) return null;

  try {
    return JSON.parse(raw) as GeoJsonObject;
  } catch {
    return null;
  }
}

function MapClickHandler({
  enabled,
  drawingBoundary,
  onSelect,
  onBoundaryPoint,
}: {
  enabled: boolean;
  drawingBoundary: boolean;
  onSelect?: (latitude: number, longitude: number) => void;
  onBoundaryPoint?: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      if (!enabled) return;
      if (drawingBoundary) onBoundaryPoint?.(event.latlng.lat, event.latlng.lng);
      else onSelect?.(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapViewport({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, map, zoom]);

  return null;
}

export default function LandLocationMap({
  latitude,
  longitude,
  landMap,
  interactive = false,
  drawingBoundary = false,
  boundaryPoints = [],
  onSelect,
  onBoundaryPoint,
}: LandLocationMapProps) {
  const boundary = useMemo(() => parseBoundary(landMap), [landMap]);
  const hasLocation = latitude != null && longitude != null;
  const center = useMemo<[number, number]>(() => {
    if (hasLocation) return [latitude, longitude];
    if (boundary) {
      const bounds = L.geoJSON(boundary).getBounds();
      if (bounds.isValid()) {
        const point = bounds.getCenter();
        return [point.lat, point.lng];
      }
    }
    return defaultCenter;
  }, [boundary, hasLocation, latitude, longitude]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300">
      <MapContainer
        center={center}
        zoom={hasLocation ? 16 : boundary ? 15 : 5}
        scrollWheelZoom={interactive}
        className="h-72 w-full"
      >
        <MapViewport center={center} zoom={hasLocation ? 16 : boundary ? 15 : 5} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {boundary ? (
          <GeoJSON
            data={boundary}
            style={{ color: "#15803d", fillColor: "#4ade80", fillOpacity: 0.2 }}
          />
        ) : null}
        {boundaryPoints.length >= 3 ? (
          <Polygon
            positions={boundaryPoints}
            pathOptions={{ color: "#2563eb", fillColor: "#60a5fa", fillOpacity: 0.18 }}
          />
        ) : boundaryPoints.length ? (
          <Polyline positions={boundaryPoints} pathOptions={{ color: "#2563eb", dashArray: "6 6" }} />
        ) : null}
        {hasLocation ? (
          <CircleMarker
            center={[latitude, longitude]}
            radius={8}
            pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#dc2626", fillOpacity: 1 }}
          />
        ) : null}
        <MapClickHandler
          enabled={interactive}
          drawingBoundary={drawingBoundary}
          onSelect={onSelect}
          onBoundaryPoint={onBoundaryPoint}
        />
      </MapContainer>
    </div>
  );
}