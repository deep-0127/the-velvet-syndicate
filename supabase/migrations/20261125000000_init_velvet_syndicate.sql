-- ============================================================================
-- THE VELVET SYNDICATE — Initial Supabase PostgreSQL Migration
-- Split-Table Zero-Leak Security, 12 Core Tables, Authorized Player View RPC,
-- and 30-Day Transient Data TTL Purge
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (Host accounts via Supabase Auth: Google OAuth / Magic Link)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Club Host',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. ROSTERS (Host's Saved Preset Rosters — replaces hardcoded names)
create table if not exists public.rosters (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  player_names text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. RULE PRESETS (Saved Grouped Settings)
create table if not exists public.rule_presets (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  settings jsonb not null,
  created_at timestamptz not null default now()
);

-- 4. CUSTOM ROLES (Host-defined custom roles for Phase 3 shareable scripts)
create table if not exists public.custom_roles (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  faction text not null check (faction in ('town', 'syndicate', 'neutral')),
  definition jsonb not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. ROOMS (Tabletop & Multi-Device Live Rooms — invite-only 4-char code)
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code char(4) not null unique,
  host_id uuid references public.profiles(id) on delete set null,
  mode text not null default 'tabletop' check (mode in ('tabletop', 'live_room')),
  phase text not null default 'setup',
  round integer not null default 1,
  settings jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. ROOM PLAYERS (Public seat data ONLY — never stores secret roles)
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  seat_index integer not null,
  nickname text not null,
  alive boolean not null default true,
  revealed_role text,
  cleaned_by_janitor boolean not null default false,
  magistrate_revealed boolean not null default false,
  ghost_vote_used boolean not null default false,
  is_muted boolean not null default false,
  guest_token_hash text, -- SHA-256 hash of Guest Session JWT (zero PII)
  joined_at timestamptz not null default now(),
  unique (room_id, seat_index)
);

-- 7. ROOM PLAYER SECRETS (Split-Table Zero-Leak: ZERO direct SELECT for non-hosts)
create table if not exists public.room_player_secrets (
  player_id uuid primary key references public.room_players(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  true_role text not null,
  perceived_role text not null, -- Deluded players only ever see perceived_role
  faction text not null check (faction in ('town', 'syndicate', 'neutral')),
  executioner_target_id uuid references public.room_players(id) on delete set null,
  private_state jsonb not null default '{}'::jsonb
);

-- 8. NIGHT ACTIONS (Submitted actions per round)
create table if not exists public.night_actions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  round integer not null,
  actor_id uuid not null references public.room_players(id) on delete cascade,
  action_type text not null,
  target_id uuid references public.room_players(id) on delete set null,
  secondary_target_id uuid references public.room_players(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  unique (room_id, round, actor_id)
);

-- 9. DAY VOTES (Forensic Vote Matrix ledger)
create table if not exists public.day_votes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  round integer not null,
  nominator_id uuid references public.room_players(id) on delete set null,
  nominee_id uuid not null references public.room_players(id) on delete cascade,
  voter_id uuid not null references public.room_players(id) on delete cascade,
  choice text not null check (choice in ('guilty', 'innocent', 'abstain')),
  is_ghost_vote boolean not null default false,
  created_at timestamptz not null default now(),
  unique (room_id, round, nominee_id, voter_id)
);

-- 10. GAME SNAPSHOTS (Immutable event-sourced snapshots for Undo/Rewind/Replay & Bug Reports)
create table if not exists public.game_snapshots (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  seq integer not null,
  round integer not null,
  phase text not null,
  state_json jsonb not null,
  created_at timestamptz not null default now(),
  unique (room_id, seq)
);

-- 11. GAME EVENTS (Public Midnight Gazette + Private Dossier Inbox)
create table if not exists public.game_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  round integer not null,
  phase text not null,
  visibility text not null check (visibility in ('public', 'syndicate', 'private')),
  recipient_ids uuid[] not null default '{}',
  category text not null,
  title text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- 12. ISSUE REPORTS (Universal In-App Spoiler-Safe Diagnostics)
create table if not exists public.issue_reports (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms(id) on delete set null,
  snapshot_id uuid references public.game_snapshots(id) on delete set null,
  reporter_user_id uuid references public.profiles(id) on delete set null,
  category text not null check (
    category in (
      'rules_bug',
      'sync_connection',
      'balance_feedback',
      'ui_mobile_glitch',
      'abuse',
      'feature_request'
    )
  ),
  description text not null,
  ui_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (Split-Table Zero-Leak Policy)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.rosters enable row level security;
alter table public.rule_presets enable row level security;
alter table public.custom_roles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.room_player_secrets enable row level security;
alter table public.night_actions enable row level security;
alter table public.day_votes enable row level security;
alter table public.game_snapshots enable row level security;
alter table public.game_events enable row level security;
alter table public.issue_reports enable row level security;

-- Host owns their profile, rosters, presets, custom roles
create policy "profiles_own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "rosters_own" on public.rosters
  for all using (auth.uid() = host_id) with check (auth.uid() = host_id);

create policy "rule_presets_own" on public.rule_presets
  for all using (auth.uid() = host_id) with check (auth.uid() = host_id);

create policy "custom_roles_own_or_public" on public.custom_roles
  for select using (auth.uid() = host_id or is_public = true);
create policy "custom_roles_write_own" on public.custom_roles
  for all using (auth.uid() = host_id) with check (auth.uid() = host_id);

-- Rooms & Public Seats: Host manages; public seat read allowed by room lookup
create policy "rooms_host_all" on public.rooms
  for all using (auth.uid() = host_id) with check (auth.uid() = host_id);

create policy "room_players_host_all" on public.room_players
  for all using (
    exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid())
  );

-- ZERO-LEAK SECRETS: Strictly Host-only direct access (players MUST use SECURITY DEFINER RPC)
create policy "room_player_secrets_host_only" on public.room_player_secrets
  for all using (
    exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid())
  );

create policy "night_actions_host_only" on public.night_actions
  for all using (
    exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid())
  );

create policy "day_votes_host_only" on public.day_votes
  for all using (
    exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid())
  );

create policy "game_snapshots_host_only" on public.game_snapshots
  for all using (
    exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid())
  );

create policy "game_events_host_only" on public.game_events
  for all using (
    exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid())
  );

-- Issue Reports: Anyone may insert via Edge Function; only reporter or service role reads
create policy "issue_reports_insert_auth" on public.issue_reports
  for insert with check (true);
create policy "issue_reports_read_own" on public.issue_reports
  for select using (auth.uid() = reporter_user_id);

-- ============================================================================
-- AUTHORIZED PLAYER VIEW RPC (SECURITY DEFINER — Zero-Leak Projection)
-- Returns ONLY:
--   1. Public room state + public player seats (with revealed dead roles only)
--   2. Caller's own perceived_role (never leaks Deluded true_role!)
--   3. Teammates ONLY if mafiaCoordination <> 'blind' AND caller is Syndicate
--      AND caller is NOT sleeper_agent (also hides sleeper_agent from teammates)
--   4. Public events + caller's own private dossier events
-- ============================================================================
create or replace function public.get_authorized_player_view(
  p_room_code text,
  p_guest_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_me public.room_players%rowtype;
  v_secret public.room_player_secrets%rowtype;
  v_coord text;
  v_teammates jsonb := '[]'::jsonb;
  v_seats jsonb;
  v_events jsonb;
begin
  select * into v_room
  from public.rooms
  where code = upper(trim(p_room_code))
  limit 1;

  if not found then
    return jsonb_build_object('error', 'room_not_found');
  end if;

  select * into v_me
  from public.room_players
  where room_id = v_room.id
    and guest_token_hash = p_guest_token_hash
  limit 1;

  if not found then
    return jsonb_build_object('error', 'unauthorized_guest');
  end if;

  select * into v_secret
  from public.room_player_secrets
  where player_id = v_me.id;

  v_coord := coalesce(v_room.settings->'syndicateProtocol'->>'coordinationTier', 'full_syndicate');

  -- Reveal Syndicate teammates only when allowed
  if v_secret.faction = 'syndicate'
     and v_secret.true_role <> 'sleeper_agent'
     and v_coord <> 'blind' then
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'player_id', rp.id,
          'nickname', rp.nickname,
          'role', s.true_role
        )
      ),
      '[]'::jsonb
    )
    into v_teammates
    from public.room_player_secrets s
    join public.room_players rp on rp.id = s.player_id
    where s.room_id = v_room.id
      and s.faction = 'syndicate'
      and s.true_role <> 'sleeper_agent'
      and s.player_id <> v_me.id;
  end if;

  -- Public seat list (never includes true_role for living unrevealed players)
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', rp.id,
        'seat_index', rp.seat_index,
        'nickname', rp.nickname,
        'alive', rp.alive,
        'revealed_role', rp.revealed_role,
        'cleaned_by_janitor', rp.cleaned_by_janitor,
        'magistrate_revealed', rp.magistrate_revealed,
        'ghost_vote_used', rp.ghost_vote_used
      )
      order by rp.seat_index
    ),
    '[]'::jsonb
  )
  into v_seats
  from public.room_players rp
  where rp.room_id = v_room.id;

  -- Public events + caller's private inbox + syndicate channel (if eligible)
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', e.id,
        'round', e.round,
        'phase', e.phase,
        'visibility', e.visibility,
        'category', e.category,
        'title', e.title,
        'message', e.message,
        'created_at', e.created_at
      )
      order by e.created_at asc
    ),
    '[]'::jsonb
  )
  into v_events
  from public.game_events e
  where e.room_id = v_room.id
    and (
      e.visibility = 'public'
      or (e.visibility = 'private' and v_me.id = any(e.recipient_ids))
      or (
        e.visibility = 'syndicate'
        and v_secret.faction = 'syndicate'
        and v_secret.true_role <> 'sleeper_agent'
        and v_coord = 'full_syndicate'
      )
    );

  return jsonb_build_object(
    'room', jsonb_build_object(
      'id', v_room.id,
      'code', v_room.code,
      'mode', v_room.mode,
      'phase', v_room.phase,
      'round', v_room.round,
      'status', v_room.status
    ),
    'self', jsonb_build_object(
      'id', v_me.id,
      'nickname', v_me.nickname,
      'seat_index', v_me.seat_index,
      'alive', v_me.alive,
      'perceived_role', v_secret.perceived_role,
      'ghost_vote_used', v_me.ghost_vote_used
    ),
    'teammates', v_teammates,
    'seats', v_seats,
    'events', v_events
  );
end;
$$;

-- ============================================================================
-- 30-DAY TRANSIENT DATA TTL PURGE (Privacy & Cost Hygiene)
-- ============================================================================
create or replace function public.purge_expired_rooms()
returns integer
language plpgsql
security definer
as $$
declare
  v_deleted integer;
begin
  delete from public.rooms
  where updated_at < now() - interval '30 days';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- Optional pg_cron schedule (runs daily at 04:00 UTC when pg_cron is enabled)
-- select cron.schedule('velvet-syndicate-30d-purge', '0 4 * * *', $$select public.purge_expired_rooms();$$);
