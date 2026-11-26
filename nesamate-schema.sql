-- ==============================================================================
-- NesaMate Admin & Central Database Schema
-- File: nesamate-schema.sql
-- Digunakan untuk inisialisasi tabel, RLS, Realtime, dan RPC admin_* di Supabase
-- ==============================================================================

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. TABEL PUSAT NESAMATE

-- Tabel Pengunjung
create table if not exists public.visitors (
    id text primary key,
    display_name text not null default 'Pengunjung',
    created_at timestamptz not null default now()
);

-- Tabel 6 Pos Tantangan
create table if not exists public.posts (
    id int primary key,
    spot_id text not null,
    name text not null,
    title text not null,
    description text,
    lat double precision not null,
    lng double precision not null,
    keyword text not null,
    badge text,
    created_at timestamptz not null default now()
);

-- Tabel Check-in Pengunjung di Pos
create table if not exists public.checkins (
    id bigint generated always as identity primary key,
    visitor_id text not null references public.visitors(id) on delete cascade,
    post_id int not null references public.posts(id) on delete cascade,
    created_at timestamptz not null default now()
);

-- Tabel Event Pos (misal: 'completed', 'quiz_submitted', dll)
create table if not exists public.pos_events (
    id bigint generated always as identity primary key,
    visitor_id text not null references public.visitors(id) on delete cascade,
    post_id int not null references public.posts(id) on delete cascade,
    event_type text not null default 'completed',
    created_at timestamptz not null default now()
);

-- Tabel Live Location Pengunjung (untuk marker realtime di peta)
create table if not exists public.live_locations (
    visitor_id text primary key references public.visitors(id) on delete cascade,
    display_name text default 'Pengunjung',
    lat double precision not null,
    lng double precision not null,
    updated_at timestamptz not null default now()
);

-- Tabel Sesi Jogging
create table if not exists public.jogging_sessions (
    id text primary key,
    visitor_id text not null references public.visitors(id) on delete cascade,
    started_at timestamptz not null default now(),
    ended_at timestamptz,
    distance_m numeric not null default 0
);

-- Tabel Titik Lintasan Jogging (untuk Heatmap)
create table if not exists public.jogging_points (
    id bigint generated always as identity primary key,
    session_id text not null references public.jogging_sessions(id) on delete cascade,
    lat double precision not null,
    lng double precision not null,
    recorded_at timestamptz not null default now()
);

-- 3. INDEX UNTUK PERFORMA
create index if not exists idx_checkins_post on public.checkins(post_id);
create index if not exists idx_checkins_created on public.checkins(created_at);
create index if not exists idx_pos_events_post on public.pos_events(post_id, event_type);
create index if not exists idx_pos_events_created on public.pos_events(created_at);
create index if not exists idx_live_locations_updated on public.live_locations(updated_at);
create index if not exists idx_jogging_points_recorded on public.jogging_points(recorded_at);

-- 4. KEAMANAN & ROLE HELPER
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

-- Aktifkan Row Level Security (RLS)
alter table public.visitors enable row level security;
alter table public.posts enable row level security;
alter table public.checkins enable row level security;
alter table public.pos_events enable row level security;
alter table public.live_locations enable row level security;
alter table public.jogging_sessions enable row level security;
alter table public.jogging_points enable row level security;

-- Policy RLS: Admin dapat membaca (SELECT) seluruh tabel
drop policy if exists "Admin select visitors" on public.visitors;
create policy "Admin select visitors" on public.visitors for select using (public.is_admin());

drop policy if exists "Admin select posts" on public.posts;
create policy "Admin select posts" on public.posts for select using (true); -- Pos boleh dibaca publik

drop policy if exists "Admin select checkins" on public.checkins;
create policy "Admin select checkins" on public.checkins for select using (public.is_admin());

drop policy if exists "Admin select pos_events" on public.pos_events;
create policy "Admin select pos_events" on public.pos_events for select using (public.is_admin());

drop policy if exists "Admin select live_locations" on public.live_locations;
create policy "Admin select live_locations" on public.live_locations for select using (public.is_admin());

drop policy if exists "Admin select jogging_sessions" on public.jogging_sessions;
create policy "Admin select jogging_sessions" on public.jogging_sessions for select using (public.is_admin());

drop policy if exists "Admin select jogging_points" on public.jogging_points;
create policy "Admin select jogging_points" on public.jogging_points for select using (public.is_admin());

-- 5. REALTIME PUBLICATION
-- Tambahkan tabel ke publikasi supabase_realtime
alter publication supabase_realtime add table public.live_locations;
alter publication supabase_realtime add table public.checkins;
alter publication supabase_realtime add table public.pos_events;

-- 6. RPC FUNCTIONS KHUSUS DASHBOARD ADMIN

-- RPC: admin_summary()
create or replace function public.admin_summary()
returns json
language plpgsql
security definer
stable
as $$
declare
    _total_visitors bigint;
    _total_checkins bigint;
    _completed_all_posts bigint;
    _jogging_sessions bigint;
    _jogging_distance_m numeric;
    _total_pos_count int;
begin
    if not public.is_admin() then
        raise exception 'forbidden: Hanya admin yang diizinkan';
    end if;

    select count(*) into _total_pos_count from public.posts;
    select count(*) into _total_visitors from public.visitors;
    select count(*) into _total_checkins from public.checkins;
    
    -- Pengunjung yang menyelesaikan semua pos (asumsi event_type = 'completed')
    select count(*) into _completed_all_posts
    from (
        select visitor_id
        from public.pos_events
        where event_type = 'completed'
        group by visitor_id
        having count(distinct post_id) >= coalesce(nullif(_total_pos_count, 0), 6)
    ) sub;

    select count(*), coalesce(sum(distance_m), 0)
    into _jogging_sessions, _jogging_distance_m
    from public.jogging_sessions;

    return json_build_object(
        'total_visitors', coalesce(_total_visitors, 0),
        'total_checkins', coalesce(_total_checkins, 0),
        'completed_all_posts', coalesce(_completed_all_posts, 0),
        'jogging_sessions', coalesce(_jogging_sessions, 0),
        'jogging_distance_m', round(coalesce(_jogging_distance_m, 0)::numeric, 1)
    );
end;
$$;

-- RPC: admin_pos_stats()
create or replace function public.admin_pos_stats()
returns table (
    pos_id int,
    pos_name text,
    lat double precision,
    lng double precision,
    total_checkins bigint,
    total_completed bigint
)
language plpgsql
security definer
stable
as $$
begin
    if not public.is_admin() then
        raise exception 'forbidden: Hanya admin yang diizinkan';
    end if;

    return query
    select 
        p.id as pos_id,
        p.name as pos_name,
        p.lat,
        p.lng,
        count(distinct c.id) as total_checkins,
        count(distinct case when pe.event_type = 'completed' then pe.id end) as total_completed
    from public.posts p
    left join public.checkins c on c.post_id = p.id
    left join public.pos_events pe on pe.post_id = p.id
    group by p.id, p.name, p.lat, p.lng
    order by p.id asc;
end;
$$;

-- RPC: admin_timeline(days int)
create or replace function public.admin_timeline(days int default 7)
returns table (
    tanggal text,
    total_checkins bigint,
    pengunjung_aktif bigint
)
language plpgsql
security definer
stable
as $$
begin
    if not public.is_admin() then
        raise exception 'forbidden: Hanya admin yang diizinkan';
    end if;

    return query
    with day_series as (
        select generate_series(
            (now() at time zone 'Asia/Jakarta')::date - ((days - 1) * interval '1 day'),
            (now() at time zone 'Asia/Jakarta')::date,
            interval '1 day'
        )::date as d
    )
    select 
        to_char(ds.d, 'YYYY-MM-DD') as tanggal,
        count(c.id) as total_checkins,
        count(distinct c.visitor_id) as pengunjung_aktif
    from day_series ds
    left join public.checkins c on (c.created_at at time zone 'Asia/Jakarta')::date = ds.d
    group by ds.d
    order by ds.d asc;
end;
$$;

-- RPC: admin_hourly(days int)
create or replace function public.admin_hourly(days int default 7)
returns table (
    jam int,
    total_checkins bigint
)
language plpgsql
security definer
stable
as $$
begin
    if not public.is_admin() then
        raise exception 'forbidden: Hanya admin yang diizinkan';
    end if;

    return query
    with hour_series as (
        select generate_series(0, 23) as h
    )
    select 
        hs.h as jam,
        count(c.id) as total_checkins
    from hour_series hs
    left join public.checkins c on 
        extract(hour from c.created_at at time zone 'Asia/Jakarta') = hs.h
        and c.created_at >= (now() - (days * interval '1 day'))
    group by hs.h
    order by hs.h asc;
end;
$$;

-- RPC: admin_heatmap(days int)
create or replace function public.admin_heatmap(days int default 7)
returns table (
    lat double precision,
    lng double precision
)
language plpgsql
security definer
stable
as $$
begin
    if not public.is_admin() then
        raise exception 'forbidden: Hanya admin yang diizinkan';
    end if;

    return query
    select 
        round(jp.lat::numeric, 4)::double precision as lat,
        round(jp.lng::numeric, 4)::double precision as lng
    from public.jogging_points jp
    where jp.recorded_at >= (now() - (days * interval '1 day'))
    limit 5000;
end;
$$;

-- RPC: admin_jogging_recent(n int)
create or replace function public.admin_jogging_recent(n int default 20)
returns table (
    id text,
    visitor_id text,
    started_at timestamptz,
    ended_at timestamptz,
    distance_m numeric
)
language plpgsql
security definer
stable
as $$
begin
    if not public.is_admin() then
        raise exception 'forbidden: Hanya admin yang diizinkan';
    end if;

    return query
    select 
        js.id,
        'Pengunjung #' || substr(js.visitor_id, 1, 6) as visitor_id,
        js.started_at,
        js.ended_at,
        js.distance_m
    from public.jogging_sessions js
    order by js.started_at desc
    limit coalesce(n, 20);
end;
$$;

-- 7. SEED DATA 6 POS TANTANGAN HUTAN UNESA LIDAH WETAN
insert into public.posts (id, spot_id, name, title, description, lat, lng, keyword, badge)
values 
  (1, 'LOC025', 'Pos 1: Pixora', 'Tantangan Foto AI Artistik (Pixora)', 'Kunjungi stan Pixora di Hutan UNESA dan ubah potret wajahmu menjadi karya seni unik.', -7.300603, 112.670254, 'PIXORA', '🎨 Kreator Seni AI'),
  (2, 'LOC026', 'Pos 2: BIOVA', 'Tantangan Eksplorasi BIOVA', 'Temui tim penjaga di stan BIOVA dan pelajari inovasi proyek TRM di kawasan Hutan UNESA.', -7.300958, 112.670983, 'BIOVA', '🔬 Penjelajah BIOVA'),
  (3, 'LOC027', 'Pos 3: Wildex', 'Tantangan Eksplorasi Satwa (Wildex)', 'Pindai satwa di sekitar Hutan UNESA dengan aplikasi Wildex untuk membuka Card Index sistem respiratori hewan.', -7.300992, 112.670338, 'WILDEX', '🦊 Ahli Satwa Wildex'),
  (4, 'LOC028', 'Pos 4: BioSphere', 'Tantangan Sensor Lingkungan IoT (BioSphere)', 'Amati pemantauan suhu, kelembapan, dan pH air kolam berbasis IoT di stan BioSphere.', -7.300995, 112.671087, 'BIOSPHERE', '🌡️ Penjaga Ekosistem IoT'),
  (5, 'LOC029', 'Pos 5: Animora', 'Tantangan Augmented Reality 3D (Animora)', 'Pindai gambar hewan menggunakan kamera AR Animora untuk melihat model hewan 3D secara langsung.', -7.300395, 112.670696, 'ANIMORA', '📱 Kolektor AR Animora'),
  (6, 'LOC030', 'Pos 6: SmartPark Vision', 'Tantangan Deteksi Aktivitas YOLOv8 (SmartPark Vision)', 'Kunjungi stan SmartPark Vision dan amati pemantauan kepadatan pengunjung serta klasifikasi aktivitas.', -7.300096, 112.671238, 'SMARTPARK', '📹 Pengawas SmartPark')
on conflict (id) do update set
  name = excluded.name,
  title = excluded.title,
  description = excluded.description,
  lat = excluded.lat,
  lng = excluded.lng,
  keyword = excluded.keyword,
  badge = excluded.badge;

-- Selesai!
