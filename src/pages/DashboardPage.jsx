import React, { useState } from 'react';
import { useAdminData } from '../hooks/useAdminData';
import { useRealtime } from '../hooks/useRealtime';
import { useAuth } from '../hooks/useAuth';
import { Navbar } from '../components/Navbar';
import { KartuRingkasan } from '../components/KartuRingkasan';
import { ChartPos } from '../components/ChartPos';
import { ChartTimeline } from '../components/ChartTimeline';
import { ChartHourly } from '../components/ChartHourly';
import { PetaLive } from '../components/PetaLive';
import { PetaHeatmap } from '../components/PetaHeatmap';
import { TabelPos } from '../components/TabelPos';
import { TabelJogging } from '../components/TabelJogging';
import { FeedAktivitas } from '../components/FeedAktivitas';
import { ErrorMessage } from '../components/ErrorMessage';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import {
  LayoutDashboard,
  MapPin,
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
    isLoading,
    error,
    lastUpdated,
    refresh,
  } = useAdminData({
    isDemoMode,
    timelineDays,
    heatmapDays,
    autoRefreshSec: 30,
  });

  // Supabase Realtime subscriptions & live activity feed (PRD F3, F6)
  const {
    liveLocations,
    activityFeed,
    connectionStatus,
    activeVisitorsCount,
  } = useRealtime({
    isDemoMode,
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
            message={`Terjadi kendala saat membaca data: ${error}. Sistem beralih ke data fallback agar tampilan tetap dapat dievaluasi.`}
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
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: PETA LIVE (MONITORING PENGUNJUNG REALTIME)        */}
        {/* ======================================================== */}
        {activeTab === 'peta' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <PetaLive
                  liveLocations={liveLocations}
                  posStats={posStats}
                />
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
                      <span className="font-bold text-gray-800">3 Menit (180 detik)</span>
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
