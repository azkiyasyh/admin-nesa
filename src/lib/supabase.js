import { createClient } from '@supabase/supabase-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
const envAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const isEnvValid = Boolean(
  envUrl &&
  envAnonKey &&
  envUrl.startsWith('http') &&
  !envUrl.includes('your-project-id') &&
  !envAnonKey.includes('your-anon-key')
);

const createSupabaseInstance = (url, anonKey) =>
  createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });

export let isSupabaseConfigured = isEnvValid;
export let supabase = isEnvValid ? createSupabaseInstance(envUrl, envAnonKey) : null;

let configPromise = null;

/**
 * Mengambil konfigurasi Supabase terbaru secara dinamis dari NesaMate
 * (https://nesamate.vercel.app/api/config/public) agar otomatis ikut berpindah
 * saat database diganti di /setup.html, dengan fallback ke .env jika gagal.
 */
export async function getSupabaseClient() {
  if (configPromise) return configPromise;

  configPromise = (async () => {
    try {
      const res = await fetch('https://nesamate.vercel.app/api/config/public');
      if (res.ok) {
        const { supabase_url, supabase_anon_key } = await res.json();
        if (supabase_url && supabase_anon_key && supabase_url.startsWith('http')) {
          supabase = createSupabaseInstance(supabase_url, supabase_anon_key);
          isSupabaseConfigured = true;
          return supabase;
        }
      }
    } catch (err) {
      console.warn('Gagal mengambil config Supabase dinamis, memakai fallback .env:', err);
    }

    return supabase;
  })();

  return configPromise;
}
