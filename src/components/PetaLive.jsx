import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { OFFICIAL_POSTS, MAP_CENTER, MAP_DEFAULT_ZOOM, formatJakartaTime } from '../lib/constants';
import { Users, Navigation, Radio, Info } from 'lucide-react';

export function PetaLive({ liveLocations = [], posStats = [] }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const visitorLayerRef = useRef(null);
  const postLayerRef = useRef(null);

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

      // Create LayerGroups
      postLayerRef.current = L.layerGroup().addTo(map);
      visitorLayerRef.current = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Post Markers
  useEffect(() => {
    if (!postLayerRef.current) return;
    postLayerRef.current.clearLayers();

    OFFICIAL_POSTS.forEach((post) => {
      const stat = posStats.find((s) => s.pos_id === post.id);
      const checkins = stat?.total_checkins || 0;
      const completed = stat?.total_completed || 0;

      // Custom Post Pin
      const postIcon = L.divIcon({
        className: 'custom-post-pin',
        html: `
          <div style="
            background: #1E3B2F;
            color: #C8B48A;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 13px;
            border: 3px solid white;
            box-shadow: 0 4px 12px rgba(0,0,0,0.25);
            cursor: pointer;
            position: relative;
          ">
            <span>P${post.id}</span>
            <div style="
              position: absolute;
              bottom: -6px;
              left: 50%;
              transform: translateX(-50%);
              width: 0;
              height: 0;
              border-left: 5px solid transparent;
              border-right: 5px solid transparent;
              border-top: 6px solid #1E3B2F;
            "></div>
          </div>
        `,
        iconSize: [38, 44],
        iconAnchor: [19, 44],
        popupAnchor: [0, -44],
      });

      const marker = L.marker([post.lat, post.lng], { icon: postIcon });

      // Popup Content (F3.1)
      marker.bindPopup(`
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 200px;">
          <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f0f0f0; padding-bottom: 6px; margin-bottom: 8px;">
            <span style="font-size: 11px; font-weight: 700; color: #7F8C6A; text-transform: uppercase;">${post.spot_id}</span>
            <span style="font-size: 11px; background: #f5f0e6; color: #1E3B2F; padding: 2px 6px; border-radius: 999px; font-weight: 600;">Pos ${post.id}</span>
          </div>
          <h4 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 800; color: #1E3B2F;">${post.name}</h4>
          <p style="margin: 0 0 10px 0; font-size: 12px; color: #666;">${post.title}</p>
          <div style="background: #f8faf9; border-radius: 8px; padding: 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; text-align: center;">
            <div>
              <div style="font-size: 10px; color: #888;">Check-in</div>
              <div style="font-size: 16px; font-weight: 800; color: #1E3B2F;">${checkins}</div>
            </div>
            <div>
              <div style="font-size: 10px; color: #888;">Selesai</div>
              <div style="font-size: 16px; font-weight: 800; color: #7F8C6A;">${completed}</div>
            </div>
          </div>
        </div>
      `);

      postLayerRef.current.addLayer(marker);
    });
  }, [posStats]);

  // Update Visitor Live Markers (F3.2, F3.3)
  useEffect(() => {
    if (!visitorLayerRef.current) return;
    visitorLayerRef.current.clearLayers();

    const activeCutoff = Date.now() - 30 * 60 * 1000;
    const recentThreshold = Date.now() - 3 * 60 * 1000;

    liveLocations.forEach((loc) => {
      const updatedTime = new Date(loc.updated_at).getTime();
      // Hide marker if older than 30 minutes
      if (updatedTime < activeCutoff) return;
      const isLiveGps = updatedTime >= recentThreshold;
      const dotColor = isLiveGps ? '#059669' : '#D97706';

      const visitorIcon = L.divIcon({
        className: 'custom-visitor-pin',
        html: `
          <div style="position: relative; width: 22px; height: 22px; cursor: pointer;">
            ${
              isLiveGps
                ? `<div style="
              position: absolute;
              width: 100%;
              height: 100%;
              border-radius: 50%;
              background: ${dotColor};
              opacity: 0.6;
              animation: ping-slow 2s cubic-bezier(0, 0, 0.2, 1) infinite;
            "></div>`
                : ''
            }
            <div style="
              position: relative;
              width: 16px;
              height: 16px;
              top: 3px;
              left: 3px;
              border-radius: 50%;
              background: ${dotColor};
              border: 2px solid white;
              box-shadow: 0 2px 6px rgba(0,0,0,0.3);
            "></div>
          </div>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        popupAnchor: [0, -12],
      });

      const marker = L.marker([loc.lat, loc.lng], { icon: visitorIcon });

      marker.bindPopup(`
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; font-size: 12px; min-width: 150px;">
          <div style="font-weight: 700; color: #1E3B2F; margin-bottom: 2px;">
            ${loc.display_name || 'Pengunjung'}
          </div>
          <div style="color: #666; font-size: 11px;">
            ID: <span style="font-family: monospace;">${loc.visitor_id}</span>
          </div>
          <div style="color: ${dotColor}; font-size: 10px; font-weight: 600; margin-top: 4px;">
            ● ${isLiveGps ? 'Aktif' : 'Bermain di Pos / Jeda GPS'} (${formatJakartaTime(loc.updated_at)})
          </div>
        </div>
      `);

      visitorLayerRef.current.addLayer(marker);
    });
  }, [liveLocations]);

  // Recenter map helper
  const handleRecenter = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(MAP_CENTER, MAP_DEFAULT_ZOOM, { animate: true });
    }
  };

  return (
    <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-[560px]">
      {/* Map Header Overlay */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
        {/* Active Visitors pill */}
        <div className="pointer-events-auto bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl border border-gray-200/80 shadow-md flex items-center gap-2 text-xs font-bold text-forest">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <Users className="w-4 h-4 text-emerald-600" />
          <span>{liveLocations.length} Pengunjung Aktif di Hutan</span>
          <span className="text-[10px] text-gray-700 font-normal border-l border-gray-200 pl-2 ml-1">
            (Filter &lt; 30 menit)
          </span>
        </div>

        {/* Action button */}
        <button
          onClick={handleRecenter}
          className="pointer-events-auto bg-white/95 backdrop-blur-md hover:bg-forest hover:text-white text-gray-700 px-3 py-2 rounded-xl border border-gray-200/80 shadow-md text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Fokus Hutan UNESA</span>
        </button>
      </div>

      {/* Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-10" />

      {/* Map Legend Overlay */}
      <div className="absolute bottom-4 left-4 z-20 bg-white/95 backdrop-blur-md p-2.5 rounded-xl border border-gray-200/80 shadow-md text-xs space-y-1.5 pointer-events-auto">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-forest border-2 border-white shadow-sm flex items-center justify-center text-[8px] text-sand font-bold">
            P
          </span>
          <span className="font-semibold text-gray-700">6 Pos Stan Acara</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-emerald-500 border border-white shadow-sm"></span>
          <span className="text-gray-600">Pengunjung Live (Realtime)</span>
        </div>
      </div>
    </div>
  );
}
