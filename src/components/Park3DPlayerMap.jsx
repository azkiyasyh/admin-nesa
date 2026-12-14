import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Users, Box, AlertCircle } from 'lucide-react';

const DEFAULT_MODEL_URL = '/map%20baru.glb';

// Kalibrasi koordinat GPS -> 3D (sama persis dengan NesaMate)
function gpsTo3D(lat, lng) {
  const centerLat = -7.30066;
  const centerLng = 112.67123;
  const scaleX = 13600;
  const scaleZ = 13900;

  const x = Math.max(-75, Math.min(75, (lng - centerLng) * scaleX));
  const z = Math.max(-75, Math.min(75, -(lat - centerLat) * scaleZ));
  return [x, 2.35, z];
}

// Helper buat label nama player di atas beacon
function createNameSprite(label) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(30, 59, 47, 0.9)';
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(8, 8, 240, 48, 20);
  } else {
    ctx.rect(8, 8, 240, 48);
  }
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#C8B48A';
  ctx.stroke();

  ctx.fillStyle = '#FAF7F0';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(label).slice(0, 16), 128, 33);

  const texture = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7, 1.75, 1);
  sprite.position.set(0, 4.2, 0);
  return sprite;
}

export function Park3DPlayerMap({ isDemoMode = false, demoLocations = [], modelUrl = DEFAULT_MODEL_URL }) {
  const mountRef = useRef(null);
  const [activeCount, setActiveCount] = useState(0);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [modelError, setModelError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setIsModelLoading(true);
    setModelError(null);

    // 1. Setup Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6cb4e8);
    scene.fog = new THREE.FogExp2(0x6cb4e8, 0.0018);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 85, 105);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;

    // 2. Pencahayaan Standar
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    scene.add(new THREE.HemisphereLight(0xdbeeff, 0x263d2e, 0.75));
    const sun = new THREE.DirectionalLight(0xfff8e1, 1.15);
    sun.position.set(65, 110, 50);
    scene.add(sun);

    // 3. Muat Model 3D Hutan UNESA (dengan 1x auto-retry jika koneksi reset)
    const loader = new GLTFLoader();
    const loadModel = (url, retriesLeft = 1) => {
      loader.load(
        url,
        (gltf) => {
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          model.position.set(-center.x, -box.min.y, -center.z);
          scene.add(model);
          setIsModelLoading(false);
        },
        undefined,
        (err) => {
          if (retriesLeft > 0) {
            console.warn('Koneksi memuat model 3D terputus, mencoba ulang...', err);
            setTimeout(() => loadModel(url, retriesLeft - 1), 1200);
            return;
          }
          console.error('Gagal memuat model 3D:', err);
          setModelError('Koneksi terputus saat mengunduh model 3D.');
          setIsModelLoading(false);
        }
      );
    };
    loadModel(modelUrl, 1);

    // 4. Group Khusus Posisi Player
    const playersGroup = new THREE.Group();
    scene.add(playersGroup);
    const playerBeacons = new Map(); // visitor_id -> { group, ring, name }

    const renderPlayers = (rows) => {
      setActiveCount(rows.length);
      const activeIds = new Set();

      rows.forEach((row) => {
        const vid = String(row.visitor_id);
        activeIds.add(vid);
        const [x, y, z] = gpsTo3D(row.lat, row.lng);
        const name = row.visitors?.display_name || row.display_name || `Player #${vid}`;

        if (!playerBeacons.has(vid)) {
          const group = new THREE.Group();

          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
          );
          dot.position.y = 0.8;

          const ring = new THREE.Mesh(
            new THREE.RingGeometry(1.1, 1.65, 24),
            new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.2;

          const sprite = createNameSprite(name);
          group.add(dot, ring, sprite);
          playersGroup.add(group);
          playerBeacons.set(vid, { group, ring, sprite, name });
        } else {
          const existing = playerBeacons.get(vid);
          if (existing.name !== name) {
            existing.group.remove(existing.sprite);
            existing.sprite.material.map?.dispose();
            existing.sprite.material.dispose();
            const nextSprite = createNameSprite(name);
            existing.group.add(nextSprite);
            existing.sprite = nextSprite;
            existing.name = name;
          }
        }

        playerBeacons.get(vid).group.position.set(x, y, z);
      });

      // Hapus player yang sudah tidak aktif
      for (const [vid, item] of playerBeacons.entries()) {
        if (!activeIds.has(vid)) {
          playersGroup.remove(item.group);
          playerBeacons.delete(vid);
        }
      }
    };

    // 5. Ambil Player Aktif (10 menit terakhir) dari Supabase (dengan guard anti-overlap)
    let isFetchingPlayers = false;
    const fetchActivePlayers = async () => {
      if (isFetchingPlayers) return;
      isFetchingPlayers = true;
      try {
        if (isDemoMode || !isSupabaseConfigured || !supabase) {
          renderPlayers(demoLocations);
          return;
        }

        const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
        const { data, error } = await supabase
          .from('live_locations')
          .select('visitor_id, lat, lng, updated_at, visitors(display_name)')
          .gte('updated_at', cutoff);
        if (!error && data) {
          renderPlayers(data);
        }
      } finally {
        isFetchingPlayers = false;
      }
    };

    fetchActivePlayers();
    const pollTimer = setInterval(fetchActivePlayers, 4000);

    // Tambahan Supabase Realtime agar perubahan posisi langsung terbaca seketika
    let realtimeChannel = null;
    if (!isDemoMode && isSupabaseConfigured && supabase) {
      realtimeChannel = supabase
        .channel('park-3d-live-locations')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'live_locations' },
          () => {
            fetchActivePlayers();
          }
        )
        .subscribe();
    }

    // 6. Render Loop & Animasi Radar Player
    let animId;
    const startTime = performance.now();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) / 1000;
      controls.update();

      playerBeacons.forEach(({ ring }) => {
        const s = 1.0 + (Math.sin(elapsed * 3) + 1) * 0.4;
        ring.scale.set(s, s, s);
      });

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      clearInterval(pollTimer);
      if (realtimeChannel && supabase) {
        supabase.removeChannel(realtimeChannel);
      }
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [isDemoMode, modelUrl, reloadTick]);

  return (
    <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden h-[560px]">
      {/* Top Overlay */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl border border-gray-200/80 shadow-md flex items-center gap-2 text-xs font-bold text-forest">
          <Users className="w-4 h-4 text-blue-600" />
          <span>{activeCount} Pengunjung di Peta 3D</span>
          <span className="text-[10px] text-gray-700 font-normal border-l border-gray-200 pl-2 ml-1">
            (Filter &lt; 10 menit • Realtime / 4 dtk)
          </span>
        </div>

        <div className="pointer-events-auto bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-gray-200/80 shadow-sm text-[11px] font-medium text-gray-700 flex items-center gap-1.5">
          <Box className="w-3.5 h-3.5 text-forest" />
          <span>Drag: Putar • Scroll: Zoom • Klik Kanan: Geser</span>
        </div>
      </div>

      {/* Loading / Error State */}
      {isModelLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-sky-100/70 backdrop-blur-sm text-forest">
          <div className="w-8 h-8 border-3 border-forest/30 border-t-forest rounded-full animate-spin mb-2" />
          <p className="text-xs font-bold">Memuat Model 3D Hutan UNESA...</p>
        </div>
      )}

      {modelError && (
        <div className="absolute bottom-4 right-4 z-20 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{modelError}</span>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="ml-1 px-2 py-1 rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* 3D Mount Container */}
      <div ref={mountRef} className="w-full h-full" />
    </div>
  );
}

export default Park3DPlayerMap;
