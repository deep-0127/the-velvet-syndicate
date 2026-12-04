-- ============================================================================
-- THE VELVET SYNDICATE — Per-Room Player Recovery PIN (Name + PIN Rejoin)
-- Allows every guest to set a room-scoped 4–6 digit PIN (stored only as a
-- salted SHA-256 hash) so they can reclaim their exact seat & secret dossier
-- after connection drops, browser clears, or device switches.
-- ============================================================================

-- 1. Add pin_hash column to public.room_players (never exposed publicly)
alter table public.room_players
  add column if not exists pin_hash text;

-- 2. Enforce unique nickname per room (case-insensitive, trimmed) so
--    (room_code, nickname, pin) maps unambiguously to a single seat.
create unique index if not exists idx_room_players_room_nickname_unique
  on public.room_players (room_id, lower(trim(nickname)));

-- 3. Update get_authorized_player_view to include boolean `has_pin` on `self`
--    (never exposes pin_hash or other players' PIN status).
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
      'ghost_vote_used', v_me.ghost_vote_used,
      'has_pin', (v_me.pin_hash is not null)
    ),
    'teammates', v_teammates,
    'seats', v_seats,
    'events', v_events
  );
end;
$$;

-- 4. JOIN ROOM WITH PIN RPC (SECURITY DEFINER)
--    Claims a new seat in a room's setup lobby and stores the player's
--    salted SHA-256 PIN hash + guest session token hash.
create or replace function public.join_room_with_pin(
  p_room_code text,
  p_nickname text,
  p_pin_hash text,
  p_guest_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_clean_name text := regexp_replace(trim(coalesce(p_nickname, '')), '\s+', ' ', 'g');
  v_existing public.room_players%rowtype;
  v_next_seat integer;
  v_player_count integer;
  v_inserted public.room_players%rowtype;
begin
  if length(v_clean_name) < 1 or length(v_clean_name) > 32 then
    return jsonb_build_object('error', 'invalid_nickname');
  end if;

  if coalesce(length(trim(p_pin_hash)), 0) < 32 then
    return jsonb_build_object('error', 'invalid_pin');
  end if;

  if coalesce(length(trim(p_guest_token_hash)), 0) < 32 then
    return jsonb_build_object('error', 'invalid_guest_token');
  end if;

  select * into v_room
  from public.rooms
  where code = upper(trim(p_room_code))
    and status = 'active'
  limit 1;

  if not found then
    return jsonb_build_object('error', 'room_not_found');
  end if;

  -- Check if nickname is already seated in this room
  select * into v_existing
  from public.room_players
  where room_id = v_room.id
    and lower(trim(nickname)) = lower(v_clean_name)
  limit 1;

  if found then
    return jsonb_build_object('error', 'nickname_taken');
  end if;

  if v_room.phase <> 'setup' then
    return jsonb_build_object('error', 'room_already_started');
  end if;

  select count(*), coalesce(max(seat_index) + 1, 0)
  into v_player_count, v_next_seat
  from public.room_players
  where room_id = v_room.id;

  if v_player_count >= 20 then
    return jsonb_build_object('error', 'room_full');
  end if;

  insert into public.room_players (
    room_id,
    seat_index,
    nickname,
    guest_token_hash,
    pin_hash
  )
  values (
    v_room.id,
    v_next_seat,
    v_clean_name,
    trim(p_guest_token_hash),
    trim(p_pin_hash)
  )
  returning * into v_inserted;

  return jsonb_build_object(
    'ok', true,
    'room_code', v_room.code,
    'player_id', v_inserted.id,
    'nickname', v_inserted.nickname,
    'seat_index', v_inserted.seat_index,
    'has_pin', true
  );
exception
  when unique_violation then
    return jsonb_build_object('error', 'nickname_taken');
end;
$$;

-- 5. REJOIN ROOM WITH NAME + PIN RPC (SECURITY DEFINER)
--    Verifies (room_code, nickname, pin_hash), rotates guest_token_hash so
--    the reconnecting device immediately reclaims the exact seat & dossier.
create or replace function public.rejoin_room_with_pin(
  p_room_code text,
  p_nickname text,
  p_pin_hash text,
  p_new_guest_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_clean_name text := regexp_replace(trim(coalesce(p_nickname, '')), '\s+', ' ', 'g');
  v_player public.room_players%rowtype;
begin
  if length(v_clean_name) < 1 or coalesce(length(trim(p_pin_hash)), 0) < 32 then
    return jsonb_build_object('error', 'invalid_credentials');
  end if;

  if coalesce(length(trim(p_new_guest_token_hash)), 0) < 32 then
    return jsonb_build_object('error', 'invalid_guest_token');
  end if;

  select * into v_room
  from public.rooms
  where code = upper(trim(p_room_code))
    and status = 'active'
  limit 1;

  if not found then
    return jsonb_build_object('error', 'room_not_found');
  end if;

  select * into v_player
  from public.room_players
  where room_id = v_room.id
    and lower(trim(nickname)) = lower(v_clean_name)
  limit 1;

  if not found then
    return jsonb_build_object('error', 'invalid_credentials');
  end if;

  if v_player.pin_hash is null then
    return jsonb_build_object('error', 'pin_not_set');
  end if;

  if v_player.pin_hash <> trim(p_pin_hash) then
    return jsonb_build_object('error', 'invalid_credentials');
  end if;

  update public.room_players
  set guest_token_hash = trim(p_new_guest_token_hash)
  where id = v_player.id;

  return jsonb_build_object(
    'ok', true,
    'room_code', v_room.code,
    'player_id', v_player.id,
    'nickname', v_player.nickname,
    'seat_index', v_player.seat_index,
    'phase', v_room.phase,
    'round', v_room.round,
    'has_pin', true
  );
end;
$$;

-- 6. SET / UPDATE PLAYER PIN RPC (SECURITY DEFINER)
--    Lets an already-seated guest set or rotate their recovery PIN anytime.
create or replace function public.set_player_pin(
  p_room_code text,
  p_guest_token_hash text,
  p_pin_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_player public.room_players%rowtype;
begin
  if coalesce(length(trim(p_pin_hash)), 0) < 32 then
    return jsonb_build_object('error', 'invalid_pin');
  end if;

  select * into v_room
  from public.rooms
  where code = upper(trim(p_room_code))
    and status = 'active'
  limit 1;

  if not found then
    return jsonb_build_object('error', 'room_not_found');
  end if;

  select * into v_player
  from public.room_players
  where room_id = v_room.id
    and guest_token_hash = trim(p_guest_token_hash)
  limit 1;

  if not found then
    return jsonb_build_object('error', 'unauthorized_guest');
  end if;

  update public.room_players
  set pin_hash = trim(p_pin_hash)
  where id = v_player.id;

  return jsonb_build_object(
    'ok', true,
    'player_id', v_player.id,
    'has_pin', true
  );
end;
$$;

grant execute on function public.join_room_with_pin(text, text, text, text) to anon, authenticated;
grant execute on function public.rejoin_room_with_pin(text, text, text, text) to anon, authenticated;
grant execute on function public.set_player_pin(text, text, text) to anon, authenticated;
grant execute on function public.get_authorized_player_view(text, text) to anon, authenticated;
