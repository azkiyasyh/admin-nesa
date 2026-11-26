import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet.heat';
import { MAP_CENTER, MAP_DEFAULT_ZOOM } from '../lib/constants';
import { Flame, Info, Filter } from 'lucide-react';

export function PetaHeatmap({ heatmapPoints = [], days = 7, onDaysChange }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const heatLayerRef = useRef(null);

  const dayOptions = [
    { label: 'Hari Ini (24j)', value: 1 },
    { label: '7 Hari Terakhir', value: 7 },
    { label: '30 Hari Terakhir', value: 30 },
  ];

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: MAP_CENTER,
        zoom: MAP_DEFAULT_ZOOM,
        zoomControl: true,
      });

      // Default OpenStreetMap Leaflet Tiles
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Heatmap Layer
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (heatLayerRef.current) {
      mapInstanceRef.current.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    if (heatmapPoints && heatmapPoints.length > 0 && typeof L.heatLayer === 'function') {
      try {
        const heat = L.heatLayer(heatmapPoints, {
          radius: 18,
          blur: 15,
          maxZoom: 18,
          max: 1.0,
          gradient: {
            0.2: '#059669', // Emerald
            0.4: '#7F8C6A', // Sage
            0.6: '#EAB308', // Yellow
            0.8: '#F97316', // Orange
            1.0: '#EF4444', // Red
          },
        });
        heat.addTo(mapInstanceRef.current);
        heatLayerRef.current = heat;
      } catch (e) {
        console.error('Gagal merender leaflet heatLayer:', e);
      }
    }
  }, [heatmapPoints]);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
      {/* Header & Controls */}
      <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-gray-900">Heatmap Lintasan Jogging Track</h3>
            <span className="text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Flame className="w-3 h-3 text-rose-600" />
              Kepadatan Jalur
            </span>
          </div>
          <p className="text-xs text-gray-700 mt-0.5">
            Sebaran rute lari & jalan santai pengunjung di sekeliling hutan dan danau UNESA
          </p>
        </div>

        {/* Days Filter */}
        <div className="flex items-center gap-1 bg-gray-100/80 p-1 rounded-xl self-start sm:self-auto">
          {dayOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onDaysChange(opt.value)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                days === opt.value
                  ? 'bg-white text-forest shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative h-[480px] w-full">
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Floating Privacy Notice & Legend */}
        <div className="absolute bottom-4 left-4 z-20 bg-white/95 backdrop-blur-md p-3 rounded-xl border border-gray-200/80 shadow-md text-xs space-y-2 max-w-xs">
          <div className="flex items-center gap-2">
            <span className="text-gray-600 font-semibold">Intensitas:</span>
            <div className="flex items-center gap-1 text-[10px] text-gray-500">
              <span>Rendah</span>
              <div className="w-16 h-2 rounded bg-gradient-to-r from-emerald-500 via-yellow-400 to-red-500"></div>
              <span>Padat</span>
            </div>
          </div>
          <p className="text-[10px] text-gray-700 flex items-start gap-1 leading-tight">
            <Info className="w-3 h-3 text-gray-700 flex-shrink-0 mt-0.5" />
            Privasi terlindungi: koordinat dibulatkan 4 desimal sebelum agregasi visual.
          </p>
        </div>

        {/* Point Count Pill */}
        <div className="absolute top-4 right-4 z-20 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-gray-200/80 shadow-md text-xs font-semibold text-gray-700">
          {heatmapPoints.length} Titik Lintasan Terdeteksi
        </div>
      </div>
    </div>
  );
}
