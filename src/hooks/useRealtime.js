import { useState, useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getDemoLiveLocations, getDemoActivityFeed } from '../lib/demoData';
import { OFFICIAL_POSTS } from '../lib/constants';

export function useRealtime({ isDemoMode = false, onNewEvent = null } = {}) {
  const [liveLocations, setLiveLocations] = useState([]);
  const [activityFeed, setActivityFeed] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // 'connected' | 'disconnected' | 'connecting' | 'demo'
  const onNewEventRef = useRef(onNewEvent);
  onNewEventRef.current = onNewEvent;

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

    // 1. Initial fetch of live locations
    const loadInitialData = async () => {
      try {
        const threeMinAgo = new Date(Date.now() - 3 * 60 * 1000).toISOString();
        const { data: locs, error: locError } = await supabase
          .from('live_locations')
          .select('*')
          .gte('updated_at', threeMinAgo);

        if (!locError && locs) {
          setLiveLocations(locs);
        }

        // Initial checkins & events for feed
        const { data: checkinData } = await supabase
          .from('checkins')
          .select('id, visitor_id, post_id, created_at, posts(name)')
          .order('created_at', { ascending: false })
          .limit(25);

        if (checkinData) {
          const formatted = checkinData.map(c => ({
            id: `c-${c.id}`,
            type: 'checkin',
            visitor: `Pengunjung #${c.visitor_id.substring(0, 6)}`,
            post: c.posts?.name || `Pos ${c.post_id}`,
            post_id: c.post_id,
            time: new Date(c.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          }));
          setActivityFeed(formatted);
        }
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
        (payload) => {
          const { new: newRow, eventType } = payload;
          if (eventType === 'DELETE') {
            setLiveLocations(prev => prev.filter(item => item.visitor_id !== payload.old.visitor_id));
          } else if (newRow) {
            setLiveLocations(prev => {
              const existingIndex = prev.findIndex(item => item.visitor_id === newRow.visitor_id);
              if (existingIndex >= 0) {
                const updated = [...prev];
                updated[existingIndex] = newRow;
                return updated;
              }
              return [newRow, ...prev];
            });
          }
        }
      )
      // Checkin events
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'checkins' },
        (payload) => {
          const row = payload.new;
          const postMeta = OFFICIAL_POSTS.find(p => p.id === row.post_id);
          const newItem = {
            id: `ci-${row.id}`,
            type: 'checkin',
            visitor: `Pengunjung #${row.visitor_id?.substring(0, 6) || 'Anon'}`,
            post: postMeta?.name || `Pos ${row.post_id}`,
            post_id: row.post_id,
            time: 'Baru saja',
          };
          setActivityFeed(prev => [newItem, ...prev.slice(0, 49)]);
          if (onNewEventRef.current) onNewEventRef.current(newItem);
        }
      )
      // Pos events (e.g. completed)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'pos_events' },
        (payload) => {
          const row = payload.new;
          const postMeta = OFFICIAL_POSTS.find(p => p.id === row.post_id);
          const newItem = {
            id: `pe-${row.id}`,
            type: row.event_type === 'completed' ? 'completed' : 'event',
            visitor: `Pengunjung #${row.visitor_id?.substring(0, 6) || 'Anon'}`,
            post: postMeta?.name || `Pos ${row.post_id}`,
            post_id: row.post_id,
            time: 'Baru saja',
          };
          setActivityFeed(prev => [newItem, ...prev.slice(0, 49)]);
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

    // 3. Periodic cleaner for locations older than 3 minutes (F3.3)
    const cleaner = setInterval(() => {
      const cutoff = Date.now() - 3 * 60 * 1000;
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
