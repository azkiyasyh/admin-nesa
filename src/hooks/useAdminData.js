import { useState, useEffect, useCallback, useRef } from 'react';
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
  const [visitorProgress, setVisitorProgress] = useState([]);
  const [postOccupancy, setPostOccupancy] = useState([]);
  const [parkSummary, setParkSummary] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const hasLoadedRef = useRef(false);
  const isFetchingRef = useRef(false);

  const fetchData = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (!hasLoadedRef.current) {
      setIsLoading(true);
    }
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
        hasLoadedRef.current = true;
        isFetchingRef.current = false;
        setIsLoading(false);
      }, 300);
      return;
    }

    try {
      // Execute RPC calls & SQL views in parallel
      const [
        resSummary,
        resPosStats,
        resTimeline,
        resHourly,
        resHeatmap,
        resJogging,
        resVisitorProgress,
        resPostOccupancy,
        resParkSummary,
      ] = await Promise.all([
        supabase.rpc('admin_summary'),
        supabase.rpc('admin_pos_stats'),
        supabase.rpc('admin_timeline', { days: timelineDays }),
        supabase.rpc('admin_hourly', { days: timelineDays }),
        supabase.rpc('admin_heatmap', { days: heatmapDays }),
        supabase.rpc('admin_jogging_recent', { n: 20 }),
        supabase.from('v_visitor_mission_progress').select('*').limit(50),
        supabase.from('v_post_occupancy_realtime').select('*').order('post_id', { ascending: true }),
        supabase.from('v_park_visitor_summary').select('*').maybeSingle(),
      ]);

      if (resSummary.error) throw resSummary.error;
      if (resPosStats.error) throw resPosStats.error;
      if (resTimeline.error) throw resTimeline.error;
      if (resHourly.error) throw resHourly.error;
      if (resHeatmap.error) throw resHeatmap.error;
      if (resJogging.error) throw resJogging.error;
      if (resVisitorProgress.error) {
        console.warn('View v_visitor_mission_progress belum tersedia:', resVisitorProgress.error.message);
      }
      if (resPostOccupancy.error) {
        console.warn('View v_post_occupancy_realtime belum tersedia:', resPostOccupancy.error.message);
      }
      if (resParkSummary.error) {
        console.warn('View v_park_visitor_summary belum tersedia:', resParkSummary.error.message);
      }

      setSummary(
        resSummary.data || {
          total_visitors: 0,
          total_checkins: 0,
          completed_all_posts: 0,
          jogging_sessions: 0,
          jogging_distance_m: 0,
        }
      );

      // Calculate completion rate if not present
      const processedPosStats = (resPosStats.data || []).map(p => ({
        ...p,
        completion_rate: p.total_checkins > 0
          ? Math.round((p.total_completed / p.total_checkins) * 100)
          : 0,
      }));
      setPosStats(processedPosStats);

      setTimeline(resTimeline.data || []);
      setHourly(resHourly.data || []);
      setHeatmapPoints((resHeatmap.data || []).map(p => [p.lat, p.lng, 0.6]));
      setRecentJogging(resJogging.data || []);
      setVisitorProgress(resVisitorProgress.data || []);
      setPostOccupancy(resPostOccupancy.data || []);
      setParkSummary(resParkSummary.data || null);

      setLastUpdated(new Date());
      hasLoadedRef.current = true;
      isFetchingRef.current = false;
    } catch (err) {
      console.error('Gagal memuat RPC admin dari Supabase:', err);
      setError(err.message || 'Gagal memuat data dari database');
      setLastUpdated(new Date());
    } finally {
      isFetchingRef.current = false;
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
    visitorProgress,
    postOccupancy,
    parkSummary,
    isLoading,
    error,
    lastUpdated,
    refresh: fetchData,
  };
}
