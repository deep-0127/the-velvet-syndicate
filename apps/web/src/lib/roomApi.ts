'use client';

import { getSupabaseClient } from './supabase';

export interface GuestSession {
  roomCode: string;
  playerId: string;
  nickname: string;
  guestToken: string;
  guestTokenHash: string;
}

export interface HostSession {
  roomCode: string;
  roomId: string;
  hostToken: string;
}

export interface AuthorizedPlayerView {
  error?: string;
  room: {
    id: string;
    code: string;
    mode: string;
    phase: string;
    round: number;
    status: string;
  };
  self: {
    id: string;
    nickname: string;
    seat_index: number;
    alive: boolean;
    perceived_role: string | null;
    ghost_vote_used: boolean;
  };
  teammates: Array<{ player_id: string; nickname: string; role: string }>;
  seats: Array<{
    id: string;
    seat_index: number;
    nickname: string;
    alive: boolean;
    revealed_role: string | null;
    cleaned_by_janitor: boolean;
    magistrate_revealed: boolean;
    ghost_vote_used: boolean;
  }>;
  events: Array<{
    id: string;
    round: number;
    phase: string;
    visibility: string;
    category: string;
    title: string;
    message: string;
    created_at: string;
  }>;
}

// In-flight deduplication + client-side idempotency keys so a rapid double-tap never submits twice
const inFlightRequests = new Map<string, Promise<unknown>>();

function buildRequestFingerprint(payload: Record<string, unknown>): string {
  const { idempotency_key: _ignored, ...rest } = payload;
  void _ignored;
  return JSON.stringify(rest);
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function callRoomApi<T = Record<string, unknown>>(
  payload: Record<string, unknown>
): Promise<T> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured. Check apps/web/.env.local.');
  }

  const fingerprint = buildRequestFingerprint(payload);
  const existing = inFlightRequests.get(fingerprint);
  if (existing) {
    return existing as Promise<T>;
  }

  const bodyWithKey = {
    ...payload,
    idempotency_key:
      typeof payload.idempotency_key === 'string' && payload.idempotency_key
        ? payload.idempotency_key
        : generateIdempotencyKey(),
  };

  const requestPromise = (async () => {
    const { data, error } = await supabase.functions.invoke('room-api', { body: bodyWithKey });
    if (error) throw new Error(error.message || 'Room API request failed');
    if (data && typeof data === 'object' && 'error' in data && data.error) {
      throw new Error(String(data.error));
    }
    return data as T;
  })();

  inFlightRequests.set(fingerprint, requestPromise);
  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(fingerprint);
  }
}

export async function fetchAuthorizedPlayerView(
  roomCode: string,
  guestTokenHash: string
): Promise<AuthorizedPlayerView> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('get_authorized_player_view', {
    p_room_code: roomCode.toUpperCase(),
    p_guest_token_hash: guestTokenHash,
  });
  if (error) throw new Error(error.message);
  return data as AuthorizedPlayerView;
}

/**
 * Lightweight Realtime ping channel — ZERO secret roles ever traverse WebSockets.
 * Clients simply refetch their own authorized projection when a ping arrives.
 */
export function subscribeToRoomPings(roomCode: string, onPing: () => void): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};
  const channel = supabase
    .channel(`velvet-room-${roomCode.toUpperCase()}`)
    .on('broadcast', { event: 'room_ping' }, () => {
      onPing();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function broadcastRoomPing(roomCode: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const channel = supabase.channel(`velvet-room-${roomCode.toUpperCase()}`);
  await channel.subscribe();
  await channel.send({
    type: 'broadcast',
    event: 'room_ping',
    payload: { ts: Date.now() },
  });
  supabase.removeChannel(channel);
}

// LocalStorage session persistence for full reconnect recovery
const GUEST_KEY = (code: string) => `velvet_guest_${code.toUpperCase()}`;
const SWR_VIEW_KEY = (code: string) => `velvet_swr_view_${code.toUpperCase()}`;
const HOST_KEY = 'velvet_host_session';

export function saveCachedPlayerView(roomCode: string, view: AuthorizedPlayerView) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(SWR_VIEW_KEY(roomCode), JSON.stringify(view));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadCachedPlayerView(roomCode: string): AuthorizedPlayerView | null {
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(SWR_VIEW_KEY(roomCode));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthorizedPlayerView;
  } catch {
    return null;
  }
}

export function saveGuestSession(session: GuestSession) {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(session);
  sessionStorage.setItem(GUEST_KEY(session.roomCode), serialized);
  localStorage.setItem(GUEST_KEY(session.roomCode), serialized);
}

export function loadGuestSession(roomCode: string): GuestSession | null {
  if (typeof window === 'undefined') return null;
  const raw =
    sessionStorage.getItem(GUEST_KEY(roomCode)) ?? localStorage.getItem(GUEST_KEY(roomCode));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GuestSession;
  } catch {
    return null;
  }
}

export function saveHostSession(session: HostSession) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(HOST_KEY, JSON.stringify(session));
}

export function loadHostSession(): HostSession | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(HOST_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as HostSession;
  } catch {
    return null;
  }
}

export function clearHostSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(HOST_KEY);
}
