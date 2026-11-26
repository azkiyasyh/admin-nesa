// Official 6 challenge posts in UNESA Lidah Wetan Forest
export const OFFICIAL_POSTS = [
  {
    id: 1,
    spot_id: "LOC025",
    name: "Pos 1: Pixora",
    title: "Tantangan Foto AI Artistik (Pixora)",
    description: "Stan Pixora di Hutan UNESA. Ubah potret wajahmu menjadi seni lukis AI.",
    lat: -7.300603,
    lng: 112.670254,
    keyword: "PIXORA",
    badge: "🎨 Kreator Seni AI",
    color: "#8B5CF6", // purple
  },
  {
    id: 2,
    spot_id: "LOC026",
    name: "Pos 2: BIOVA",
    title: "Tantangan Eksplorasi BIOVA",
    description: "Stan inovasi riset botani dan ekosistem Hutan UNESA.",
    lat: -7.300958,
    lng: 112.670983,
    keyword: "BIOVA",
    badge: "🔬 Penjelajah BIOVA",
    color: "#059669", // emerald
  },
  {
    id: 3,
    spot_id: "LOC027",
    name: "Pos 3: Wildex",
    title: "Tantangan Eksplorasi Satwa (Wildex)",
    description: "Pindai satwa dan pelajari sistem respiratori fauna UNESA.",
    lat: -7.300992,
    lng: 112.670338,
    keyword: "WILDEX",
    badge: "🦊 Ahli Satwa Wildex",
    color: "#D97706", // amber
  },
  {
    id: 4,
    spot_id: "LOC028",
    name: "Pos 4: BioSphere",
    title: "Tantangan Sensor IoT (BioSphere)",
    description: "Pemantauan suhu, kelembapan dan sensor pH air kolam berbasis IoT.",
    lat: -7.300995,
    lng: 112.671087,
    keyword: "BIOSPHERE",
    badge: "🌡️ Penjaga Ekosistem IoT",
    color: "#0284C7", // sky
  },
  {
    id: 5,
    spot_id: "LOC029",
    name: "Pos 5: Animora",
    title: "Tantangan AR 3D (Animora)",
    description: "Pindai kartu Augmented Reality model 3D satwa dan selesaikan kuis.",
    lat: -7.300395,
    lng: 112.670696,
    keyword: "ANIMORA",
    badge: "📱 Kolektor AR Animora",
    color: "#EC4899", // pink
  },
  {
    id: 6,
    spot_id: "LOC030",
    name: "Pos 6: SmartPark Vision",
    title: "Deteksi Aktivitas YOLOv8",
    description: "Pemantauan kepadatan dan klasifikasi aktivitas pengunjung Hutan.",
    lat: -7.300096,
    lng: 112.671238,
    keyword: "SMARTPARK",
    badge: "📹 Pengawas SmartPark",
    color: "#4F46E5", // indigo
  },
];

export const MAP_CENTER = [-7.3006, 112.6708];
export const MAP_DEFAULT_ZOOM = 17;

// Helper to format date & time in Asia/Jakarta
export function formatJakartaTime(dateInput) {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  return d.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatJakartaDate(dateInput) {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  return d.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Coordinate privacy helper: round to 4 decimals as mandated by PRD Section 5.3 & 9.6
export function maskCoordinate(val) {
  if (typeof val !== 'number') return val;
  return Number(val.toFixed(4));
}
