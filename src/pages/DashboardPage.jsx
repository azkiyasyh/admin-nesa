import React, { useState, useRef, useCallback } from 'react';
import { useAdminData } from '../hooks/useAdminData';
import { useRealtime } from '../hooks/useRealtime';
import { useAuth } from '../hooks/useAuth';
import { Navbar } from '../components/Navbar';
import { KartuRingkasan } from '../components/KartuRingkasan';
import { ChartPos } from '../components/ChartPos';
import { ChartTimeline } from '../components/ChartTimeline';
import { ChartHourly } from '../components/ChartHourly';
import { PetaLive } from '../components/PetaLive';
import { Park3DPlayerMap } from '../components/Park3DPlayerMap';
import { PetaHeatmap } from '../components/PetaHeatmap';
import { TabelPos } from '../components/TabelPos';
import { TabelJogging } from '../components/TabelJogging';
import { TabelProgressPengunjung } from '../components/TabelProgressPengunjung';
import { FeedAktivitas } from '../components/FeedAktivitas';
import { ErrorMessage } from '../components/ErrorMessage';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import {
  LayoutDashboard,
  MapPin,
  Box,
  Compass,
  Flame,
  Activity,
  Sparkles,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

export function DashboardPage() {
  const { isDemoMode } = useAuth();
  const [activeTab, setActiveTab] = useState('ringkasan');
  const [mapMode, setMapMode] = useState('2d'); // '2d' | '3d'
  const [timelineDays, setTimelineDays] = useState(7);
  const [heatmapDays, setHeatmapDays] = useState(7);

  // Fetch RPC data with auto-refresh every 30s (PRD F2.5)
  const {
    summary,
    posStats,
    timeline,
    hourly,
    heatmapPoints,
    recentJogging,
    visitorProgress,
    postOccupancy,
    parkSummary,
    isLoading,
    error,
    lastUpdated,
    refresh,
  } = useAdminData({
    isDemoMode,
    timelineDays,
    heatmapDays,
    autoRefreshSec: 15,
  });

  const refreshDebounceRef = useRef(null);
  const handleRealtimeRefresh = useCallback(() => {
    if (refreshDebounceRef.current) clearTimeout(refreshDebounceRef.current);
    refreshDebounceRef.current = setTimeout(() => {
      refresh();
    }, 3000);
  }, [refresh]);

  // Supabase Realtime subscriptions & live activity feed (PRD F3, F6)
  const {
    liveLocations,
    activityFeed,
    connectionStatus,
    activeVisitorsCount,
  } = useRealtime({
    isDemoMode,
    onNewEvent: handleRealtimeRefresh,
  });

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-gray-900 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        connectionStatus={connectionStatus}
        activeVisitorsCount={activeVisitorsCount}
        lastUpdated={lastUpdated}
        onRefresh={refresh}
        isRefreshing={isLoading}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Error message if RPC fails */}
        {error && (
          <ErrorMessage
            message={`Terjadi kendala saat membaca data dari Supabase: ${error}`}
            onRetry={refresh}
          />
        )}

        {/* ======================================================== */}
        {/* TAB 1: RINGKASAN (BERANDA UTAMA)                         */}
        {/* ======================================================== */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-6 animate-fadeIn">
            {/* 5 KPI Cards (F2.1) */}
            <KartuRingkasan summary={summary} isLoading={isLoading} />

            {/* Live Kawasan & Okupansi Pos (v_park_visitor_summary & v_post_occupancy_realtime) */}
            {(parkSummary || postOccupancy.length > 0) && (
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">Okupansi Kawasan &amp; Pos Hari Ini</h3>
                    <p className="text-xs text-gray-600">Ringkasan pengunjung aktif (15 mnt) &amp; sedang bermain di pos (20 mnt)</p>
                  </div>
                  {parkSummary && (
                    <div className="flex items-center gap-3 text-xs">
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-3 py-1 rounded-full">
                        Aktif di Kawasan: {parkSummary.active_visitors_in_park ?? 0}
                      </span>
                      <span className="bg-blue-50 text-blue-800 border border-blue-200 font-bold px-3 py-1 rounded-full">
                        Unik Hari Ini: {parkSummary.total_visitors_today ?? 0}
                      </span>
                    </div>
                  )}
                </div>

                {postOccupancy.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {postOccupancy.map((po) => (
                      <div key={po.post_id} className="p-3 rounded-xl bg-gray-50/80 border border-gray-100">
                        <div className="text-[11px] font-bold text-forest truncate">
                          {po.name || po.post_name || `Pos ${po.post_id}`}
                        </div>
                        <div className="mt-1 flex items-baseline justify-between">
                          <span className="text-lg font-extrabold text-gray-900">{po.playing_now ?? 0}</span>
                          <span className="text-[10px] text-gray-600">bermain</span>
                        </div>
                        <div className="text-[10px] text-gray-600 mt-0.5">
                          Hari ini: {po.visits_today ?? 0} • Selesai: {po.completed_today ?? 0}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Middle Grid: Bar Chart Per Pos & Daily Timeline */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartPos posStats={posStats} />
              <ChartTimeline
                timeline={timeline}
                days={timelineDays}
                onDaysChange={setTimelineDays}
              />
            </div>

            {/* Bottom Grid: Hourly Peak Time & Live Feed Quickview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <ChartHourly hourly={hourly} />
              </div>
              <div className="lg:col-span-1">
                <FeedAktivitas feed={activityFeed} />
              </div>
            </div>
            <TabelProgressPengunjung visitors={visitorProgress} onRefresh={refresh} />
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: PETA LIVE (MONITORING PENGUNJUNG REALTIME)        */}
        {/* ======================================================== */}
        {activeTab === 'peta' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Toggle Peta 2D (Leaflet) / Peta 3D (Three.js) */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-gray-900">Pemantauan Lokasi Pengunjung</h2>
                <p className="text-xs text-gray-600">Pilih tampilan peta 2D interaktif atau model 3D Hutan UNESA</p>
              </div>
              <div className="inline-flex bg-white p-1 rounded-xl border border-gray-200 shadow-sm">
                <button
                  type="button"
                  onClick={() => setMapMode('2d')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    mapMode === '2d'
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-gray-600 hover:text-forest'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Peta 2D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode('3d')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    mapMode === '3d'
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-gray-600 hover:text-forest'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Peta 3D</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                {mapMode === '3d' ? (
                  <Park3DPlayerMap
                    isDemoMode={isDemoMode}
                    demoLocations={liveLocations}
                  />
                ) : (
                  <PetaLive
                    liveLocations={liveLocations}
                    posStats={posStats}
                  />
                )}
              </div>
              <div className="lg:col-span-1">
                <FeedAktivitas feed={activityFeed} />
              </div>
            </div>

            {/* Quick Post Table below Map */}
            <TabelPos posStats={posStats} />
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: STATISTIK POS TANTANGAN                           */}
        {/* ======================================================== */}
        {activeTab === 'pos' && (
          <div className="space-y-6 animate-fadeIn">
            <TabelPos posStats={posStats} />
            <TabelProgressPengunjung visitors={visitorProgress} onRefresh={refresh} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartPos posStats={posStats} />
              <ChartHourly hourly={hourly} />
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: JOGGING & RUTE LINTASAN                           */}
        {/* ======================================================== */}
        {activeTab === 'jogging' && (
          <div className="space-y-6 animate-fadeIn">
            <PetaHeatmap
              heatmapPoints={heatmapPoints}
              days={heatmapDays}
              onDaysChange={setHeatmapDays}
            />
            <TabelJogging sessions={recentJogging} />
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: FEED AKTIVITAS REALTIME                           */}
        {/* ======================================================== */}
        {activeTab === 'feed' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <FeedAktivitas feed={activityFeed} />
              </div>
              <div className="lg:col-span-1 space-y-6">
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                  <h4 className="font-bold text-gray-900 text-sm mb-3">Status Saluran Realtime</h4>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-500">Koneksi Socket:</span>
                      <span className="font-bold text-emerald-700 capitalize">
                        {connectionStatus}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-500">Event Per Detik:</span>
                      <span className="font-bold text-gray-800">Maks. 10/detik</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-500">Tabel Tersubskripsi:</span>
                      <span className="font-bold text-forest">live_locations, checkins, pos_events</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-500">Masa Aktif Marker:</span>
                      <span className="font-bold text-gray-800">30 Menit (Jeda Pos)</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-forest to-forest-light text-white rounded-2xl p-5 shadow-md">
                  <h4 className="font-bold text-sm mb-1 text-sand">Petunjuk Meja Panitia</h4>
                  <p className="text-xs text-white/80 leading-relaxed mb-3">
                    Gunakan tombol Layar Penuh pada kanan atas untuk menampilkan dashboard di Smart TV atau monitor posko panitia.
                  </p>
                  <button
                    onClick={() => setActiveTab('peta')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sand hover:underline"
                  >
                    <span>Buka Peta Live</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
            <TabelProgressPengunjung visitors={visitorProgress} onRefresh={refresh} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200/80 bg-white/50 py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-700 gap-2">
          <p>© 2026 Tim Pengembang NesaMate • Universitas Negeri Surabaya</p>
          <p className="flex items-center gap-2">
            <span>Sistem Pemantauan Read-Only via Supabase RPC</span>
            <span>•</span>
            <span className="font-semibold text-forest">v1.0.0</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
