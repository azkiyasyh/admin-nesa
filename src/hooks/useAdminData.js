import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  getDemoSummary,
  getDemoPosStats,
  getDemoTimeline,
  getDemoHourly,
  getDemoHeatmap,
  getDemoJoggingRecent,
} from '../lib/demoData';

export function useAdminData({ isDemoMode = false, timelineDays = 7, heatmapDays = 7, autoRefreshSec = 30 } = {}) {
  const [summary, setSummary] = useState(null);
  const [posStats, setPosStats] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [hourly, setHourly] = useState([]);
  const [heatmapPoints, setHeatmapPoints] = useState([]);
  const [recentJogging, setRecentJogging] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    // If in demo mode or Supabase not ready, load realistic simulated data
    if (isDemoMode || !isSupabaseConfigured || !supabase) {
      setTimeout(() => {
        setSummary(getDemoSummary());
        setPosStats(getDemoPosStats());
        setTimeline(getDemoTimeline(timelineDays));
        setHourly(getDemoHourly());
        setHeatmapPoints(getDemoHeatmap(heatmapDays));
        setRecentJogging(getDemoJoggingRecent());
        setLastUpdated(new Date());
        setIsLoading(false);
      }, 300);
      return;
    }

    try {
      // Execute RPC calls in parallel
      const [
        resSummary,
        resPosStats,
        resTimeline,
        resHourly,
        resHeatmap,
        resJogging,
      ] = await Promise.all([
        supabase.rpc('admin_summary'),
        supabase.rpc('admin_pos_stats'),
        supabase.rpc('admin_timeline', { days: timelineDays }),
        supabase.rpc('admin_hourly', { days: timelineDays }),
        supabase.rpc('admin_heatmap', { days: heatmapDays }),
        supabase.rpc('admin_jogging_recent', { n: 20 }),
      ]);

      if (resSummary.error) throw resSummary.error;
      if (resPosStats.error) throw resPosStats.error;

      setSummary(resSummary.data || getDemoSummary());
      
      // Calculate completion rate if not present
      const processedPosStats = (resPosStats.data || []).map(p => ({
        ...p,
        completion_rate: p.total_checkins > 0 
          ? Math.round((p.total_completed / p.total_checkins) * 100) 
          : 0,
      }));
      setPosStats(processedPosStats.length > 0 ? processedPosStats : getDemoPosStats());

      setTimeline(resTimeline.data && resTimeline.data.length > 0 ? resTimeline.data : getDemoTimeline(timelineDays));
      setHourly(resHourly.data && resHourly.data.length > 0 ? resHourly.data : getDemoHourly());
      setHeatmapPoints(resHeatmap.data && resHeatmap.data.length > 0 ? resHeatmap.data.map(p => [p.lat, p.lng, 0.6]) : getDemoHeatmap(heatmapDays));
      setRecentJogging(resJogging.data && resJogging.data.length > 0 ? resJogging.data : getDemoJoggingRecent());

      setLastUpdated(new Date());
    } catch (err) {
      console.warn('Gagal memuat RPC admin dari Supabase, mengaktifkan data fallback:', err);
      setError(err.message || 'Gagal memuat data dari database');
      // Graceful fallback to demo data so screen never crashes
      setSummary(getDemoSummary());
      setPosStats(getDemoPosStats());
      setTimeline(getDemoTimeline(timelineDays));
      setHourly(getDemoHourly());
      setHeatmapPoints(getDemoHeatmap(heatmapDays));
      setRecentJogging(getDemoJoggingRecent());
      setLastUpdated(new Date());
    } finally {
      setIsLoading(false);
    }
  }, [isDemoMode, timelineDays, heatmapDays]);

  // Initial fetch and auto-refresh interval (F2.5)
  useEffect(() => {
    fetchData();

    if (autoRefreshSec > 0) {
      const interval = setInterval(() => {
        fetchData();
      }, autoRefreshSec * 1000);
      return () => clearInterval(interval);
    }
  }, [fetchData, autoRefreshSec]);

  return {
    summary,
    posStats,
    timeline,
    hourly,
    heatmapPoints,
    recentJogging,
    isLoading,
    error,
    lastUpdated,
    refresh: fetchData,
  };
}
