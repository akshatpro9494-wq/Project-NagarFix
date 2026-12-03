import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { JABALPUR_CENTER, JABALPUR_LOCALITIES } from '../lib/jabalpur';

export interface MapMarkerItem {
  id: string;
  label: string;
  locality: string;
  lat: number;
  lng: number;
  status?: string;
}

interface LeafletMapProps {
  mode: 'picker' | 'explorer';
  selectedLat?: number;
  selectedLng?: number;
  onSelectCoordinates?: (lat: number, lng: number, nearestLocality?: string) => void;
  markers?: MapMarkerItem[];
  onMarkerClick?: (id: string) => void;
  selectedMarkerId?: string | null;
  heightClass?: string;
}

interface MarkerCluster {
  key: string;
  lat: number;
  lng: number;
  items: MapMarkerItem[];
}

function clusterMarkersForZoom(markers: MapMarkerItem[], zoom: number): MarkerCluster[] {
  if (zoom >= 14 || markers.length <= 1) {
    return markers.map((m) => ({ key: m.id, lat: m.lat, lng: m.lng, items: [m] }));
  }

  const gridSize = zoom <= 11 ? 0.018 : zoom <= 12 ? 0.011 : 0.006;
  const buckets = new Map<string, MapMarkerItem[]>();

  for (const m of markers) {
    const gx = Math.round(m.lat / gridSize);
    const gy = Math.round(m.lng / gridSize);
    const cellKey = `${gx}:${gy}`;
    const list = buckets.get(cellKey);
    if (list) list.push(m);
    else buckets.set(cellKey, [m]);
  }

  const clusters: MarkerCluster[] = [];
  for (const [key, items] of buckets.entries()) {
    const lat = items.reduce((sum, i) => sum + i.lat, 0) / items.length;
    const lng = items.reduce((sum, i) => sum + i.lng, 0) / items.length;
    clusters.push({ key, lat, lng, items });
  }
  return clusters;
}

export const LeafletMapPicker: React.FC<LeafletMapProps> = ({
  mode,
  selectedLat,
  selectedLng,
  onSelectCoordinates,
  markers = [],
  onMarkerClick,
  selectedMarkerId = null,
  heightClass = 'h-72',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinRef = useRef<L.CircleMarker | null>(null);
  const explorerLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectCoordinates);
  const onMarkerClickRef = useRef(onMarkerClick);
  const initialLatRef = useRef(selectedLat ?? JABALPUR_CENTER.lat);
  const initialLngRef = useRef(selectedLng ?? JABALPUR_CENTER.lng);

  const [tileError, setTileError] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(mode === 'picker' ? 14 : 12);

  useEffect(() => {
    onSelectRef.current = onSelectCoordinates;
  }, [onSelectCoordinates]);

  useEffect(() => {
    onMarkerClickRef.current = onMarkerClick;
  }, [onMarkerClick]);

  // Initialize Leaflet map instance strictly once per mode (never recreate on coordinate clicks)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const startLat = initialLatRef.current;
    const startLng = initialLngRef.current;

    const map = L.map(containerRef.current, {
      center: [startLat, startLng],
      zoom: mode === 'picker' ? 14 : 12,
      zoomControl: true,
      attributionControl: true,
    });

    const tileUrl = import.meta.env.VITE_OSM_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    const tileLayer = L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    });

    tileLayer.on('tileerror', () => setTileError(true));
    tileLayer.addTo(map);

    // Allow immediate pointer/touch interruption of programmatic pans/zooms
    map.on('dragstart zoomstart', () => {
      map.stop();
    });
    map.on('zoomend', () => {
      setZoomLevel(map.getZoom());
    });

    if (mode === 'picker') {
      const marker = L.circleMarker([startLat, startLng], {
        radius: 10,
        color: '#14283F',
        weight: 3,
        fillColor: '#087F8C',
        fillOpacity: 0.9,
      }).addTo(map);
      pinRef.current = marker;

      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        let nearest = '';
        let bestDist = Infinity;
        for (const loc of JABALPUR_LOCALITIES) {
          const d = Math.hypot(loc.lat - lat, loc.lng - lng);
          if (d < bestDist) {
            bestDist = d;
            nearest = loc.name;
          }
        }
        onSelectRef.current?.(Number(lat.toFixed(5)), Number(lng.toFixed(5)), nearest);
      });
    } else {
      explorerLayerRef.current = L.layerGroup().addTo(map);
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      pinRef.current = null;
      explorerLayerRef.current = null;
    };
  }, [mode]);

  // Update picker pin smoothly without recreating the map instance
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'picker' || !pinRef.current) return;
    if (typeof selectedLat !== 'number' || typeof selectedLng !== 'number') return;

    pinRef.current.setLatLng([selectedLat, selectedLng]);
    const current = map.getCenter();
    const dist = Math.hypot(current.lat - selectedLat, current.lng - selectedLng);
    if (dist > 0.0004) {
      const reduced = document.documentElement.dataset.motion === 'reduced';
      if (reduced) {
        map.setView([selectedLat, selectedLng], map.getZoom(), { animate: false });
      } else {
        map.panTo([selectedLat, selectedLng], { animate: true, duration: 0.28 });
      }
    }
  }, [mode, selectedLat, selectedLng]);

  // Render clustered/individual markers efficiently into existing layerGroup
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = explorerLayerRef.current;
    if (!map || mode !== 'explorer' || !layerGroup) return;

    layerGroup.clearLayers();
    const clusters = clusterMarkersForZoom(markers, zoomLevel);

    for (const cluster of clusters) {
      if (cluster.items.length > 1) {
        const count = cluster.items.length;
        const icon = L.divIcon({
          className: 'nf-map-cluster-icon',
          html: `<div style="width:34px;height:34px;border-radius:9999px;background:#087F8C;color:#ffffff;border:2.5px solid #14283F;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;box-shadow:0 2px 6px rgba(20,40,63,0.28);cursor:pointer;">${count}</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });
        const clusterMarker = L.marker([cluster.lat, cluster.lng], { icon });
        clusterMarker.bindTooltip(`${count} issues near ${cluster.items[0].locality}`, { direction: 'top' });
        clusterMarker.on('click', () => {
          const reduced = document.documentElement.dataset.motion === 'reduced';
          const nextZoom = Math.min(15, map.getZoom() + 2);
          if (reduced) map.setView([cluster.lat, cluster.lng], nextZoom, { animate: false });
          else map.flyTo([cluster.lat, cluster.lng], nextZoom, { duration: 0.35 });
        });
        clusterMarker.addTo(layerGroup);
      } else {
        const m = cluster.items[0];
        const isSelected = selectedMarkerId === m.id;
        const circle = L.circleMarker([m.lat, m.lng], {
          radius: isSelected ? 12 : 9,
          color: isSelected ? '#F4A340' : '#14283F',
          weight: isSelected ? 3 : 2,
          fillColor: m.status === 'resolved' ? '#16A34A' : '#087F8C',
          fillOpacity: isSelected ? 1 : 0.85,
        });
        circle.bindTooltip(`${m.locality}: ${m.label}`, { direction: 'top' });
        circle.on('click', () => onMarkerClickRef.current?.(m.id));
        circle.addTo(layerGroup);
      }
    }
  }, [markers, mode, selectedMarkerId, zoomLevel]);

  const focusLocality = (loc: (typeof JABALPUR_LOCALITIES)[number]) => {
    const map = mapRef.current;
    const reduced = document.documentElement.dataset.motion === 'reduced';
    if (map) {
      if (reduced) map.setView([loc.lat, loc.lng], 14, { animate: false });
      else map.flyTo([loc.lat, loc.lng], 14, { duration: 0.32 });
    }
    if (mode === 'picker') {
      pinRef.current?.setLatLng([loc.lat, loc.lng]);
      onSelectRef.current?.(loc.lat, loc.lng, loc.name);
    }
  };

  return (
    <div className="space-y-2">
      <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 bg-slate-100`}>
        <div ref={containerRef} className="w-full h-full z-0" aria-label="Interactive Jabalpur map" />
        {tileError && (
          <div className="absolute bottom-2 left-2 right-2 z-[400] bg-white/95 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700">
            Map tiles unavailable in current network; you can still select a Jabalpur locality below or use manual coordinates.
          </div>
        )}
      </div>

      {/* Accessible keyboard & offline alternative controls */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span className="font-medium text-[#14283F]">Quick Locality Center:</span>
        {JABALPUR_LOCALITIES.slice(0, 6).map((loc) => (
          <button
            key={loc.name}
            type="button"
            onClick={() => focusLocality(loc)}
            className="nf-tactile px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-[#E5F3F4] hover:border-[#087F8C] cursor-pointer"
          >
            {loc.name}
          </button>
        ))}
      </div>
    </div>
  );
};

export default LeafletMapPicker;
