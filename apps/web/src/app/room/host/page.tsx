'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  composeBalancedScript,
  DEFAULT_SETTINGS,
  generateCryptoSeed,
  getRoleDef,
  resolveNightPhase,
  shuffleUnbiased,
  type NightAction,
  type NightActionType,
  type PlayerState,
  type RoleId,
  type ScriptVibe,
  type VoteChoice,
} from '@velvet/engine';
import {
  broadcastRoomPing,
  callRoomApi,
  clearHostSession,
  loadHostSession,
  saveHostSession,
  subscribeToRoomPings,
  type HostSession,
} from '@/lib/roomApi';
import { RoleEmblem } from '@/components/RoleEmblem';
import { RoleCodexModal, type CodexTarget } from '@/components/RoleCodexModal';
import { IssueReporterModal } from '@/components/IssueReporterModal';
import {
  BookOpen,
  Bot,
  Check,
  Clock,
  Copy,
  Flag,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  UserX,
  VolumeX,
} from 'lucide-react';

interface HostViewData {
  room: { id: string; code: string; phase: string; round: number; status: string };
  players: Array<{
    id: string;
    seat_index: number;
    nickname: string;
    alive: boolean;
    revealed_role: string | null;
    cleaned_by_janitor: boolean;
    magistrate_revealed: boolean;
    ghost_vote_used: boolean;
    is_muted: boolean;
  }>;
  secrets: Array<{
    player_id: string;
    true_role: RoleId;
    perceived_role: RoleId;
    faction: string;
  }>;
  night_actions: Array<{
    actor_id: string;
    action_type: NightActionType;
    target_id: string | null;
    secondary_target_id: string | null;
  }>;
  day_votes: Array<{
    nominee_id: string;
    voter_id: string;
    choice: VoteChoice;
    is_ghost_vote: boolean;
  }>;
}

interface BotRecord {
  playerId: string;
  nickname: string;
  guestToken: string;
}

const DELUDED_MASKS: RoleId[] = ['detective', 'doctor', 'tracker'];
const BOT_NAMES = [
  'Bot Aarav',
  'Bot Meera',
  'Bot Kabir',
  'Bot Zoya',
  'Bot Rohan',
  'Bot Ananya',
  'Bot Dev',
  'Bot Tara',
];

function botActionTypeForRole(role: RoleId): NightActionType | null {
  switch (role) {
    case 'jailer':
      return 'jail';
    case 'poisoner':
      return 'poison';
    case 'escort':
    case 'consort':
      return 'roleblock';
    case 'framer':
      return 'frame';
    case 'janitor':
      return 'clean';
    case 'bailiff':
      return 'silence';
    case 'blackmailer':
      return 'blackmail';
    case 'veteran':
      return 'alert';
    case 'survivor':
      return 'vest';
    case 'doctor':
    case 'back_alley_doc':
      return 'protect';
    case 'bodyguard':
      return 'bodyguard';
    case 'godfather':
    case 'mafioso':
      return 'mafia_kill';
    case 'vigilante':
      return 'vigilante_shoot';
    case 'serial_killer':
      return 'serial_killer_stab';
    case 'arsonist':
      return 'arsonist_douse';
    case 'detective':
      return 'detective_investigate';
    case 'sheriff':
      return 'sheriff_investigate';
    case 'consigliere':
      return 'consigliere_investigate';
    case 'lookout':
      return 'lookout_watch';
    case 'tracker':
      return 'tracker_follow';
    default:
      return null;
  }
}

function loadRoomBots(code: string): BotRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(`velvet_bots_${code.toUpperCase()}`);
    return raw ? (JSON.parse(raw) as BotRecord[]) : [];
  } catch {
    return [];
  }
}

function saveRoomBots(code: string, bots: BotRecord[]) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(`velvet_bots_${code.toUpperCase()}`, JSON.stringify(bots));
}

export default function HostCommandDeckPage() {
  const router = useRouter();
  const [session, setSession] = useState<HostSession | null>(null);
  const [data, setData] = useState<HostViewData | null>(null);
  const [vibe, setVibe] = useState<ScriptVibe>('classic_noir');
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [handoffCopied, setHandoffCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codexTarget, setCodexTarget] = useState<CodexTarget>(null);
  const [issueOpen, setIssueOpen] = useState(false);

  // Simulated bot guests for realistic IRL testing alongside your real phone
  const [bots, setBots] = useState<BotRecord[]>([]);
  const [botBusy, setBotBusy] = useState(false);
  const [botVoteNomineeId, setBotVoteNomineeId] = useState('');

  // Auto-resolve Mac LAN IP when running on localhost so phones can scan the QR code
  const [shareOrigin, setShareOrigin] = useState('');

  // Phase timer countdown
  const [timerSec, setTimerSec] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);

  // Host override for dead phones
  const [overrideActorId, setOverrideActorId] = useState('');
  const [overrideTargetId, setOverrideTargetId] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const handoffCode = params.get('code')?.trim().toUpperCase();
      const handoffToken = params.get('token')?.trim();
      if (handoffCode && handoffToken) {
        const transferred: HostSession = {
          roomCode: handoffCode,
          roomId: '',
          hostToken: handoffToken,
        };
        saveHostSession(transferred);
        setSession(transferred);
        setBots(loadRoomBots(handoffCode));
        window.history.replaceState({}, '', '/room/host');
        return;
      }
    }
    const saved = loadHostSession();
    if (saved) {
      setSession(saved);
      setBots(loadRoomBots(saved.roomCode));
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const { origin, hostname } = window.location;
    setShareOrigin(origin);
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      fetch('/api/lan-origin')
        .then((r) => r.json())
        .then((d: { origin?: string | null }) => {
          if (d.origin) setShareOrigin(d.origin);
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!timerRunning || timerSec <= 0) return;
    const t = setInterval(() => setTimerSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [timerRunning, timerSec]);

  const refreshHostView = useCallback(async () => {
    if (!session) return;
    try {
      const res = await callRoomApi<HostViewData>({
        action: 'host_view',
        room_code: session.roomCode,
        host_token: session.hostToken,
      });
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch room state.');
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    refreshHostView();
    const unsub = subscribeToRoomPings(session.roomCode, refreshHostView);
    const interval = setInterval(refreshHostView, 4000);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [session, refreshHostView]);

  const handleCreateRoom = async () => {
    setCreating(true);
    setError(null);
    try {
      const res = await callRoomApi<{
        room: { id: string; code: string };
        host_token: string;
      }>({
        action: 'create_room',
        settings: DEFAULT_SETTINGS,
      });
      const next: HostSession = {
        roomCode: res.room.code,
        roomId: res.room.id,
        hostToken: res.host_token,
      };
      saveHostSession(next);
      setSession(next);
      setBots([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create Live Room.');
    } finally {
      setCreating(false);
    }
  };

  const handleAddBots = async (count: number) => {
    if (!session || botBusy) return;
    setBotBusy(true);
    setError(null);
    try {
      const existingNames = new Set(
        (data?.players ?? []).map((p) => p.nickname.toLowerCase())
      );
      const added: BotRecord[] = [];
      let addedCount = 0;

      for (const name of BOT_NAMES) {
        if (addedCount >= count) break;
        if (existingNames.has(name.toLowerCase())) continue;
        const res = await callRoomApi<{
          player: { id: string; nickname: string };
          guest_token: string;
        }>({
          action: 'join_room',
          room_code: session.roomCode,
          nickname: name,
        });
        added.push({
          playerId: res.player.id,
          nickname: res.player.nickname,
          guestToken: res.guest_token,
        });
        existingNames.add(name.toLowerCase());
        addedCount++;
      }

      const nextBots = [...bots, ...added];
      setBots(nextBots);
      saveRoomBots(session.roomCode, nextBots);
      await broadcastRoomPing(session.roomCode);
      await refreshHostView();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add simulated guests.');
    } finally {
      setBotBusy(false);
    }
  };

  const handleAutoBotNight = async () => {
    if (!session || !data || bots.length === 0 || botBusy) return;
    setBotBusy(true);
    try {
      const secretMap = new Map(data.secrets.map((s) => [s.player_id, s]));
      const living = data.players.filter((p) => p.alive);
      const syndicateIds = new Set(
        data.secrets.filter((s) => s.faction === 'syndicate').map((s) => s.player_id)
      );

      for (const bot of bots) {
        const player = living.find((p) => p.id === bot.playerId);
        if (!player) continue;
        const sec = secretMap.get(bot.playerId);
        if (!sec) continue;
        const actionType = botActionTypeForRole(sec.perceived_role);
        if (!actionType) continue;

        let targetId: string | null = null;
        if (actionType !== 'alert' && actionType !== 'vest') {
          const isSyndicate = sec.faction === 'syndicate' && sec.true_role !== 'sleeper_agent';
          const pool = living.filter((t) => {
            if (actionType !== 'protect' && t.id === bot.playerId) return false;
            if (isSyndicate && actionType !== 'protect' && syndicateIds.has(t.id)) return false;
            return true;
          });
          if (pool.length === 0) continue;
          targetId = pool[Math.floor(Math.random() * pool.length)]!.id;
        }

        await callRoomApi({
          action: 'submit_night_action',
          room_code: session.roomCode,
          guest_token: bot.guestToken,
          action_type: actionType,
          target_id: targetId,
        });
      }

      await broadcastRoomPing(session.roomCode);
      await refreshHostView();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bot night actions failed.');
    } finally {
      setBotBusy(false);
    }
  };

  const handleAutoBotVotes = async () => {
    if (!session || !data || bots.length === 0 || !botVoteNomineeId || botBusy) return;
    setBotBusy(true);
    try {
      const choices: VoteChoice[] = ['guilty', 'innocent', 'abstain'];
      for (const bot of bots) {
        const player = data.players.find((p) => p.id === bot.playerId);
        if (!player || (!player.alive && player.ghost_vote_used)) continue;
        const choice = choices[Math.floor(Math.random() * choices.length)]!;
        await callRoomApi({
          action: 'submit_day_vote',
          room_code: session.roomCode,
          guest_token: bot.guestToken,
          nominee_id: botVoteNomineeId,
          choice,
        });
      }
      await broadcastRoomPing(session.roomCode);
      await refreshHostView();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bot voting failed.');
    } finally {
      setBotBusy(false);
    }
  };

  const handleStartLiveGame = async () => {
    if (!session || !data || data.players.length < 4) return;
    const script = composeBalancedScript({
      playerCount: data.players.length,
      vibe,
      settings: DEFAULT_SETTINGS,
      seed: generateCryptoSeed(),
    });
    const shuffled = shuffleUnbiased(script.roles);
    const assignments = data.players.map((p, idx) => {
      const trueRole = shuffled[idx] ?? 'citizen';
      const perceivedRole: RoleId =
        trueRole === 'deluded'
          ? DELUDED_MASKS[idx % DELUDED_MASKS.length]!
          : trueRole;
      return {
        player_id: p.id,
        true_role: trueRole,
        perceived_role: perceivedRole,
        faction: getRoleDef(trueRole).faction,
      };
    });

    await callRoomApi({
      action: 'start_game',
      room_code: session.roomCode,
      host_token: session.hostToken,
      assignments,
      settings: DEFAULT_SETTINGS,
    });
    await broadcastRoomPing(session.roomCode);
    await refreshHostView();
  };

  const handleResolveNight = async () => {
    if (!session || !data) return;
    const secretMap = new Map(data.secrets.map((s) => [s.player_id, s]));

    const enginePlayers: PlayerState[] = data.players.map((p) => {
      const sec = secretMap.get(p.id);
      const role = sec?.true_role ?? 'citizen';
      return {
        id: p.id,
        name: p.nickname,
        seatIndex: p.seat_index,
        role,
        perceivedRole: sec?.perceived_role ?? role,
        originalRole: role,
        alive: p.alive,
        deathRound: null,
        deathCause: null,
        cleanedByJanitor: p.cleaned_by_janitor,
        revealedRole: p.revealed_role as RoleId | null,
        ghostVoteUsed: p.ghost_vote_used,
        selfProtectCount: 0,
        lastProtectedTargetId: null,
        bulletsRemaining: 2,
        alertsRemaining: 3,
        vestsRemaining: 3,
        magistrateRevealed: p.magistrate_revealed,
        magistrateVetoUsed: false,
        prosecutorUsed: false,
        silencedUntilRound: null,
        doused: false,
        executionerTargetId: null,
        vigilanteGuiltPending: false,
        jesterHauntPending: false,
        jesterGuiltyVoters: [],
        jesterWon: false,
        executionerWon: false,
        jailedThisNight: false,
        framedThisNight: false,
        poisonedThisNight: false,
        roleblockedThisNight: false,
        sleeperAwakened: false,
      };
    });

    const engineActions: NightAction[] = data.night_actions.map((a) => ({
      actorId: a.actor_id,
      type: a.action_type,
      targetId: a.target_id ?? undefined,
      secondaryTargetId: a.secondary_target_id ?? undefined,
    }));

    const { players: resolvedPlayers, output } = resolveNightPhase(
      enginePlayers,
      engineActions,
      DEFAULT_SETTINGS,
      data.room.round,
      null
    );

    await callRoomApi({
      action: 'advance_phase',
      room_code: session.roomCode,
      host_token: session.hostToken,
      next_phase: 'day_discussion',
      next_round: data.room.round,
      player_updates: resolvedPlayers.map((p) => ({
        id: p.id,
        alive: p.alive,
        revealed_role: p.revealedRole,
        cleaned_by_janitor: p.cleanedByJanitor,
        magistrate_revealed: p.magistrateRevealed,
        ghost_vote_used: p.ghostVoteUsed,
      })),
      new_events: output.events.map((e) => ({
        round: e.round,
        phase: e.phase,
        visibility: e.visibility,
        recipient_ids: e.recipientIds ?? [],
        category: e.category,
        title: e.title,
        message: e.message,
      })),
      snapshot_state: { round: data.room.round, phase: 'day_discussion', deaths: output.deaths },
    });

    await broadcastRoomPing(session.roomCode);
    await refreshHostView();
  };

  const handleAdvancePhase = async (nextPhase: string, nextRound: number) => {
    if (!session) return;
    await callRoomApi({
      action: 'advance_phase',
      room_code: session.roomCode,
      host_token: session.hostToken,
      next_phase: nextPhase,
      next_round: nextRound,
    });
    await broadcastRoomPing(session.roomCode);
    await refreshHostView();
  };

  const handleHostOverride = async () => {
    if (!session || !data || !overrideActorId) return;
    const sec = data.secrets.find((s) => s.player_id === overrideActorId);
    const role = sec?.true_role ?? 'citizen';
    const type: NightActionType =
      role === 'doctor'
        ? 'protect'
        : role === 'detective'
        ? 'detective_investigate'
        : role === 'godfather' || role === 'mafioso'
        ? 'mafia_kill'
        : 'protect';

    await callRoomApi({
      action: 'submit_night_action',
      room_code: session.roomCode,
      host_token: session.hostToken,
      actor_id: overrideActorId,
      action_type: type,
      target_id: overrideTargetId || null,
    });
    setOverrideActorId('');
    setOverrideTargetId('');
    await refreshHostView();
  };

  const effectiveOrigin =
    shareOrigin || (typeof window !== 'undefined' ? window.location.origin : '');

  const joinUrl =
    effectiveOrigin && session ? `${effectiveOrigin}/join/${session.roomCode}` : '';

  const hostHandoffUrl =
    effectiveOrigin && session
      ? `${effectiveOrigin}/room/host?code=${session.roomCode}&token=${encodeURIComponent(session.hostToken)}`
      : '';

  const secretByPlayer = new Map((data?.secrets ?? []).map((s) => [s.player_id, s]));
  const lockedActorIds = new Set((data?.night_actions ?? []).map((a) => a.actor_id));
  const botIds = new Set(bots.map((b) => b.playerId));
  const activeBotsCount = (data?.players ?? []).filter((p) => botIds.has(p.id)).length;

  return (
    <div className="min-h-screen pb-14 pb-safe">
      <header className="sticky top-0 z-30 bg-[#0b0a09]/90 backdrop-blur-md border-b velvet-hairline">
        <div className="max-w-6xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#E0C097]/35 shrink-0">
              <Image src="/logo.png" alt="The Velvet Syndicate" width={32} height={32} className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <span className="hidden sm:block text-[9px] uppercase tracking-[0.28em] text-[#A88B64]">
                MODE B · MULTI-DEVICE LIVE ROOM
              </span>
              <span className="font-display text-xs sm:text-base tracking-[0.16em] text-[#F2DAB5] truncate block">
                HOST COMMAND DECK
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {session && (
              <button
                type="button"
                onClick={refreshHostView}
                className="p-2 min-w-[38px] min-h-[38px] rounded-xl border velvet-hairline text-[#A88B64] hover:text-[#E0C097] flex items-center justify-center"
                aria-label="Refresh room"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setCodexTarget('browse')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] rounded-xl border border-[#E0C097]/30 bg-[#141210]/80 text-xs text-[#E0C097] hover:border-[#E0C097]/70"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Codex</span>
            </button>
            <button
              type="button"
              onClick={() => setIssueOpen(true)}
              className="p-2 min-w-[38px] min-h-[38px] rounded-xl border velvet-hairline text-[#A88B64] hover:text-[#E0C097] flex items-center justify-center"
              aria-label="Report an Issue"
            >
              <Flag className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
        {!session ? (
          <div className="velvet-card-crimson max-w-xl mx-auto rounded-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl overflow-hidden border border-[#E0C097]/45 shadow-[0_12px_30px_rgba(0,0,0,0.65)]">
              <Image src="/logo.png" alt="The Velvet Syndicate" width={64} height={64} className="w-full h-full object-cover" />
            </div>
            <div className="space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#F09A9B]">
                MULTI-DEVICE LIVE ROOM
              </p>
              <h1 className="font-display text-2xl sm:text-3xl tracking-wider text-[#F2DAB5]">
                OPEN A LIVE ROOM
              </h1>
              <p className="text-xs sm:text-sm text-[#E0C097]/75 max-w-md mx-auto leading-relaxed">
                Generate a 4-letter invite code and QR badge. Guests join on their own phones
                with zero signup—and you can hand off hosting to anyone else if you want to play.
              </p>
            </div>
            {error && <p className="text-xs text-[#F09A9B]">{error}</p>}
            <button
              type="button"
              disabled={creating}
              onClick={handleCreateRoom}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 min-h-[50px] rounded-xl bg-gradient-to-r from-[#8F2426] to-[#a82b2e] hover:from-[#a42c2e] hover:to-[#bc3538] text-[#F2DAB5] font-display text-xs font-semibold tracking-[0.2em] uppercase shadow-[0_10px_28px_rgba(143,36,38,0.45)] disabled:opacity-50 active:scale-[0.98] transition"
            >
              <Plus className="w-4 h-4" />
              {creating ? 'Opening Room...' : 'Create Live Room'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: QR Code, Room Code & Host Handoff */}
            <div className="lg:col-span-4 space-y-5">
              <div className="velvet-card rounded-2xl p-5 text-center space-y-4">
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#A88B64]">
                  INVITE-ONLY ROOM CODE
                </p>
                <div className="font-display text-5xl tracking-[0.3em] text-[#E0C097] pl-3">
                  {session.roomCode}
                </div>
                {joinUrl && (
                  <div className="inline-block p-3.5 rounded-xl bg-[#E0C097] shadow-lg">
                    <QRCodeSVG value={joinUrl} size={156} bgColor="#E0C097" fgColor="#0E0D0B" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(joinUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="w-full py-2 px-3 rounded-lg border velvet-hairline text-xs text-[#E0C097] hover:bg-white/5 inline-flex items-center justify-center gap-2"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#86D3AE]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copied ? 'Join Link Copied' : 'Copy Player Join URL'}
                </button>

                {/* Host Handoff / Play Instead */}
                <div className="pt-3 border-t velvet-hairline space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#A88B64]">
                    SOMEONE ELSE HOSTING TONIGHT?
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(hostHandoffUrl);
                      setHandoffCopied(true);
                      setTimeout(() => setHandoffCopied(false), 2000);
                    }}
                    className="w-full py-2 px-3 rounded-lg border border-[#E0C097]/35 text-[11px] text-[#E0C097] hover:bg-[#E0C097]/10"
                  >
                    {handoffCopied
                      ? 'Host Handoff Link Copied'
                      : 'Transfer Host (Copy Handoff Link)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const code = session.roomCode;
                      clearHostSession();
                      setSession(null);
                      setData(null);
                      router.push(`/join/${code}`);
                    }}
                    className="w-full py-1.5 px-3 rounded-lg border velvet-hairline text-[11px] text-[#A88B64] hover:text-[#E0C097]"
                  >
                    Step Down &amp; Join as Player
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearHostSession();
                      setSession(null);
                      setData(null);
                      setBots([]);
                    }}
                    className="text-[11px] text-[#A88B64] hover:text-[#F09A9B] inline-flex items-center gap-1 pt-1"
                  >
                    <Trash2 className="w-3 h-3" /> Close / New Room
                  </button>
                </div>
              </div>

              {/* Phase Timer */}
              <div className="velvet-card rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                    <Clock className="w-3.5 h-3.5" /> PHASE TIMER
                  </span>
                  <span className="font-display text-xl tabular-nums text-[#E0C097]">
                    {Math.floor(timerSec / 60)}:{String(timerSec % 60).padStart(2, '0')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="py-1.5 rounded bg-[#E0C097] text-[#0E0D0B] font-semibold uppercase"
                  >
                    {timerRunning ? 'Pause' : 'Start'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSec(180);
                    }}
                    className="py-1.5 rounded border velvet-hairline text-[#E0C097]"
                  >
                    3m Debate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSec(45);
                    }}
                    className="py-1.5 rounded border velvet-hairline text-[#E0C097]"
                  >
                    45s Vote
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Live Player Lock-In Deck & Phase Actions */}
            <div className="lg:col-span-8 space-y-5">
              <div className="velvet-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b velvet-hairline pb-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.24em] text-[#A88B64]">
                      ROUND {data?.room.round ?? 1} · PHASE:{' '}
                      {(data?.room.phase ?? 'setup').replace(/_/g, ' ').toUpperCase()}
                    </p>
                    <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
                      CONNECTED GUESTS ({data?.players.length ?? 0})
                    </h2>
                  </div>

                  {data?.room.phase === 'setup' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={vibe}
                        onChange={(e) => setVibe(e.target.value as ScriptVibe)}
                        className="bg-[#0E0D0B] border velvet-hairline rounded-md px-2.5 py-1.5 text-xs text-[#E0C097]"
                      >
                        <option value="classic_noir">Classic Noir</option>
                        <option value="smoke_and_mirrors">Smoke &amp; Mirrors</option>
                        <option value="bloodbath">Bloodbath</option>
                        <option value="chaos_and_wildcards">Chaos &amp; Wildcards</option>
                      </select>
                      <button
                        type="button"
                        disabled={(data?.players.length ?? 0) < 4}
                        onClick={handleStartLiveGame}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] text-xs font-semibold uppercase tracking-widest disabled:opacity-40"
                      >
                        <Play className="w-3.5 h-3.5" /> Deal Roles (Min 4)
                      </button>
                    </div>
                  )}
                </div>

                {/* Unobtrusive Bot Guest Bar during Setup (join on your real phone + add bots!) */}
                {data?.room.phase === 'setup' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0E0D0B] border velvet-hairline text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#A88B64]">
                      <Bot className="w-3.5 h-3.5 text-[#E0C097]" />
                      Testing solo with your phone? Fill remaining seats with bots:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={botBusy}
                        onClick={() => handleAddBots(3)}
                        className="px-2.5 py-1 rounded border border-[#E0C097]/40 text-[11px] text-[#E0C097] hover:bg-[#E0C097]/10 disabled:opacity-40"
                      >
                        +3 Bots
                      </button>
                      <button
                        type="button"
                        disabled={botBusy}
                        onClick={() => handleAddBots(5)}
                        className="px-2.5 py-1 rounded border border-[#E0C097]/40 text-[11px] text-[#E0C097] hover:bg-[#E0C097]/10 disabled:opacity-40"
                      >
                        +5 Bots
                      </button>
                    </div>
                  </div>
                )}

                {error && <p className="text-xs text-[#F09A9B]">{error}</p>}

                {/* Players Table with Live Lock-In Status & Moderation */}
                <div className="space-y-2">
                  {(data?.players ?? []).length === 0 ? (
                    <p className="text-xs text-[#A88B64] py-6 text-center">
                      Waiting for guests to scan the QR code or enter{' '}
                      <strong className="text-[#E0C097]">{session.roomCode}</strong> at{' '}
                      <code className="text-[#E0C097]">/join</code>...
                    </p>
                  ) : (
                    (data?.players ?? []).map((p) => {
                      const sec = secretByPlayer.get(p.id);
                      const def = sec ? getRoleDef(sec.true_role) : null;
                      const locked = lockedActorIds.has(p.id);
                      const isBot = botIds.has(p.id);
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#0E0D0B] border velvet-hairline ${
                            p.alive ? '' : 'opacity-55'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xs text-[#A88B64] tabular-nums w-5">
                              {p.seat_index + 1}.
                            </span>
                            {def && (
                              <RoleEmblem emblem={def.emblem} faction={def.faction} size={18} />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm text-[#E0C097] truncate inline-flex items-center gap-1.5">
                                <span>{p.nickname}</span>
                                {isBot && (
                                  <span className="px-1.5 py-0.2 rounded bg-white/5 border velvet-hairline text-[9px] uppercase tracking-wider text-[#A88B64]">
                                    Bot
                                  </span>
                                )}
                                {p.is_muted ? (
                                  <span className="text-[10px] text-[#F09A9B]">(Muted)</span>
                                ) : null}
                              </p>
                              <p className="text-[10px] uppercase tracking-wider text-[#A88B64]">
                                {def ? `${def.name} (${def.faction})` : 'Unassigned'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {data?.room.phase === 'night' && p.alive && (
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider border ${
                                  locked
                                    ? 'border-[#2D6A4F] bg-[#2D6A4F]/20 text-[#86D3AE]'
                                    : 'velvet-hairline text-[#A88B64]'
                                }`}
                              >
                                {locked ? 'Locked In' : 'Waiting'}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await callRoomApi({
                                  action: 'toggle_mute',
                                  room_code: session.roomCode,
                                  host_token: session.hostToken,
                                  player_id: p.id,
                                  is_muted: !p.is_muted,
                                });
                                refreshHostView();
                              }}
                              className="p-1.5 rounded text-[#A88B64] hover:text-[#E0C097]"
                              title="Mute / Unmute"
                            >
                              <VolumeX className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await callRoomApi({
                                  action: 'kick_player',
                                  room_code: session.roomCode,
                                  host_token: session.hostToken,
                                  player_id: p.id,
                                });
                                refreshHostView();
                              }}
                              className="p-1.5 rounded text-[#A88B64] hover:text-[#F09A9B]"
                              title="Kick Player"
                            >
                              <UserX className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Phase Progression Controls */}
                {data && data.room.phase === 'night' && (
                  <div className="pt-3 border-t velvet-hairline space-y-3">
                    {activeBotsCount > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0E0D0B] border border-[#E0C097]/30 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-[#A88B64]">
                          <Bot className="w-3.5 h-3.5 text-[#E0C097]" />
                          {activeBotsCount} simulated bot{activeBotsCount === 1 ? '' : 's'} in room
                        </span>
                        <button
                          type="button"
                          disabled={botBusy}
                          onClick={handleAutoBotNight}
                          className="px-3 py-1 rounded bg-[#E0C097]/15 border border-[#E0C097]/45 text-[11px] font-medium text-[#E0C097] hover:bg-[#E0C097]/25 disabled:opacity-40"
                        >
                          {botBusy ? 'Submitting...' : 'Auto-Submit Bot Night Actions'}
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 items-center text-xs">
                      <span className="text-[10px] uppercase tracking-wider text-[#A88B64]">
                        Host Override (Dead Phone):
                      </span>
                      <select
                        value={overrideActorId}
                        onChange={(e) => setOverrideActorId(e.target.value)}
                        className="bg-[#0E0D0B] border velvet-hairline rounded px-2 py-1 text-xs text-[#E0C097]"
                      >
                        <option value="">Actor...</option>
                        {data.players
                          .filter((p) => p.alive)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nickname}
                            </option>
                          ))}
                      </select>
                      <select
                        value={overrideTargetId}
                        onChange={(e) => setOverrideTargetId(e.target.value)}
                        className="bg-[#0E0D0B] border velvet-hairline rounded px-2 py-1 text-xs text-[#E0C097]"
                      >
                        <option value="">Target...</option>
                        {data.players
                          .filter((p) => p.alive)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nickname}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!overrideActorId}
                        onClick={handleHostOverride}
                        className="px-3 py-1 rounded border border-[#E0C097]/40 text-[#E0C097] disabled:opacity-35"
                      >
                        Override
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleResolveNight}
                      className="w-full py-3.5 rounded-xl bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] font-display text-xs font-semibold tracking-[0.2em] uppercase"
                    >
                      Resolve Night {data.room.round} &amp; Broadcast Dawn
                    </button>
                  </div>
                )}

                {data &&
                  (data.room.phase === 'day_discussion' || data.room.phase === 'day_voting') && (
                    <div className="pt-3 border-t velvet-hairline space-y-3">
                      {activeBotsCount > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0E0D0B] border border-[#E0C097]/30 text-xs">
                          <div className="flex items-center gap-2">
                            <Bot className="w-3.5 h-3.5 text-[#E0C097]" />
                            <select
                              value={botVoteNomineeId}
                              onChange={(e) => setBotVoteNomineeId(e.target.value)}
                              className="bg-[#141210] border velvet-hairline rounded px-2 py-1 text-xs text-[#E0C097]"
                            >
                              <option value="">Bot ballot nominee...</option>
                              {data.players
                                .filter((p) => p.alive)
                                .map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.nickname}
                                  </option>
                                ))}
                            </select>
                          </div>
                          <button
                            type="button"
                            disabled={botBusy || !botVoteNomineeId}
                            onClick={handleAutoBotVotes}
                            className="px-3 py-1 rounded bg-[#E0C097]/15 border border-[#E0C097]/45 text-[11px] font-medium text-[#E0C097] hover:bg-[#E0C097]/25 disabled:opacity-40"
                          >
                            {botBusy ? 'Voting...' : 'Auto-Cast Bot Votes'}
                          </button>
                        </div>
                      )}

                      {data.day_votes.length > 0 && (
                        <div className="p-3 rounded-lg bg-[#0E0D0B] border velvet-hairline text-xs space-y-1">
                          <p className="text-[10px] uppercase tracking-wider text-[#A88B64]">
                            LIVE BALLOTS RECEIVED ({data.day_votes.length})
                          </p>
                          <p className="text-[#E0C097] tabular-nums">
                            Guilty: {data.day_votes.filter((v) => v.choice === 'guilty').length} ·
                            Innocent: {data.day_votes.filter((v) => v.choice === 'innocent').length}{' '}
                            · Abstain: {data.day_votes.filter((v) => v.choice === 'abstain').length}
                          </p>
                        </div>
                      )}
                      <div className="flex gap-2">
                        {data.room.phase === 'day_discussion' && (
                          <button
                            type="button"
                            onClick={() => handleAdvancePhase('day_voting', data.room.round)}
                            className="flex-1 py-3 rounded-xl bg-[#E0C097] text-[#0E0D0B] font-display text-xs font-semibold tracking-[0.18em] uppercase"
                          >
                            Open Live Ballot
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAdvancePhase('night', data.room.round + 1)}
                          className="flex-1 py-3 rounded-xl bg-[#8F2426] text-[#E0C097] font-display text-xs font-semibold tracking-[0.18em] uppercase"
                        >
                          Advance to Night {data.room.round + 1}
                        </button>
                      </div>
                    </div>
                  )}
              </div>
            </div>
          </div>
        )}
      </main>

      <RoleCodexModal
        roleId={codexTarget}
        onSelectRole={(id) => setCodexTarget(id)}
        onClose={() => setCodexTarget(null)}
      />
      <IssueReporterModal
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        phase={`host_${data?.room.phase ?? 'lobby'}`}
        consoleErrors={[]}
      />
    </div>
  );
}
