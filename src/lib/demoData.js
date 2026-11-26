import { OFFICIAL_POSTS } from './constants';

export function getDemoSummary() {
  return {
    total_visitors: 148,
    total_checkins: 462,
    completed_all_posts: 38,
    jogging_sessions: 64,
    jogging_distance_m: 135400, // 135.4 km
  };
}

export function getDemoPosStats() {
  const checkins = [112, 94, 88, 76, 52, 40];
  const completed = [98, 81, 72, 60, 41, 32];

  return OFFICIAL_POSTS.map((pos, index) => ({
    pos_id: pos.id,
    pos_name: pos.name,
    title: pos.title,
    lat: pos.lat,
    lng: pos.lng,
    total_checkins: checkins[index],
    total_completed: completed[index],
    completion_rate: Math.round((completed[index] / checkins[index]) * 100),
  }));
}

export function getDemoTimeline(days = 7) {
  const result = [];
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    // Simulate realistic activity curve
    const base = 25 + Math.floor(Math.sin(i * 1.5) * 15 + Math.random() * 20);
    result.push({
      tanggal: dateStr,
      total_checkins: base * 3,
      pengunjung_aktif: base,
    });
  }
  return result;
}

export function getDemoHourly() {
  // UNESA Lidah Wetan event: peak between 08:00 to 16:00
  return Array.from({ length: 24 }, (_, hour) => {
    let count = 0;
    if (hour >= 6 && hour <= 8) count = Math.floor(10 + Math.random() * 15);
    else if (hour >= 9 && hour <= 11) count = Math.floor(45 + Math.random() * 35); // Puncak pagi
    else if (hour >= 12 && hour <= 13) count = Math.floor(25 + Math.random() * 20); // Istirahat
    else if (hour >= 14 && hour <= 16) count = Math.floor(50 + Math.random() * 30); // Puncak sore
    else if (hour >= 17 && hour <= 18) count = Math.floor(20 + Math.random() * 15);
    else if (hour > 18) count = Math.floor(Math.random() * 6);
    else count = 0;

    return {
      jam: hour,
      total_checkins: count,
    };
  });
}

export function getDemoHeatmap(days = 7) {
  // Points along the UNESA Lidah Wetan lake & forest jogging track
  const baseLat = -7.3006;
  const baseLng = 112.6710;
  const points = [];

  const centerOffsets = [
    [0.0003, -0.0006],
    [0.0001, -0.0002],
    [-0.0003, 0.0001],
    [-0.0006, 0.0005],
    [-0.0001, 0.0008],
    [0.0004, 0.0007],
    [0.0006, 0.0002],
  ];

  const countPerDay = days === 1 ? 80 : days === 7 ? 350 : 800;

  for (let i = 0; i < countPerDay; i++) {
    const cluster = centerOffsets[i % centerOffsets.length];
    const jitterLat = (Math.random() - 0.5) * 0.0012;
    const jitterLng = (Math.random() - 0.5) * 0.0012;
    points.push([
      Number((baseLat + cluster[0] + jitterLat).toFixed(4)),
      Number((baseLng + cluster[1] + jitterLng).toFixed(4)),
      Math.random() * 0.8 + 0.2, // intensity
    ]);
  }

  return points;
}

export function getDemoJoggingRecent() {
  const sessions = [];
  const now = Date.now();

  const mockUsers = [
    "Pengunjung #4a8f9b", "Pengunjung #1b7e2c", "Pengunjung #9d3f1a",
    "Pengunjung #6c4e0d", "Pengunjung #3a2b1c", "Pengunjung #8f1e5d",
    "Pengunjung #5d9a2b", "Pengunjung #2c7b4a"
  ];

  for (let i = 0; i < 12; i++) {
    const started = new Date(now - (i * 35 + 10) * 60000);
    const durationMinutes = 15 + Math.floor(Math.random() * 35);
    const ended = new Date(started.getTime() + durationMinutes * 60000);
    const distanceM = Math.floor(1200 + Math.random() * 3500);

    sessions.push({
      id: `JOG-${1000 + i}`,
      visitor_id: mockUsers[i % mockUsers.length],
      started_at: started.toISOString(),
      ended_at: ended.toISOString(),
      distance_m: distanceM,
      duration_min: durationMinutes,
    });
  }

  return sessions;
}

export function getDemoLiveLocations() {
  // Current active visitors in UNESA Lidah Wetan Forest
  const now = new Date().toISOString();
  return [
    { visitor_id: 'V-102', display_name: 'Pengunjung #102', lat: -7.30062, lng: 112.67031, updated_at: now },
    { visitor_id: 'V-105', display_name: 'Pengunjung #105', lat: -7.30089, lng: 112.67085, updated_at: now },
    { visitor_id: 'V-114', display_name: 'Pengunjung #114', lat: -7.30045, lng: 112.67072, updated_at: now },
    { visitor_id: 'V-120', display_name: 'Pengunjung #120', lat: -7.30018, lng: 112.67115, updated_at: now },
    { visitor_id: 'V-133', display_name: 'Pengunjung #133', lat: -7.30101, lng: 112.67040, updated_at: now },
    { visitor_id: 'V-142', display_name: 'Pengunjung #142', lat: -7.30075, lng: 112.67138, updated_at: now },
    { visitor_id: 'V-150', display_name: 'Pengunjung #150', lat: -7.30030, lng: 112.67180, updated_at: now },
  ];
}

export function getDemoActivityFeed() {
  const events = [
    { id: 1, type: 'checkin', visitor: 'Pengunjung #142', post: 'Pos 1: Pixora', post_id: 1, time: 'Baru saja' },
    { id: 2, type: 'completed', visitor: 'Pengunjung #114', post: 'Pos 5: Animora', post_id: 5, time: '1 menit lalu' },
    { id: 3, type: 'checkin', visitor: 'Pengunjung #105', post: 'Pos 2: BIOVA', post_id: 2, time: '2 menit lalu' },
    { id: 4, type: 'completed', visitor: 'Pengunjung #133', post: 'Pos 3: Wildex', post_id: 3, time: '3 menit lalu' },
    { id: 5, type: 'checkin', visitor: 'Pengunjung #120', post: 'Pos 6: SmartPark Vision', post_id: 6, time: '5 menit lalu' },
    { id: 6, type: 'completed', visitor: 'Pengunjung #102', post: 'Pos 1: Pixora', post_id: 1, time: '7 menit lalu' },
    { id: 7, type: 'checkin', visitor: 'Pengunjung #150', post: 'Pos 4: BioSphere', post_id: 4, time: '9 menit lalu' },
    { id: 8, type: 'completed', visitor: 'Pengunjung #105', post: 'Pos 2: BIOVA', post_id: 2, time: '12 menit lalu' },
  ];
  return events;
}
