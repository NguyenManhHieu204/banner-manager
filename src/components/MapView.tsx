'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CATEGORY_META, STATUS_META, Structure, parseImageUrls } from '@/types/structure';

interface MapViewProps {
  structures: Structure[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  pickMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (coords: { lat: number; lng: number }) => void;
}

export default function MapView({
  structures,
  selectedId,
  onSelect,
  pickMode = false,
  pickedCoords,
  onPickCoords,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([10.7769, 106.7009], 13);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: '&copy; Esri &mdash; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle map click for picking coordinates
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (pickMode && onPickCoords) {
        onPickCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickMode, onPickCoords]);

  // Render picked coordinate marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }

    if (pickedCoords) {
      pickMarkerRef.current = L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
        radius: 10,
        color: '#0f172a',
        weight: 2,
        fillColor: '#10b981',
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup('Vị trí đã chọn')
        .openPopup();
    }
  }, [pickedCoords]);

  // Render structure markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    structures.forEach((item) => {
      const cat = CATEGORY_META[item.category];
      const status = STATUS_META[item.status];
      const isSelected = item.id === selectedId;

      const marker = L.circleMarker([item.latitude, item.longitude], {
        radius: isSelected ? 11 : 8,
        color: isSelected ? '#0f172a' : '#ffffff',
        weight: isSelected ? 3 : 2,
        fillColor: cat.color,
        fillOpacity: 0.95,
      });

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`;
      const firstImage = parseImageUrls(item.image_url)[0];
      const imageHtml = firstImage
        ? `<img src="${firstImage}" alt="${item.title}" style="width:100%;max-height:130px;object-fit:cover;border-radius:6px;margin-top:6px;" />`
        : '';

      const popupHtml = `
        <div style="min-width:210px;font-family:sans-serif;">
          <div style="font-weight:700;font-size:14px;color:#0f172a;">${item.title}</div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">
            <span style="font-weight:600;color:${cat.color};">${cat.label}</span> &bull; ${status.label}
          </div>
          ${item.address ? `<div style="font-size:12px;color:#64748b;margin-top:4px;">${item.address}</div>` : ''}
          ${imageHtml}
          <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;margin-top:8px;padding:6px 10px;background:#059669;color:#fff;border-radius:6px;text-decoration:none;font-size:12px;font-weight:600;">
            Chỉ đường (Google Maps)
          </a>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => onSelect(item.id));
      marker.addTo(layer);

      if (isSelected) {
        map.setView([item.latitude, item.longitude], Math.max(map.getZoom(), 15), {
          animate: true,
        });
        marker.openPopup();
      }
    });
  }, [structures, selectedId, onSelect]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full z-0" />
      {pickMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] bg-slate-900/90 text-white text-xs sm:text-sm px-4 py-2 rounded-full shadow-lg pointer-events-none">
          Chạm vào bản đồ để chọn vị trí
        </div>
      )}
    </div>
  );
}
