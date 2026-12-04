'use client';

import { useState } from 'react';
import {
  Flag,
  History,
  Mail,
  Music,
  RotateCcw,
  Share2,
  Undo2,
  VolumeX,
} from 'lucide-react';
import type { RoleId } from '@velvet/engine';
import { useVelvetStore, type WorkspaceStep } from '@/lib/store';
import { parlorAudio } from '@/lib/parlorAudio';
import { RoleRevealDeck } from './RoleRevealDeck';
import { SeatingRingLedger } from './SeatingRingLedger';
import { NightConsolePanel } from './NightConsolePanel';
import { DayTribunalPanel } from './DayTribunalPanel';
import { GameOverDossierPanel } from './GameOverDossierPanel';
import {
  DeviceHandoffModal,
  MatchHistoryModal,
  RoleDossierModal,
} from './GrimoireModals';

interface TabletopGrimoireScreenProps {
  onSelectStep: (step: WorkspaceStep) => void;
}

const PHASE_LABELS: Record<string, string> = {
  role_reveal: 'Role Check-In',
  night: 'Midnight Phase',
  dawn: 'Midnight Gazette',
  day_discussion: 'Day Floor Debate',
  day_voting: 'Tribunal Ballot',
  final_contract: 'Final Contract (30s)',
  game_over: 'Post-Match Dossier',
};

export function TabletopGrimoireScreen({ onSelectStep }: TabletopGrimoireScreenProps) {
  const game = useVelvetStore((s) => s.game);
  const hostName = useVelvetStore((s) => s.hostName);
  const selectedVibe = useVelvetStore((s) => s.selectedVibe);
  const playerNames = useVelvetStore((s) => s.playerNames);
  const narratorVoiceEnabled = useVelvetStore((s) => s.narratorVoiceEnabled);

  const startNewGame = useVelvetStore((s) => s.startNewGame);
  const beginNightPhase = useVelvetStore((s) => s.beginNightPhase);
  const submitNight = useVelvetStore((s) => s.submitNight);
  const goToDayDiscussion = useVelvetStore((s) => s.goToDayDiscussion);
  const goToDayVoting = useVelvetStore((s) => s.goToDayVoting);
  const doRevealMagistrate = useVelvetStore((s) => s.doRevealMagistrate);
  const doProsecutorCallout = useVelvetStore((s) => s.doProsecutorCallout);
  const doResolveDayVote = useVelvetStore((s) => s.doResolveDayVote);
  const doResolveFinalContract = useVelvetStore((s) => s.doResolveFinalContract);

  const doUndo = useVelvetStore((s) => s.doUndo);
  const doRewindNight = useVelvetStore((s) => s.doRewindNight);
  const doRestartSameRoles = useVelvetStore((s) => s.doRestartSameRoles);
  const doRematch = useVelvetStore((s) => s.doRematch);
  const doNewScriptRestart = useVelvetStore((s) => s.doNewScriptRestart);
  const doEndGame = useVelvetStore((s) => s.doEndGame);
  const doCloseGameToLobby = useVelvetStore((s) => s.doCloseGameToLobby);
  const restoreTransferredGame = useVelvetStore((s) => s.restoreTransferredGame);
  const setNarratorVoiceEnabled = useVelvetStore((s) => s.setNarratorVoiceEnabled);

  const [rolesHidden, setRolesHidden] = useState(false);
  const [envelopeOverlayOpen, setEnvelopeOverlayOpen] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState(() => parlorAudio.isEnabled());
  const [inspectRoleId, setInspectRoleId] = useState<RoleId | null>(null);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [endMenuOpen, setEndMenuOpen] = useState(false);

  // If the user clicked "Grimoire" in the header before dealing roles, provide a 1-click deal prompt
  if (!game) {
    const canDeal = playerNames.length >= 4;
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-[#0F0F11] border border-[#242228] p-8 sm:p-12 max-w-[720px] mx-auto text-center space-y-6">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
              Step 3 · Tabletop Grimoire
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-[#F0ECE4]">
              {canDeal ? 'Ready to Deal Secret Roles' : 'Minimum 4 Seated Guests Required'}
            </h1>
            <p className="text-sm text-[#98938B] max-w-[48ch] mx-auto leading-relaxed">
              {canDeal
                ? `Your table of ${playerNames.length} seated guests is ready. Deal roles using true cryptographic Fisher-Yates shuffle to open the Grimoire.`
                : 'Seat at least 4 guests in the Tabletop Lobby before dealing roles into the Grimoire.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {canDeal ? (
              <button
                type="button"
                onClick={() => {
                  parlorAudio.playFoley('wax');
                  startNewGame();
                }}
                className="h-12 px-8 bg-[#A61C26] hover:bg-[#BC222D] text-[#F0ECE4] font-mono text-xs uppercase tracking-[0.16em] cursor-pointer"
              >
                Deal Roles &amp; Start Match
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectStep('lobby')}
                className="h-12 px-8 bg-[#A61C26] hover:bg-[#BC222D] text-[#F0ECE4] font-mono text-xs uppercase tracking-[0.16em] cursor-pointer"
              >
                Go to Tabletop Lobby
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const livingCount = game.players.filter((p) => p.alive).length;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Editorial Grimoire Command Bar */}
      <header className="border-b border-[#242228] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#98938B] tabular-nums">
            <span className="text-[#D4B47C]">
              Round {game.round} · {PHASE_LABELS[game.phase] ?? game.phase}
            </span>
            <span aria-hidden="true" className="text-[#4E4A45]">·</span>
            <span>
              {livingCount} / {game.players.length} Alive
            </span>
            {hostName && (
              <>
                <span aria-hidden="true" className="text-[#4E4A45]">·</span>
                <span>Host: {hostName}</span>
              </>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#F0ECE4]">
            The Velvet Grimoire
          </h1>
        </div>

        {/* Host Recovery, Audio & Transfer Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {game.phase !== 'role_reveal' && game.phase !== 'game_over' && (
            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('wax');
                setEnvelopeOverlayOpen((v) => !v);
              }}
              aria-pressed={envelopeOverlayOpen}
              className={`h-9 px-3 border font-mono text-[11px] uppercase tracking-[0.14em] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                envelopeOverlayOpen
                  ? 'bg-[#221418] border-[#D4B47C] text-[#E8C988]'
                  : 'bg-[#0F0F11] border-[#D4B47C]/45 text-[#E8C988] hover:border-[#D4B47C]'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
              <span>{envelopeOverlayOpen ? 'Close Envelopes' : 'Role Envelopes'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const next = parlorAudio.setEnabled(!ambientEnabled);
              setAmbientEnabled(next);
            }}
            aria-pressed={ambientEnabled}
            className={`h-9 px-3 border font-mono text-[11px] uppercase tracking-[0.14em] inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              ambientEnabled
                ? 'bg-[#17161B] border-[#D4B47C]/60 text-[#D4B47C]'
                : 'bg-[#0F0F11] border-[#34303A] text-[#98938B] hover:text-[#F0ECE4]'
            }`}
          >
            {ambientEnabled ? <Music className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {ambientEnabled ? 'Parlor Jazz On' : 'Parlor Jazz'}
          </button>

          <button
            type="button"
            disabled={game.history.length === 0}
            onClick={() => {
              parlorAudio.playFoley('paper');
              doUndo();
            }}
            className="h-9 px-3 bg-[#0F0F11] hover:bg-[#17161B] disabled:opacity-35 border border-[#34303A] font-mono text-[11px] uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5 text-[#D4B47C]" />
            Undo
          </button>

          <button
            type="button"
            disabled={!game.history.some((snap) => snap.phase === 'night')}
            onClick={() => {
              parlorAudio.playFoley('paper');
              doRewindNight();
            }}
            className="h-9 px-3 bg-[#0F0F11] hover:bg-[#17161B] disabled:opacity-35 border border-[#34303A] font-mono text-[11px] uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#D4B47C]" />
            Rewind Night
          </button>

          <button
            type="button"
            onClick={() => setHandoffOpen(true)}
            className="h-9 px-3 bg-[#0F0F11] hover:bg-[#17161B] border border-[#34303A] font-mono text-[11px] uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#D4B47C]" />
            Handoff
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="h-9 px-3 bg-[#0F0F11] hover:bg-[#17161B] border border-[#34303A] font-mono text-[11px] uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-[#D4B47C]" />
            72h Archive
          </button>

          {game.phase !== 'game_over' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setEndMenuOpen((v) => !v)}
                aria-expanded={endMenuOpen}
                className="h-9 px-3 bg-[#0F0F11] hover:bg-[#17161B] border border-[#34303A] font-mono text-[11px] uppercase tracking-[0.14em] text-[#98938B] hover:text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5 text-[#C83A44]" />
                End Match
              </button>

              {endMenuOpen && (
                <div className="absolute right-0 mt-1 w-52 bg-[#141318] border border-[#D4B47C]/55 shadow-xl z-30 divide-y divide-[#242228]">
                  <button
                    type="button"
                    onClick={() => {
                      setEndMenuOpen(false);
                      doEndGame('town');
                    }}
                    className="w-full px-3.5 py-2.5 text-left font-mono text-xs uppercase tracking-[0.12em] text-[#6395BA] hover:bg-[#1C1A22] cursor-pointer"
                  >
                    Declare Town Victory
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEndMenuOpen(false);
                      doEndGame('syndicate');
                    }}
                    className="w-full px-3.5 py-2.5 text-left font-mono text-xs uppercase tracking-[0.12em] text-[#C83A44] hover:bg-[#1C1A22] cursor-pointer"
                  >
                    Declare Syndicate Victory
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEndMenuOpen(false);
                      doEndGame('draw');
                    }}
                    className="w-full px-3.5 py-2.5 text-left font-mono text-xs uppercase tracking-[0.12em] text-[#D4B47C] hover:bg-[#1C1A22] cursor-pointer"
                  >
                    End as Draw
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Phase 1: Role Reveal Pass-and-Play Deck (or on-demand Role Envelopes overlay) */}
      {game.phase === 'role_reveal' || envelopeOverlayOpen ? (
        <RoleRevealDeck
          game={game}
          onBeginNightOne={beginNightPhase}
          isOverlay={game.phase !== 'role_reveal' && envelopeOverlayOpen}
          onCloseOverlay={() => setEnvelopeOverlayOpen(false)}
        />
      ) : game.phase === 'game_over' ? (
        /* Phase 6: Post-Game Dossier & 5 Restart Modes */
        <GameOverDossierPanel
          game={game}
          hostName={hostName}
          selectedVibe={selectedVibe}
          onRematch={doRematch}
          onNewScriptRestart={doNewScriptRestart}
          onRestartSameRoles={doRestartSameRoles}
          onRewindNight={doRewindNight}
          onUndo={doUndo}
          onCloseToLobby={doCloseGameToLobby}
        />
      ) : (
        /* Active Match Phases (Night, Dawn, Day Discussion, Day Voting, Final Contract): 12-Col Split */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Active Phase Console */}
          <div className="lg:col-span-7 space-y-6">
            {game.phase === 'night' ? (
              <NightConsolePanel
                game={game}
                rolesHidden={rolesHidden}
                narratorVoiceEnabled={narratorVoiceEnabled}
                onToggleNarratorVoice={setNarratorVoiceEnabled}
                onSubmitNight={submitNight}
              />
            ) : (
              <DayTribunalPanel
                game={game}
                rolesHidden={rolesHidden}
                onAdvanceToDayDiscussion={goToDayDiscussion}
                onAdvanceToDayVoting={goToDayVoting}
                onAdvanceToNight={beginNightPhase}
                onRevealMagistrate={doRevealMagistrate}
                onProsecutorCallout={doProsecutorCallout}
                onResolveDayVote={doResolveDayVote}
                onResolveFinalContract={doResolveFinalContract}
              />
            )}
          </div>

          {/* Right 5 Columns: Clockwise Seating Ring & Grimoire Ledger */}
          <div className="lg:col-span-5 space-y-6">
            <SeatingRingLedger
              game={game}
              rolesHidden={rolesHidden}
              onToggleRolesHidden={() => setRolesHidden((v) => !v)}
              onInspectRole={(roleId) => setInspectRoleId(roleId)}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <RoleDossierModal roleId={inspectRoleId} onClose={() => setInspectRoleId(null)} />
      <DeviceHandoffModal
        open={handoffOpen}
        game={game}
        hostName={hostName}
        onClose={() => setHandoffOpen(false)}
        onRestoreGame={(incomingGame, incomingHost) =>
          restoreTransferredGame(incomingGame, incomingHost)
        }
      />
      <MatchHistoryModal open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </div>
  );
}
