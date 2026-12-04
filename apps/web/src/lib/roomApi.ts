'use client';

import { getSupabaseClient } from './supabase';

export interface GuestSession {
  roomCode: string;
  playerId: string;
  nickname: string;
  guestToken: string;
  guestTokenHash: string;
  hasPin?: boolean;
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
    has_pin?: boolean;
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

export type RoomPinErrorCode =
  | 'room_not_found'
  | 'nickname_taken'
  | 'room_already_started'
  | 'room_full'
  | 'invalid_nickname'
  | 'invalid_pin'
  | 'invalid_credentials'
  | 'pin_not_set'
  | 'unauthorized_guest'
  | 'unknown';

export class RoomPinError extends Error {
  code: RoomPinErrorCode;

  constructor(code: RoomPinErrorCode, message: string) {
    super(message);
    this.name = 'RoomPinError';
    this.code = code;
  }
}

const PIN_ERROR_MESSAGES: Record<RoomPinErrorCode, string> = {
  room_not_found: 'Room code not found or no longer active.',
  nickname_taken:
    'That guest name is already seated in this room. Switch to Rejoin Seat and enter your PIN to reconnect.',
  room_already_started:
    'This game is already in progress. Use Rejoin Seat with your Name & PIN to reconnect.',
  room_full: 'This table is already at maximum capacity (20 guests).',
  invalid_nickname: 'Enter a guest name between 1 and 32 characters.',
  invalid_pin: 'Enter a numeric PIN of 4 to 6 digits.',
  invalid_credentials: 'No matching seat found for that Name and PIN in this room.',
  pin_not_set: 'This seat does not have a recovery PIN set yet.',
  unauthorized_guest: 'Your session expired. Rejoin with your Name and PIN.',
  unknown: 'Unable to reach the room right now. Please try again.',
};

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

export function normalizeGuestName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function normalizePin(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function validatePin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

export function generateGuestToken(): string {
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `guest_${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Secure Web Crypto API is required for PIN hashing.');
  }
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Computes a room- and player-scoped SHA-256 hash of a guest's recovery PIN.
 * Plaintext PINs are never sent to or stored in Supabase.
 */
export async function hashRoomPin(
  roomCode: string,
  nickname: string,
  pin: string
): Promise<string> {
  const normalizedCode = normalizeRoomCode(roomCode);
  const normalizedName = normalizeGuestName(nickname).toLowerCase();
  const normalizedPin = normalizePin(pin);
  return sha256Hex(`velvet-pin-v1:${normalizedCode}:${normalizedName}:${normalizedPin}`);
}

function toRoomPinError(rawCode: unknown, fallback?: string): RoomPinError {
  const code = (
    typeof rawCode === 'string' && rawCode in PIN_ERROR_MESSAGES ? rawCode : 'unknown'
  ) as RoomPinErrorCode;
  return new RoomPinError(code, fallback ?? PIN_ERROR_MESSAGES[code]);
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

/**
 * Claims a new seat in a room with a player-chosen 4–6 digit recovery PIN.
 * Saves the guest session locally and notifies the room via Realtime ping.
 */
export async function joinRoomWithPin(params: {
  roomCode: string;
  nickname: string;
  pin: string;
}): Promise<GuestSession> {
  const roomCode = normalizeRoomCode(params.roomCode);
  const nickname = normalizeGuestName(params.nickname);
  const pin = normalizePin(params.pin);

  if (roomCode.length !== 4) {
    throw toRoomPinError('room_not_found', 'Enter a valid 4-character room code.');
  }
  if (!nickname || nickname.length > 32) {
    throw toRoomPinError('invalid_nickname');
  }
  if (!validatePin(pin)) {
    throw toRoomPinError('invalid_pin');
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new RoomPinError('unknown', 'Supabase is not configured.');
  }

  const guestToken = generateGuestToken();
  const [guestTokenHash, pinHash] = await Promise.all([
    sha256Hex(guestToken),
    hashRoomPin(roomCode, nickname, pin),
  ]);

  const { data, error } = await supabase.rpc('join_room_with_pin', {
    p_room_code: roomCode,
    p_nickname: nickname,
    p_pin_hash: pinHash,
    p_guest_token_hash: guestTokenHash,
  });

  if (error) {
    throw new RoomPinError('unknown', error.message || PIN_ERROR_MESSAGES.unknown);
  }

  const result = (data ?? {}) as Record<string, unknown>;
  if (result.error) {
    throw toRoomPinError(result.error);
  }

  const session: GuestSession = {
    roomCode: String(result.room_code ?? roomCode),
    playerId: String(result.player_id),
    nickname: String(result.nickname ?? nickname),
    guestToken,
    guestTokenHash,
    hasPin: true,
  };

  saveGuestSession(session);
  void broadcastRoomPing(session.roomCode);
  return session;
}

/**
 * Reclaims an existing seat in a room using (Room Code + Name + PIN).
 * Rotates the seat's guest_token_hash so the reconnecting device immediately
 * restores access to the player's secret role and private dossier.
 */
export async function rejoinRoomWithPin(params: {
  roomCode: string;
  nickname: string;
  pin: string;
}): Promise<GuestSession> {
  const roomCode = normalizeRoomCode(params.roomCode);
  const nickname = normalizeGuestName(params.nickname);
  const pin = normalizePin(params.pin);

  if (roomCode.length !== 4) {
    throw toRoomPinError('room_not_found', 'Enter a valid 4-character room code.');
  }
  if (!nickname) {
    throw toRoomPinError('invalid_nickname');
  }
  if (!validatePin(pin)) {
    throw toRoomPinError('invalid_pin');
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new RoomPinError('unknown', 'Supabase is not configured.');
  }

  const guestToken = generateGuestToken();
  const [guestTokenHash, pinHash] = await Promise.all([
    sha256Hex(guestToken),
    hashRoomPin(roomCode, nickname, pin),
  ]);

  const { data, error } = await supabase.rpc('rejoin_room_with_pin', {
    p_room_code: roomCode,
    p_nickname: nickname,
    p_pin_hash: pinHash,
    p_new_guest_token_hash: guestTokenHash,
  });

  if (error) {
    throw new RoomPinError('unknown', error.message || PIN_ERROR_MESSAGES.unknown);
  }

  const result = (data ?? {}) as Record<string, unknown>;
  if (result.error) {
    throw toRoomPinError(result.error);
  }

  const session: GuestSession = {
    roomCode: String(result.room_code ?? roomCode),
    playerId: String(result.player_id),
    nickname: String(result.nickname ?? nickname),
    guestToken,
    guestTokenHash,
    hasPin: true,
  };

  saveGuestSession(session);
  void broadcastRoomPing(session.roomCode);
  return session;
}

/**
 * Sets or updates the recovery PIN for an already-seated player.
 */
export async function setPlayerRoomPin(params: {
  session: GuestSession;
  pin: string;
}): Promise<GuestSession> {
  const pin = normalizePin(params.pin);
  if (!validatePin(pin)) {
    throw toRoomPinError('invalid_pin');
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new RoomPinError('unknown', 'Supabase is not configured.');
  }

  const pinHash = await hashRoomPin(params.session.roomCode, params.session.nickname, pin);
  const { data, error } = await supabase.rpc('set_player_pin', {
    p_room_code: params.session.roomCode,
    p_guest_token_hash: params.session.guestTokenHash,
    p_pin_hash: pinHash,
  });

  if (error) {
    throw new RoomPinError('unknown', error.message || PIN_ERROR_MESSAGES.unknown);
  }

  const result = (data ?? {}) as Record<string, unknown>;
  if (result.error) {
    throw toRoomPinError(result.error);
  }

  const updated: GuestSession = { ...params.session, hasPin: true };
  saveGuestSession(updated);
  return updated;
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

export function clearGuestSession(roomCode: string) {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(GUEST_KEY(roomCode));
  localStorage.removeItem(GUEST_KEY(roomCode));
  sessionStorage.removeItem(SWR_VIEW_KEY(roomCode));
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
