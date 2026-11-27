'use client';

import { getRoleDef, type GameState, type ScriptVibe } from '@velvet/engine';
import { getSupabaseClient } from './supabase';

export interface MatchHistoryRecord {
  id: string;
  hostName: string;
  vibe: string;
  playerCount: number;
  roundsPlayed: number;
  winner: string;
  winReason: string;
  coWinners: string[];
  playersSummary: Array<{
    name: string;
    role: string;
    faction: string;
    alive: boolean;
    deathRound: number | null;
    deathCause: string | null;
  }>;
  voteHistory: GameState['voteHistory'];
  createdAt: string;
  expiresAt: string;
}

const LOCAL_HISTORY_KEY = 'velvet_match_history_72h';
const TTL_MS = 72 * 60 * 60 * 1000;

export async function createTabletopHandoff(
  state: GameState,
  hostName: string
): Promise<{ code: string; expiresAt: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Device transfer requires an active connection.');
  const { data, error } = await supabase.functions.invoke('tabletop-sync', {
    body: {
      action: 'create_handoff',
      host_name: hostName,
      state_json: state,
    },
  });
  if (error) throw new Error(error.message || 'Could not create transfer code.');
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }
  return { code: String(data.code), expiresAt: String(data.expires_at) };
}

export async function claimTabletopHandoff(
  code: string
): Promise<{ hostName: string; state: GameState }> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Device transfer requires an active connection.');
  const { data, error } = await supabase.functions.invoke('tabletop-sync', {
    body: {
      action: 'claim_handoff',
      code: code.trim().toUpperCase(),
    },
  });
  if (error) throw new Error(error.message || 'Could not load transferred game.');
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }
  return {
    hostName: String(data.host_name ?? ''),
    state: data.state_json as GameState,
  };
}

function readLocalHistory(): MatchHistoryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]') as MatchHistoryRecord[];
    const now = Date.now();
    const valid = raw.filter((m) => new Date(m.expiresAt).getTime() > now);
    if (valid.length !== raw.length) {
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return [];
  }
}

export async function saveMatchToHistory(
  game: GameState,
  hostName: string,
  vibe: ScriptVibe
): Promise<void> {
  if (!game.winResult) return;

  const now = new Date();
  const expiresAt = new Date(now.getTime() + TTL_MS).toISOString();
  const playersSummary = game.players.map((p) => {
    const def = getRoleDef(p.originalRole);
    return {
      name: p.name,
      role: def.name,
      faction: def.faction,
      alive: p.alive,
      deathRound: p.deathRound,
      deathCause: p.deathCause,
    };
  });

  const coWinners = game.winResult.coWinnerIds
    .map((id) => game.players.find((p) => p.id === id)?.name ?? id);

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: u } = await supabase.auth.getUser();
    if (u.user) {
      await supabase.from('profiles').upsert({
        id: u.user.id,
        display_name: u.user.user_metadata?.full_name || u.user.email?.split('@')[0] || 'Club Host',
      });
      // Purge expired entries for this host on write
      await supabase
        .from('match_history')
        .delete()
        .eq('host_id', u.user.id)
        .lt('expires_at', now.toISOString());

      await supabase.from('match_history').insert({
        host_id: u.user.id,
        host_name: hostName,
        vibe,
        player_count: game.players.length,
        rounds_played: game.round,
        winner: game.winResult.winner,
        win_reason: game.winResult.reason,
        co_winners: coWinners,
        players_summary: playersSummary,
        vote_history: game.voteHistory,
        expires_at: expiresAt,
      });
      return;
    }
  }

  // Local fallback if not signed in (also auto-expires after 72 hours)
  const localRec: MatchHistoryRecord = {
    id: `local-${Date.now()}`,
    hostName,
    vibe,
    playerCount: game.players.length,
    roundsPlayed: game.round,
    winner: game.winResult.winner,
    winReason: game.winResult.reason,
    coWinners,
    playersSummary,
    voteHistory: game.voteHistory,
    createdAt: now.toISOString(),
    expiresAt,
  };
  const existing = readLocalHistory();
  localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify([localRec, ...existing].slice(0, 25)));
}

export async function fetchMatchHistory(): Promise<MatchHistoryRecord[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: u } = await supabase.auth.getUser();
    if (u.user) {
      const { data, error } = await supabase
        .from('match_history')
        .select('*')
        .eq('host_id', u.user.id)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(25);

      if (!error && data) {
        return data.map((row) => ({
          id: row.id,
          hostName: row.host_name ?? '',
          vibe: row.vibe ?? 'classic_noir',
          playerCount: row.player_count,
          roundsPlayed: row.rounds_played,
          winner: row.winner,
          winReason: row.win_reason ?? '',
          coWinners: row.co_winners ?? [],
          playersSummary: row.players_summary ?? [],
          voteHistory: row.vote_history ?? [],
          createdAt: row.created_at,
          expiresAt: row.expires_at,
        }));
      }
    }
  }

  return readLocalHistory();
}
