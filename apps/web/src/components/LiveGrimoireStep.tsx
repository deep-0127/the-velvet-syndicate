'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  getRoleDef,
  getValidNightTargets,
  ROLE_LIST,
  type NightAction,
  type NightActionType,
  type PlayerState,
  type RoleId,
  type VoteChoice,
} from '@velvet/engine';
import { useVelvetStore } from '@/lib/store';
import { buildNightNarratorScript, speakNoirLine } from '@/lib/narrator';
import { computeLiveInvestigatorSignal, type NightDraftEntry } from '@/lib/liveNightPreview';
import { createTabletopHandoff, saveMatchToHistory } from '@/lib/tabletopSync';
import { HoldToPeekModal } from './HoldToPeekModal';
import { SeatingRing } from './SeatingRing';
import { MidnightGazette } from './MidnightGazette';
import { ForensicVoteMatrix } from './ForensicVoteMatrix';
import { RoleEmblem } from './RoleEmblem';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Gavel,
  History,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

function getDefaultActionType(player: PlayerState): NightActionType | null {
  if (!player.alive) {
    if (player.jesterHauntPending) return 'jester_haunt';
    return null;
  }
  const effectiveRole = player.role === 'deluded' ? player.perceivedRole : player.role;
  switch (effectiveRole) {
    case 'jailer':
      return 'jail';
    case 'poisoner':
      return 'poison';
    case 'escort':
    case 'consort':
      return 'roleblock';
    case 'fixer':
      return 'swap';
    case 'puppeteer':
      return 'redirect';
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
    case 'whisper_sense':
      return 'whisper_sense';
    case 'coroner':
      return 'coroner_autopsy';
    case 'sleeper_agent':
      return 'sleeper_guess';
    case 'amnesiac':
      return 'amnesiac_remember';
    default:
      return null;
  }
}

export function LiveGrimoireStep() {
  const {
    hostName,
    selectedVibe,
    game,
    narratorVoiceEnabled,
    setNarratorVoiceEnabled,
    openCodex,
    setActiveStep,
    beginNightPhase,
    submitNight,
    goToDayDiscussion,
    goToDayVoting,
    doRevealMagistrate,
    doProsecutorCallout,
    doResolveDayVote,
    doResolveFinalContract,
    doUndo,
    doRewindNight,
    doRestartSameRoles,
    doRematch,
    doNewScriptRestart,
    doEndGame,
    doCloseGameToLobby,
  } = useVelvetStore();

  const [revealHostSecrets, setRevealHostSecrets] = useState(true);
  const [showHostScript, setShowHostScript] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [rePeekOpen, setRePeekOpen] = useState(false);
  const [shareOrigin, setShareOrigin] = useState('');
  const [transferModal, setTransferModal] = useState<{
    open: boolean;
    loading: boolean;
    code: string | null;
    error: string | null;
    copied: boolean;
  }>({ open: false, loading: false, code: null, error: null, copied: false });
  const savedMatchKeyRef = useRef<string | null>(null);

  const [nightDraft, setNightDraft] = useState<Record<string, NightDraftEntry>>({});

  // Day voting state
  const [nomineeId, setNomineeId] = useState<string>('');
  const [nominatorId, setNominatorId] = useState<string>('');
  const [votes, setVotes] = useState<Record<string, VoteChoice>>({});
  const [useMagVeto, setUseMagVeto] = useState(false);

  // Prosecutor callout state
  const [prosTargetId, setProsTargetId] = useState('');
  const [prosGuessedRole, setProsGuessedRole] = useState<RoleId>('godfather');

  // Final Contract state
  const [contractGuessId, setContractGuessId] = useState('');

  // Pre-fill nightDraft when rewinding night
  useEffect(() => {
    if (!game || game.phase !== 'night') return;
    if (game.lastNightActions.length > 0) {
      const prefilled: Record<string, NightDraftEntry> = {};
      for (const a of game.lastNightActions) {
        prefilled[a.actorId] = {
          type: a.type,
          targetId: a.targetId ?? '',
          secondaryTargetId: a.secondaryTargetId,
        };
      }
      setNightDraft(prefilled);
    } else {
      setNightDraft({});
    }
  }, [game?.phase, game?.round, game?.lastNightActions]);

  // Auto-resolve Mac LAN IP when running on localhost so Transfer QR works on phones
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

  // Auto-save completed match to 72-hour Match History once per game end
  useEffect(() => {
    if (!game || game.phase !== 'game_over' || !game.winResult) return;
    const key = `${game.seed}-${game.round}-${game.winResult.winner}`;
    if (savedMatchKeyRef.current === key) return;
    savedMatchKeyRef.current = key;
    saveMatchToHistory(game, hostName, selectedVibe).catch(() => {});
  }, [game, hostName, selectedVibe]);

  const handleOpenTransfer = async () => {
    if (!game) return;
    setTransferModal({ open: true, loading: true, code: null, error: null, copied: false });
    try {
      const { code } = await createTabletopHandoff(game, hostName);
      setTransferModal({ open: true, loading: false, code, error: null, copied: false });
    } catch (err) {
      setTransferModal({
        open: true,
        loading: false,
        code: null,
        error: err instanceof Error ? err.message : 'Unable to generate transfer code.',
        copied: false,
      });
    }
  };

  const narratorLines = useMemo(() => (game ? buildNightNarratorScript(game) : []), [game]);

  if (!game) {
    return (
      <div className="velvet-card rounded-xl p-8 text-center space-y-4">
        <h2 className="font-display text-xl tracking-wider text-[#E0C097]">NO ACTIVE SESSION</h2>
        <p className="text-sm text-[#A88B64]">
          Assemble your guest roster and compose a balanced script to open The Velvet Grimoire.
        </p>
        <button
          type="button"
          onClick={() => setActiveStep('composer')}
          className="px-5 py-2.5 rounded-lg bg-[#E0C097] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest"
        >
          Go to Script Composer
        </button>
      </div>
    );
  }

  const livingPlayers = game.players.filter((p) => p.alive);
  const deadPlayers = game.players.filter((p) => !p.alive);

  const hasLivingMafioso = livingPlayers.some((p) => p.role === 'mafioso');
  const hasLivingGodfather = livingPlayers.some((p) => p.role === 'godfather');
  const singleFactionalKill = game.settings.syndicateProtocol.factionalKillsPerNight <= 1;

  // Informant Night 1 pair for instant Host signal
  const night1Informants =
    game.round === 1 ? livingPlayers.filter((p) => p.role === 'informant') : [];
  const informantPair = (() => {
    if (night1Informants.length === 0) return null;
    const mafia = game.players.find((p) => getRoleDef(p.role).faction === 'syndicate');
    const town = game.players.find(
      (p) => getRoleDef(p.role).faction === 'town' && p.role !== 'informant'
    );
    if (!mafia || !town) return null;
    return [mafia.name, town.name].sort();
  })();

  // Night actors ordered by strict 6-stage priority.
  const nightActors = game.players
    .map((p) => {
      const defaultType = getDefaultActionType(p);
      const isInsulatedGodfather =
        p.alive &&
        p.role === 'godfather' &&
        hasLivingMafioso &&
        singleFactionalKill &&
        game.settings.syndicateProtocol.coordinationTier !== 'blind';
      return {
        player: p,
        defaultType: isInsulatedGodfather ? null : defaultType,
        priority: p.jesterHauntPending ? 4 : getRoleDef(p.role).nightPriority,
      };
    })
    .filter(
      (item): item is { player: PlayerState; defaultType: NightActionType; priority: number } =>
        item.defaultType !== null
    )
    .sort((a, b) => a.priority - b.priority);

  const handleSubmitNight = () => {
    const actions: NightAction[] = [];
    for (const { player, defaultType } of nightActors) {
      const entry = nightDraft[player.id];
      const actionType = entry?.type ?? defaultType;
      const isNoTarget =
        actionType === 'alert' ||
        actionType === 'vest' ||
        actionType === 'arsonist_ignite' ||
        actionType === 'whisper_sense' ||
        actionType === 'coroner_autopsy';

      if (isNoTarget) {
        if (
          entry?.targetId === 'ACTIVE' ||
          actionType === 'whisper_sense' ||
          actionType === 'coroner_autopsy'
        ) {
          actions.push({ actorId: player.id, type: actionType });
        }
      } else if (entry?.targetId) {
        actions.push({
          actorId: player.id,
          type: actionType,
          targetId: entry.targetId,
          secondaryTargetId: entry.secondaryTargetId,
        });
      }
    }
    submitNight(actions);
    setNightDraft({});
  };

  const revealedMagistrate = livingPlayers.find(
    (p) => p.role === 'magistrate' && p.magistrateRevealed && !p.magistrateVetoUsed
  );
  const unrevealedMagistrate = livingPlayers.find(
    (p) => p.role === 'magistrate' && !p.magistrateRevealed
  );
  const activeProsecutor = livingPlayers.find(
    (p) => p.role === 'prosecutor' && !p.prosecutorUsed
  );

  const handleResolveVote = () => {
    if (!nomineeId) return;
    doResolveDayVote({
      nominatorId: nominatorId || null,
      nomineeId,
      votes,
      magistrateVetoById: useMagVeto && revealedMagistrate ? revealedMagistrate.id : undefined,
    });
    setNomineeId('');
    setNominatorId('');
    setVotes({});
    setUseMagVeto(false);
  };

  const effectiveOrigin =
    shareOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
  const transferUrl =
    effectiveOrigin && transferModal.code
      ? `${effectiveOrigin}/grimoire?handoff=${transferModal.code}`
      : '';

  return (
    <div className="space-y-6">
      {/* Top Host Control Ribbon: Phase + Undo / Rewind / Restart / Transfer / End Game */}
      <div className="velvet-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3 py-1 rounded-md bg-[#8F2426]/25 border border-[#8F2426]/60 text-xs font-display tracking-widest uppercase text-[#F09A9B]">
            ROUND {game.round} · {game.phase.replace(/_/g, ' ')}
          </div>
          {hostName.trim() && (
            <span className="text-xs text-[#A88B64]">
              Host: <strong className="text-[#E0C097]">{hostName.trim()}</strong>
            </span>
          )}
          <button
            type="button"
            onClick={() => setRevealHostSecrets((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097]"
          >
            {revealHostSecrets ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {revealHostSecrets ? 'Host View' : 'Table View'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={doUndo}
            disabled={game.history.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border velvet-hairline text-[#E0C097] hover:bg-white/5 disabled:opacity-35"
            title="Undo Last Action"
          >
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={doRewindNight}
            disabled={game.history.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border velvet-hairline text-[#E0C097] hover:bg-white/5 disabled:opacity-35"
            title="Rewind Night (pre-filled)"
          >
            <History className="w-3.5 h-3.5" /> Rewind Night
          </button>
          <button
            type="button"
            onClick={doRestartSameRoles}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
            title="Restart Night 1 keeping identical roles"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Same Roles
          </button>
          <button
            type="button"
            onClick={doRematch}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
            title="Same roster & role counts, reshuffled"
          >
            <Shuffle className="w-3.5 h-3.5" /> Rematch
          </button>
          <button
            type="button"
            onClick={doNewScriptRestart}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
            title="Same roster, newly balanced script"
          >
            <RefreshCw className="w-3.5 h-3.5" /> New Script
          </button>
          {game.phase !== 'role_reveal' && (
            <button
              type="button"
              onClick={() => setRePeekOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border velvet-hairline text-[#E0C097] hover:bg-white/5"
              title="Let any guest re-peek their role card"
            >
              <Eye className="w-3.5 h-3.5" /> Show Roles
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenTransfer}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E0C097]/40 text-[#E0C097] hover:bg-[#E0C097]/10"
            title="Move this game to another device"
          >
            <Smartphone className="w-3.5 h-3.5" /> Transfer
          </button>
          {game.phase !== 'game_over' && (
            <button
              type="button"
              onClick={() => setConfirmEndOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#8F2426]/65 text-[#F09A9B] hover:bg-[#8F2426]/20"
              title="End current game"
            >
              <Square className="w-3 h-3" /> End Game
            </button>
          )}
        </div>
      </div>

      {/* Inline End Game Picker */}
      {confirmEndOpen && game.phase !== 'game_over' && (
        <div className="velvet-card rounded-xl p-4 border border-[#8F2426]/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#E0C097]">
            End Round {game.round} now? Choose an outcome or return to Lobby:
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                doEndGame('town');
                setConfirmEndOpen(false);
              }}
              className="px-3 py-1.5 rounded bg-[#3D6085] text-[#E0C097] font-medium"
            >
              Town Win
            </button>
            <button
              type="button"
              onClick={() => {
                doEndGame('syndicate');
                setConfirmEndOpen(false);
              }}
              className="px-3 py-1.5 rounded bg-[#8F2426] text-[#E0C097] font-medium"
            >
              Syndicate Win
            </button>
            <button
              type="button"
              onClick={() => {
                doEndGame('draw');
                setConfirmEndOpen(false);
              }}
              className="px-3 py-1.5 rounded border velvet-hairline text-[#E0C097]"
            >
              Draw
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmEndOpen(false);
                doCloseGameToLobby();
              }}
              className="px-3 py-1.5 rounded border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
            >
              Close to Lobby
            </button>
            <button
              type="button"
              onClick={() => setConfirmEndOpen(false)}
              className="px-2.5 py-1.5 text-[#A88B64] hover:text-[#E0C097]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* PHASE: ROLE REVEAL (Hold-to-Peek Wax Seal) */}
      {game.phase === 'role_reveal' && (
        <HoldToPeekModal
          players={game.players}
          coordinationTier={game.settings.syndicateProtocol.coordinationTier}
          settings={game.settings}
          onCompleteReveal={beginNightPhase}
        />
      )}

      {/* PHASE: NIGHT (Guided 6-Stage Priority Order + Instant Live Investigator Signals) */}
      {game.phase === 'night' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 velvet-card rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b velvet-hairline pb-3">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[#E0C097]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#A88B64]">
                    NIGHT ORDER · LIVE HOST SIGNALS
                  </p>
                  <h2 className="font-display text-base tracking-wider text-[#E0C097]">
                    NIGHT {game.round} ACTIONS
                  </h2>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowHostScript((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs transition ${
                    showHostScript
                      ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#E0C097]'
                      : 'velvet-hairline text-[#A88B64] hover:text-[#E0C097]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  {showHostScript ? 'Hide Script' : 'Host Script'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !narratorVoiceEnabled;
                    setNarratorVoiceEnabled(next);
                    if (next) {
                      setShowHostScript(true);
                      if (narratorLines[0]) speakNoirLine(narratorLines[0]);
                    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs transition ${
                    narratorVoiceEnabled
                      ? 'border-[#2D6A4F] bg-[#2D6A4F]/20 text-[#86D3AE]'
                      : 'velvet-hairline text-[#A88B64] hover:text-[#E0C097]'
                  }`}
                >
                  {narratorVoiceEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#86D3AE]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-[#A88B64]" />
                  )}
                  Voice {narratorVoiceEnabled ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {showHostScript && (
              <div className="p-3.5 rounded-lg bg-[#0E0D0B] border border-[#E0C097]/30 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
                  HOST NIGHT CALLOUT SCRIPT{' '}
                  {narratorVoiceEnabled ? '· TAP SPEAKER TO READ ALOUD' : '· SILENT READ MODE'}
                </p>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {narratorLines.map((line, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-2 text-xs font-serif-quote italic text-[#E0C097]/90 py-0.5"
                    >
                      <span className="leading-relaxed">
                        <strong className="not-italic font-sans text-[10px] text-[#A88B64] mr-1.5">
                          {i + 1}.
                        </strong>
                        “{line}”
                      </span>
                      {narratorVoiceEnabled && (
                        <button
                          type="button"
                          onClick={() => speakNoirLine(line)}
                          className="p-1 rounded hover:bg-white/10 text-[#A88B64] hover:text-[#E0C097] shrink-0"
                          title="Speak this line aloud"
                          aria-label={`Speak line ${i + 1}`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {hasLivingMafioso && hasLivingGodfather && singleFactionalKill && (
              <div className="px-3 py-2 rounded-lg bg-[#8F2426]/15 border border-[#8F2426]/45 text-[11px] text-[#F09A9B]">
                Syndicate Kill Order: <strong>Mafioso</strong> physically carries out tonight’s
                kill while alive (Godfather stays insulated from Lookout, Tracker &amp; Veteran).
              </div>
            )}

            {/* Instant Night 1 Informant Signal */}
            {informantPair && night1Informants.length > 0 && (
              <div className="px-3.5 py-2.5 rounded-lg bg-[#3D6085]/20 border border-[#3D6085]/60 text-xs text-[#9CC2E8]">
                <strong>
                  Informant Night 1 Signal ({night1Informants.map((i) => i.name).join(', ')}):
                </strong>{' '}
                Show 2 names → <strong className="text-[#E0C097]">{informantPair[0]}</strong> &amp;{' '}
                <strong className="text-[#E0C097]">{informantPair[1]}</strong> (1 Syndicate, 1
                Town).
              </div>
            )}

            <div className="space-y-2.5">
              {nightActors.map(({ player, defaultType, priority }) => {
                const def = getRoleDef(player.role);
                const draft = nightDraft[player.id] ?? { type: defaultType, targetId: '' };
                const isArsonist = player.role === 'arsonist';
                const isSwapOrRedirect = draft.type === 'swap' || draft.type === 'redirect';
                const isToggleAction = draft.type === 'alert' || draft.type === 'vest';
                const isAutoInfo =
                  draft.type === 'whisper_sense' || draft.type === 'coroner_autopsy';

                // Live instant signal for Detective, Sheriff, Consigliere, Whisper-Sense, Coroner, Sleeper Guess
                const liveSignal = computeLiveInvestigatorSignal(game, player, draft, nightDraft);

                return (
                  <div
                    key={player.id}
                    className="p-3 rounded-lg bg-[#0E0D0B] border velvet-hairline space-y-2.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openCodex(player.role)}
                        className="flex items-center gap-2.5 sm:w-48 text-left shrink-0"
                      >
                        <RoleEmblem emblem={def.emblem} faction={def.faction} size={18} />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#E0C097] truncate">
                            {player.name}
                          </p>
                          <p className="text-[10px] text-[#A88B64] uppercase tracking-wider truncate">
                            S{priority} · {def.name}
                            {player.role === 'deluded'
                              ? ` (${getRoleDef(player.perceivedRole).name})`
                              : ''}
                          </p>
                        </div>
                      </button>

                      <div className="flex-1 flex flex-wrap gap-2 items-center">
                        {isArsonist && (
                          <select
                            value={draft.type}
                            onChange={(e) =>
                              setNightDraft((prev) => ({
                                ...prev,
                                [player.id]: {
                                  type: e.target.value as NightActionType,
                                  targetId: e.target.value === 'arsonist_ignite' ? 'ACTIVE' : '',
                                },
                              }))
                            }
                            className="bg-[#141210] border velvet-hairline rounded px-2 py-1.5 text-xs text-[#E0C097]"
                          >
                            <option value="arsonist_douse">Douse Target</option>
                            <option value="arsonist_ignite">Ignite All Doused</option>
                          </select>
                        )}

                        {isAutoInfo ? (
                          <span className="text-xs text-[#A88B64]">
                            Instant signal shown below (auto-logged at Dawn)
                          </span>
                        ) : isToggleAction ? (
                          <label className="inline-flex items-center gap-2 text-xs text-[#E0C097] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.targetId === 'ACTIVE'}
                              onChange={(e) =>
                                setNightDraft((prev) => ({
                                  ...prev,
                                  [player.id]: {
                                    type: draft.type,
                                    targetId: e.target.checked ? 'ACTIVE' : '',
                                  },
                                }))
                              }
                              className="accent-[#E0C097]"
                            />
                            Activate tonight (
                            {draft.type === 'alert'
                              ? `${player.alertsRemaining} alerts left`
                              : `${player.vestsRemaining} vests left`}
                            )
                          </label>
                        ) : draft.type === 'arsonist_ignite' ? (
                          <span className="text-xs text-[#F09A9B]">
                            Tier 2 Ignite queued for all doused guests
                          </span>
                        ) : (
                          <>
                            <select
                              value={draft.targetId}
                              onChange={(e) =>
                                setNightDraft((prev) => ({
                                  ...prev,
                                  [player.id]: {
                                    ...draft,
                                    type: draft.type,
                                    targetId: e.target.value,
                                    secondaryTargetId:
                                      draft.secondaryTargetId === e.target.value
                                        ? ''
                                        : draft.secondaryTargetId,
                                  },
                                }))
                              }
                              className="flex-1 min-w-[140px] bg-[#141210] border velvet-hairline rounded px-2.5 py-1.5 text-xs text-[#E0C097]"
                            >
                              <option value="">— No Action / Skip —</option>
                              {getValidNightTargets(game, player, draft.type).map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                  {t.id === player.id ? ' (Self)' : ''}
                                </option>
                              ))}
                            </select>

                            {isSwapOrRedirect && (
                              <select
                                value={draft.secondaryTargetId ?? ''}
                                onChange={(e) =>
                                  setNightDraft((prev) => ({
                                    ...prev,
                                    [player.id]: {
                                      ...draft,
                                      type: draft.type,
                                      secondaryTargetId: e.target.value,
                                    },
                                  }))
                                }
                                className="flex-1 min-w-[130px] bg-[#141210] border velvet-hairline rounded px-2.5 py-1.5 text-xs text-[#E0C097]"
                              >
                                <option value="">— 2nd Target —</option>
                                {getValidNightTargets(
                                  game,
                                  player,
                                  draft.type,
                                  draft.targetId || ''
                                ).map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* INSTANT HOST SIGNAL BAR (Right there while player's eyes are open!) */}
                    {liveSignal && (
                      <div
                        className={`px-3 py-2 rounded-md border text-xs flex flex-wrap items-center justify-between gap-2 ${
                          liveSignal.tone === 'danger'
                            ? 'bg-[#8F2426]/20 border-[#8F2426]/65 text-[#F09A9B]'
                            : liveSignal.tone === 'safe'
                            ? 'bg-[#2D6A4F]/20 border-[#2D6A4F]/60 text-[#86D3AE]'
                            : liveSignal.tone === 'blocked'
                            ? 'bg-zinc-800/70 border-zinc-600 text-zinc-300'
                            : 'bg-[#E0C097]/10 border-[#E0C097]/40 text-[#E0C097]'
                        }`}
                      >
                        <span>
                          <strong className="uppercase tracking-wider text-[10px] mr-1.5 opacity-80">
                            SIGNAL NOW:
                          </strong>
                          <strong>{liveSignal.verdict}</strong>
                        </span>
                        {liveSignal.note && (
                          <span className="text-[11px] opacity-85">({liveSignal.note})</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSubmitNight}
              className="w-full py-3.5 rounded-xl bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] font-display text-sm font-semibold tracking-[0.2em] uppercase transition"
            >
              Resolve Night {game.round} & Print Midnight Gazette
            </button>
          </div>

          <div className="lg:col-span-5">
            <SeatingRing
              players={game.players}
              round={game.round}
              revealHostSecrets={revealHostSecrets}
              onSelectRole={(id) => openCodex(id)}
            />
          </div>
        </div>
      )}

      {/* PHASE: DAWN (The Midnight Gazette) */}
      {game.phase === 'dawn' && (
        <MidnightGazette
          round={game.round}
          events={game.events}
          players={game.players}
          lastNightDeaths={game.lastNightDeaths}
          onContinueToDay={goToDayDiscussion}
        />
      )}

      {/* PHASE: DAY DISCUSSION & DAY VOTING */}
      {(game.phase === 'day_discussion' || game.phase === 'day_voting') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="velvet-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b velvet-hairline pb-3">
                <div className="flex items-center gap-2">
                  {game.phase === 'day_discussion' ? (
                    <Sun className="w-4 h-4 text-[#E0C097]" />
                  ) : (
                    <Gavel className="w-4 h-4 text-[#E0C097]" />
                  )}
                  <h2 className="font-display text-base tracking-wider text-[#E0C097]">
                    DAY {game.round} —{' '}
                    {game.phase === 'day_discussion' ? 'PARLOR DEBATE' : 'TRIAL BALLOT'}
                  </h2>
                </div>
                {game.phase === 'day_discussion' && (
                  <button
                    type="button"
                    onClick={goToDayVoting}
                    className="px-4 py-1.5 rounded-md bg-[#E0C097] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest"
                  >
                    Open Ballot
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {unrevealedMagistrate && (
                  <button
                    type="button"
                    onClick={() => doRevealMagistrate(unrevealedMagistrate.id)}
                    className="px-3 py-1.5 rounded-md border border-[#E0C097]/50 bg-[#E0C097]/10 text-xs text-[#E0C097]"
                  >
                    Reveal Magistrate ({unrevealedMagistrate.name} — 2x Votes + 1 Veto)
                  </button>
                )}
              </div>

              {activeProsecutor && (
                <div className="p-3.5 rounded-lg bg-[#0E0D0B] border velvet-hairline space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#A88B64]">
                    PROSECUTOR DAY CALLOUT ({activeProsecutor.name})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={prosTargetId}
                      onChange={(e) => setProsTargetId(e.target.value)}
                      className="bg-[#141210] border velvet-hairline rounded px-2.5 py-1.5 text-xs text-[#E0C097]"
                    >
                      <option value="">Target guest...</option>
                      {livingPlayers
                        .filter((p) => p.id !== activeProsecutor.id)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                    <select
                      value={prosGuessedRole}
                      onChange={(e) => setProsGuessedRole(e.target.value as RoleId)}
                      className="bg-[#141210] border velvet-hairline rounded px-2.5 py-1.5 text-xs text-[#E0C097]"
                    >
                      {ROLE_LIST.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!prosTargetId}
                      onClick={() => {
                        doProsecutorCallout(activeProsecutor.id, prosTargetId, prosGuessedRole);
                        setProsTargetId('');
                      }}
                      className="px-3 py-1.5 rounded bg-[#E0C097] text-[#0E0D0B] text-xs font-semibold uppercase disabled:opacity-40"
                    >
                      Call Out
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#A88B64]">
                      Nominee on Trial
                    </span>
                    <select
                      value={nomineeId}
                      onChange={(e) => setNomineeId(e.target.value)}
                      className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097]"
                    >
                      <option value="">Select nominee...</option>
                      {livingPlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#A88B64]">
                      Nominated By (Optional)
                    </span>
                    <select
                      value={nominatorId}
                      onChange={(e) => setNominatorId(e.target.value)}
                      className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097]"
                    >
                      <option value="">Table Consensus</option>
                      {livingPlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {nomineeId && (
                  <div className="space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#A88B64]">
                      RECORD BALLOTS (INCLUDES LIVING VOTERS + AVAILABLE GHOST BALLOTS 👻)
                    </p>
                    <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                      {game.players
                        .filter(
                          (p) =>
                            p.alive ||
                            (game.settings.dayVotingAndWin.ghostBallots && !p.ghostVoteUsed)
                        )
                        .map((voter) => {
                          const choice = votes[voter.id] ?? 'abstain';
                          const silenced =
                            voter.silencedUntilRound !== null &&
                            voter.silencedUntilRound >= game.round;
                          return (
                            <div
                              key={voter.id}
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0E0D0B] border velvet-hairline text-xs"
                            >
                              <span className="text-[#E0C097] truncate">
                                {voter.name}
                                {!voter.alive ? ' 👻 (Ghost Ballot)' : ''}
                                {voter.magistrateRevealed ? ' (2x)' : ''}
                                {silenced ? ' 🤐 Silenced' : ''}
                              </span>
                              <div className="flex gap-1">
                                {(['guilty', 'innocent', 'abstain'] as const).map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    disabled={silenced}
                                    onClick={() =>
                                      setVotes((prev) => ({ ...prev, [voter.id]: c }))
                                    }
                                    className={`px-2 py-1 rounded text-[10px] uppercase tracking-wider border ${
                                      choice === c
                                        ? c === 'guilty'
                                          ? 'bg-[#8F2426] border-[#8F2426] text-[#E0C097]'
                                          : c === 'innocent'
                                          ? 'bg-[#3D6085] border-[#3D6085] text-[#E0C097]'
                                          : 'bg-[#A88B64]/30 border-[#A88B64] text-[#E0C097]'
                                        : 'velvet-hairline text-[#A88B64]'
                                    } disabled:opacity-30`}
                                  >
                                    {c.slice(0, 3)}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    {revealedMagistrate && (
                      <label className="flex items-center gap-2 p-2.5 rounded-lg bg-[#E0C097]/10 border border-[#E0C097]/40 text-xs text-[#E0C097] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useMagVeto}
                          onChange={(e) => setUseMagVeto(e.target.checked)}
                          className="accent-[#E0C097]"
                        />
                        Invoke Magistrate Executive Veto ({revealedMagistrate.name}) to cancel
                        execution
                      </label>
                    )}

                    <button
                      type="button"
                      onClick={handleResolveVote}
                      className="w-full py-3 rounded-xl bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] font-display text-xs font-semibold tracking-[0.2em] uppercase"
                    >
                      Lock Ballot & Advance to Night {game.round + 1}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={beginNightPhase}
                  className="w-full py-2.5 rounded-lg border velvet-hairline text-xs uppercase tracking-widest text-[#A88B64] hover:text-[#E0C097]"
                >
                  Skip Elimination → Proceed to Night
                </button>
              </div>
            </div>

            <ForensicVoteMatrix voteHistory={game.voteHistory} players={game.players} />
          </div>

          <div className="lg:col-span-5">
            <SeatingRing
              players={game.players}
              round={game.round}
              revealHostSecrets={revealHostSecrets}
              onSelectRole={(id) => openCodex(id)}
            />
          </div>
        </div>
      )}

      {/* PHASE: FINAL CONTRACT ENDGAME */}
      {game.phase === 'final_contract' && (
        <div className="velvet-card rounded-2xl p-6 sm:p-8 max-w-xl mx-auto text-center space-y-5 border border-[#8F2426]">
          <ShieldAlert className="w-10 h-10 text-[#F09A9B] mx-auto" />
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#F09A9B]">
              FINAL CONTRACT ENDGAME · 30 SECONDS
            </p>
            <h2 className="font-display text-2xl tracking-wider text-[#E0C097]">
              ONE LAST BULLET IN THE CHAMBER
            </h2>
            <p className="text-xs text-[#A88B64]">
              Town eliminated the final Syndicate member — but the Syndicate may steal victory by
              correctly naming the Detective or Informant.
            </p>
          </div>
          <select
            value={contractGuessId}
            onChange={(e) => setContractGuessId(e.target.value)}
            className="w-full bg-[#0E0D0B] border velvet-hairline rounded-lg px-4 py-3 text-sm text-[#E0C097]"
          >
            <option value="">Syndicate selects Detective / Informant...</option>
            {game.players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!contractGuessId}
            onClick={() => doResolveFinalContract(contractGuessId)}
            className="w-full py-3.5 rounded-xl bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] font-display text-sm font-semibold tracking-[0.2em] uppercase disabled:opacity-40"
          >
            Execute Final Contract
          </button>
        </div>
      )}

      {/* PHASE: GAME OVER */}
      {game.phase === 'game_over' && game.winResult && (
        <div className="space-y-6">
          <div className="velvet-card rounded-2xl p-6 sm:p-8 text-center space-y-4 border border-[#E0C097]/45">
            <Trophy className="w-12 h-12 text-[#E0C097] mx-auto" />
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#A88B64]">
              THE CURTAIN FALLS · SAVED TO 72H HISTORY
            </p>
            <h2 className="font-display text-3xl sm:text-4xl tracking-[0.16em] uppercase text-[#E0C097]">
              {game.winResult.winner.replace(/_/g, ' ')} VICTORY
            </h2>
            <p className="font-serif-quote italic text-lg text-[#E0C097]/90 max-w-xl mx-auto">
              “{game.winResult.reason}”
            </p>

            {game.winResult.coWinnerIds.length > 0 && (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E0C097]/15 border border-[#E0C097]/40 text-xs text-[#E0C097]">
                <Sparkles className="w-3.5 h-3.5" />
                Co-Winners:{' '}
                {game.winResult.coWinnerIds
                  .map((id) => game.players.find((p) => p.id === id)?.name ?? id)
                  .join(', ')}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={doRestartSameRoles}
                className="px-4 py-2.5 rounded-lg border velvet-hairline text-xs uppercase tracking-widest text-[#E0C097] hover:bg-white/5"
              >
                Restart Same Roles
              </button>
              <button
                type="button"
                onClick={doRematch}
                className="px-5 py-2.5 rounded-lg bg-[#E0C097] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest hover:bg-[#ebd1ad]"
              >
                Rematch (Reshuffle)
              </button>
              <button
                type="button"
                onClick={doNewScriptRestart}
                className="px-5 py-2.5 rounded-lg bg-[#8F2426] text-[#E0C097] text-xs font-semibold uppercase tracking-widest hover:bg-[#a42c2e]"
              >
                New Balanced Script
              </button>
            </div>
          </div>

          <ForensicVoteMatrix voteHistory={game.voteHistory} players={game.players} />
        </div>
      )}

      {/* Mode A Device-to-Device Transfer Modal */}
      {transferModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Transfer Tabletop Game"
        >
          <div className="velvet-card w-full max-w-md rounded-2xl p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#A88B64]">
                MOVE TABLETOP GAME TO ANOTHER DEVICE
              </p>
              <button
                type="button"
                onClick={() => setTransferModal((m) => ({ ...m, open: false }))}
                className="p-1.5 rounded border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {transferModal.loading ? (
              <p className="text-xs text-[#A88B64] py-8">Generating 4-char transfer code...</p>
            ) : transferModal.error ? (
              <p className="text-xs text-[#F09A9B] py-4">{transferModal.error}</p>
            ) : (
              transferModal.code && (
                <div className="space-y-4">
                  <div className="font-display text-5xl tracking-[0.3em] text-[#E0C097] pl-3">
                    {transferModal.code}
                  </div>
                  {transferUrl && (
                    <div className="inline-block p-3.5 rounded-xl bg-[#E0C097]">
                      <QRCodeSVG
                        value={transferUrl}
                        size={156}
                        bgColor="#E0C097"
                        fgColor="#0E0D0B"
                      />
                    </div>
                  )}
                  <p className="text-xs text-[#A88B64]">
                    Scan this QR code on the new Host device, or enter{' '}
                    <strong className="text-[#E0C097]">{transferModal.code}</strong> under{' '}
                    <strong>Move Game From Another Device</strong> in the Lobby.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(transferUrl);
                      setTransferModal((m) => ({ ...m, copied: true }));
                      setTimeout(
                        () => setTransferModal((m) => ({ ...m, copied: false })),
                        1800
                      );
                    }}
                    className="w-full py-2.5 px-4 rounded-lg border border-[#E0C097]/45 text-xs text-[#E0C097] hover:bg-[#E0C097]/10 inline-flex items-center justify-center gap-2"
                  >
                    {transferModal.copied ? (
                      <Check className="w-3.5 h-3.5 text-[#86D3AE]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {transferModal.copied ? 'Transfer Link Copied' : 'Copy Transfer Link'}
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Mid-Game Re-Peek Roles Modal */}
      {rePeekOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Re-Peek Roles"
        >
          <div className="w-full max-w-lg">
            <HoldToPeekModal
              players={game.players}
              coordinationTier={game.settings.syndicateProtocol.coordinationTier}
              settings={game.settings}
              onCompleteReveal={() => setRePeekOpen(false)}
              completeLabel="Return to Grimoire"
            />
          </div>
        </div>
      )}
    </div>
  );
}
