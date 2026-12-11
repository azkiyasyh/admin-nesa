import React, { useState, useEffect } from 'react';
import {
  Activity,
  RefreshCw,
  LogOut,
  Maximize2,
  Minimize2,
  Radio,
  Users,
  Compass,
  LayoutDashboard,
  MapPin,
  Flame,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { formatJakartaTime } from '../lib/constants';

export function Navbar({
  activeTab,
  setActiveTab,
  connectionStatus,
  activeVisitorsCount,
  lastUpdated,
  onRefresh,
  isRefreshing,
}) {
  const { user, logout, isDemoMode, setIsDemoMode } = useAuth();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [liveClock, setLiveClock] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveClock(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const navItems = [
    { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'peta', label: 'Peta Live', icon: MapPin },
    { id: 'pos', label: 'Statistik Pos', icon: Compass },
    { id: 'jogging', label: 'Jogging & Rute', icon: Flame },
    { id: 'feed', label: 'Feed Aktivitas', icon: Activity },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-sm transition-all">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-forest flex items-center justify-center text-white shadow-md shadow-forest/20 text-xl font-bold">
              🦌
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-forest">NesaMate</span>
                <span className="bg-sand/30 text-forest text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Admin
                </span>
                {isDemoMode && (
                  <span className="bg-amber-100 text-amber-800 text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Demo Mode
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-700 hidden sm:block">
                Pusat Kendali Acara Hutan UNESA Lidah Wetan
              </p>
            </div>
          </div>

          {/* Center: Status indicators */}
          <div className="hidden md:flex items-center gap-3">
            {/* Realtime Status Badge */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                connectionStatus === 'connected'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : connectionStatus === 'demo'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              <span className="relative flex h-2 w-2">
                {connectionStatus !== 'disconnected' && (
                  <span
                    className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      connectionStatus === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  ></span>
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    connectionStatus === 'connected'
                      ? 'bg-emerald-500'
                      : connectionStatus === 'demo'
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                ></span>
              </span>
              <span>
                {connectionStatus === 'connected'
                  ? 'Realtime Terhubung'
                  : connectionStatus === 'demo'
                  ? 'Mode Simulasi Aktif'
                  : 'Realtime Terputus'}
              </span>
            </div>

            {/* Active Visitors Counter (F3.4) */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-forest-50 border border-forest-100 text-forest-700 rounded-full text-xs font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-forest-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-forest"></span>
              </span>
              <Users className="w-3.5 h-3.5" />
              <span>{activeVisitorsCount} Pengunjung Aktif</span>
            </div>
          </div>

          {/* Right Action buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live clock (1s) & Last updated (auto-refresh 30s) */}
            <div className="hidden lg:flex items-center gap-2 text-xs text-gray-700 bg-gray-50 px-2.5 py-1.5 rounded-xl border border-gray-200/80">
              <Clock className="w-3.5 h-3.5 text-forest" />
              <span className="font-bold text-forest tabular-nums">
                {liveClock.toLocaleTimeString('id-ID', {
                  timeZone: 'Asia/Jakarta',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}{' '}
                WIB
              </span>
              <span className="text-gray-300">|</span>
              <span className="text-[11px] text-gray-600" title="Terakhir data disegarkan (auto-refresh tiap 30 detik)">
                Update: {formatJakartaTime(lastUpdated)}
              </span>
            </div>

            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Segarkan Data Manual"
              className="p-2 text-gray-600 hover:text-forest hover:bg-forest-50 rounded-xl transition border border-gray-200 flex items-center justify-center"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-forest' : ''}`} />
            </button>

            {/* Fullscreen TV Mode button */}
            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Mode Layar Penuh (TV Meja Panitia)'}
              className="hidden sm:flex p-2 text-gray-600 hover:text-forest hover:bg-forest-50 rounded-xl transition border border-gray-200 items-center justify-center"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Logout button */}
            <div className="border-l border-gray-200 pl-2 sm:pl-3 ml-1 flex items-center gap-2">
              <div className="hidden xl:block text-right">
                <p className="text-xs font-bold text-gray-900 leading-none">
                  {user?.email?.split('@')[0] || 'Panitia'}
                </p>
                <p className="text-[10px] text-gray-700">Admin Acara</p>
              </div>
              <button
                onClick={logout}
                title="Keluar dari Dashboard"
                className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition border border-red-200 flex items-center gap-1.5 text-xs font-semibold"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto py-2 border-t border-gray-100 no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-forest text-white shadow-sm shadow-forest/20'
                    : 'text-gray-600 hover:text-forest hover:bg-forest-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-sand' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
