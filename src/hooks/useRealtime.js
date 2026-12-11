import { useState, useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getDemoLiveLocations, getDemoActivityFeed } from '../lib/demoData';
import { OFFICIAL_POSTS } from '../lib/constants';

const ACTIVE_WINDOW_MS = 30 * 60 * 1000; // 30 menit agar pengunjung yang redirect ke link pos tidak hilang
const FEED_STORAGE_KEY = 'nesamate_activity_feed_log';

function loadStoredFeed() {
  try {
    const raw = localStorage.getItem(FEED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeFeedItems(existing, incoming) {
  const map = new Map();
  // Pertahankan seluruh log lama + tambahkan/perbarui log baru tanpa menghapus
  for (const item of existing) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of incoming) {
    if (item?.id) map.set(item.id, item);
  }
  return Array.from(map.values()).sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tb - ta;
  });
}

export function useRealtime({ isDemoMode = false, onNewEvent = null } = {}) {
  const [liveLocations, setLiveLocations] = useState([]);
  const [activityFeed, setActivityFeed] = useState(() => (isDemoMode ? [] : loadStoredFeed()));
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // 'connected' | 'disconnected' | 'connecting' | 'demo'
  const onNewEventRef = useRef(onNewEvent);
  onNewEventRef.current = onNewEvent;
  const visitorNamesRef = useRef({});

  // Realtime subscription setup
  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured || !supabase) {
      setConnectionStatus('demo');
      setLiveLocations(getDemoLiveLocations());
      setActivityFeed(getDemoActivityFeed());

      // Simulate occasional live updates in demo mode (every 6 seconds)
      const interval = setInterval(() => {
        const randomPost = OFFICIAL_POSTS[Math.floor(Math.random() * OFFICIAL_POSTS.length)];
        const randomId = Math.floor(100 + Math.random() * 90);
        const isComplete = Math.random() > 0.5;

        const newFeedItem = {
          id: Date.now(),
          type: isComplete ? 'completed' : 'checkin',
          visitor: `Pengunjung #${randomId}`,
          post: randomPost.name,
          post_id: randomPost.id,
          time: 'Baru saja',
        };

        setActivityFeed(prev => [newFeedItem, ...prev.slice(0, 49)]);

        // Move a visitor slightly
        setLiveLocations(prev => {
          return prev.map((loc, idx) => {
            if (idx === Math.floor(Math.random() * prev.length)) {
              return {
                ...loc,
                lat: loc.lat + (Math.random() - 0.5) * 0.0001,
                lng: loc.lng + (Math.random() - 0.5) * 0.0001,
                updated_at: new Date().toISOString(),
              };
            }
            return loc;
          });
        });

        if (onNewEventRef.current) {
          onNewEventRef.current(newFeedItem);
        }
      }, 7000);

      return () => clearInterval(interval);
    }

    setConnectionStatus('connecting');

    const resolveDisplayName = (visitorId, locDisplayName, joinedName) => {
      const candidate =
        (joinedName && joinedName !== 'Pengunjung' ? joinedName : null) ||
        (locDisplayName && locDisplayName !== 'Pengunjung' ? locDisplayName : null) ||
        visitorNamesRef.current[visitorId] ||
        joinedName ||
        locDisplayName;

      if (candidate && candidate !== 'Pengunjung' && visitorId) {
        visitorNamesRef.current[visitorId] = candidate;
      }
      return candidate || `Pengunjung #${visitorId?.substring(0, 6) || 'Anon'}`;
    };

    const fetchVisitorName = async (visitorId) => {
      if (!visitorId) return null;
      if (visitorNamesRef.current[visitorId]) return visitorNamesRef.current[visitorId];
      const { data } = await supabase
        .from('visitors')
        .select('display_name')
        .eq('id', visitorId)
        .maybeSingle();
      if (data?.display_name) {
        visitorNamesRef.current[visitorId] = data.display_name;
        return data.display_name;
      }
      return null;
    };

    // 1. Initial fetch of live locations
    const loadInitialData = async () => {
      try {
        const activeCutoff = new Date(Date.now() - ACTIVE_WINDOW_MS).toISOString();
        const { data: locs, error: locError } = await supabase
          .from('live_locations')
          .select('*, visitors(display_name)')
          .gte('updated_at', activeCutoff);

        if (!locError && locs) {
          setLiveLocations(
            locs.map((loc) => ({
              ...loc,
              display_name: resolveDisplayName(
                loc.visitor_id,
                loc.display_name,
                loc.visitors?.display_name
              ),
            }))
          );
        }

        // Initial checkins & pos_events_feed for feed (tanpa memotong log lama)
        const [resCheckins, resEventsFeed] = await Promise.all([
          supabase
            .from('checkins')
            .select('id, visitor_id, post_id, created_at, posts(name), visitors(display_name)')
            .order('created_at', { ascending: false })
            .limit(200),
          supabase
            .from('v_pos_events_feed')
            .select('*')
            .limit(100),
        ]);

        const checkinItems = (resCheckins.data || []).map(c => ({
          id: `ci-${c.id}`,
          type: 'checkin',
          visitor: resolveDisplayName(c.visitor_id, null, c.visitors?.display_name),
          post: c.posts?.name || `Pos ${c.post_id}`,
          post_id: c.post_id,
          created_at: c.created_at,
          time: new Date(c.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        }));

        const eventItems = (!resEventsFeed.error && resEventsFeed.data ? resEventsFeed.data : []).map(e => ({
          id: `pe-${e.id}`,
          type: e.event_type === 'completed' ? 'completed' : e.event_type === 'started' ? 'started' : 'event',
          visitor: resolveDisplayName(e.visitor_id, null, e.display_name),
          post: e.post_name || OFFICIAL_POSTS.find(p => p.id === e.post_id)?.name || `Pos ${e.post_id}`,
          post_id: e.post_id,
          score: e.score,
          duration_s: e.duration_s,
          created_at: e.created_at,
          time: new Date(e.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        }));

        setActivityFeed(prev => {
          const merged = mergeFeedItems(prev, [...eventItems, ...checkinItems]);
          try {
            localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore storage quota errors
          }
          return merged;
        });
      } catch (err) {
        console.warn('Gagal memuat feed realtime awal:', err);
      }
    };

    loadInitialData();

    // 2. Subscribe to Supabase Realtime Channel
    const channel = supabase.channel('admin-realtime')
      // Live locations changes
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'live_locations' },
        async (payload) => {
          const { new: newRow, eventType } = payload;
          if (eventType === 'DELETE') {
            setLiveLocations(prev => prev.filter(item => item.visitor_id !== payload.old.visitor_id));
          } else if (newRow) {
            let resolvedName = resolveDisplayName(newRow.visitor_id, newRow.display_name, null);
            if ((!newRow.display_name || newRow.display_name === 'Pengunjung') && !visitorNamesRef.current[newRow.visitor_id]) {
              const fetched = await fetchVisitorName(newRow.visitor_id);
              if (fetched) resolvedName = fetched;
            }
            const enrichedRow = { ...newRow, display_name: resolvedName };

            setLiveLocations(prev => {
              const existingIndex = prev.findIndex(item => item.visitor_id === enrichedRow.visitor_id);
              if (existingIndex >= 0) {
                const updated = [...prev];
                updated[existingIndex] = enrichedRow;
                return updated;
              }
              return [enrichedRow, ...prev];
            });
          }
        }
      )
      // Checkin events
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'checkins' },
        async (payload) => {
          const row = payload.new;
          const postMeta = OFFICIAL_POSTS.find(p => p.id === row.post_id);
          const fetchedName = await fetchVisitorName(row.visitor_id);
          const newItem = {
            id: `ci-${row.id}`,
            type: 'checkin',
            visitor: resolveDisplayName(row.visitor_id, null, fetchedName),
            post: postMeta?.name || `Pos ${row.post_id}`,
            post_id: row.post_id,
            created_at: row.created_at || new Date().toISOString(),
            time: 'Baru saja',
          };
          setActivityFeed(prev => {
            const next = mergeFeedItems(prev, [newItem]);
            try {
              localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(next));
            } catch {
              // ignore storage quota errors
            }
            return next;
          });
          // Perpanjang waktu aktif marker jika pengunjung berinteraksi di pos
          setLiveLocations(prev =>
            prev.map(loc =>
              loc.visitor_id === row.visitor_id
                ? { ...loc, updated_at: new Date().toISOString() }
                : loc
            )
          );
          if (onNewEventRef.current) onNewEventRef.current(newItem);
        }
      )
      // Pos events (e.g. completed)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'pos_events' },
        async (payload) => {
          const row = payload.new;
          const postMeta = OFFICIAL_POSTS.find(p => p.id === row.post_id);
          const fetchedName = await fetchVisitorName(row.visitor_id);
          const newItem = {
            id: `pe-${row.id}`,
            type: row.event_type === 'completed' ? 'completed' : row.event_type === 'started' ? 'started' : 'event',
            visitor: resolveDisplayName(row.visitor_id, null, fetchedName),
            post: postMeta?.name || `Pos ${row.post_id}`,
            post_id: row.post_id,
            score: row.score,
            duration_s: row.duration_s,
            created_at: row.created_at || new Date().toISOString(),
            time: 'Baru saja',
          };
          setActivityFeed(prev => {
            const next = mergeFeedItems(prev, [newItem]);
            try {
              localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(next));
            } catch {
              // ignore storage quota errors
            }
            return next;
          });
          setLiveLocations(prev =>
            prev.map(loc =>
              loc.visitor_id === row.visitor_id
                ? { ...loc, updated_at: new Date().toISOString() }
                : loc
            )
          );
          if (onNewEventRef.current) onNewEventRef.current(newItem);
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('connected');
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setConnectionStatus('disconnected');
        }
      });

    // 3. Periodic cleaner for locations older than 30 minutes
    const cleaner = setInterval(() => {
      const cutoff = Date.now() - ACTIVE_WINDOW_MS;
      setLiveLocations(prev =>
        prev.filter(loc => {
          const updated = new Date(loc.updated_at).getTime();
          return updated >= cutoff;
        })
      );
    }, 15000);

    return () => {
      clearInterval(cleaner);
      supabase.removeChannel(channel);
    };
  }, [isDemoMode]);

  // Active visitors count calculation (F3.4)
  const activeVisitorsCount = liveLocations.length;

  return {
    liveLocations,
    activityFeed,
    connectionStatus,
    activeVisitorsCount,
  };
}
