'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  advanceToDayDiscussion,
  advanceToDayVoting,
  advanceToNight,
  composeBalancedScript,
  createInitialGameState,
  DEFAULT_SETTINGS,
  evaluateCoordinationConstraints,
  generateCryptoSeed,
  executeProsecutorCallout,
  rematchGame,
  resolveDayVote,
  resolveFinalContract,
  restartSameRoles,
  revealMagistrate,
  rewindNight,
  startNewScript,
  submitNightPhase,
  undoLastAction,
  type ComposedScript,
  type GameSettings,
  type GameState,
  type NightAction,
  type RoleId,
  type ScriptVibe,
  type VoteChoice,
} from '@velvet/engine';

export type WorkspaceStep = 'lobby' | 'composer' | 'rules' | 'grimoire';

export const MAX_PLAYERS = 20;

export interface SavedRoster {
  id: string;
  name: string;
  playerNames: string[];
  updatedAt: string;
}

export interface AddPlayersResult {
  added: string[];
  duplicates: string[];
  capped: number;
}

export function normalizePlayerName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

interface VelvetStore {
  // Navigation & modals
  activeStep: WorkspaceStep;
  codexRoleId: RoleId | 'browse' | null;
  issueModalOpen: boolean;
  consoleErrors: string[];

  // Lobby & Saved Rosters
  hostName: string;
  playerNames: string[];
  savedRosters: SavedRoster[];

  // Script Composer
  selectedVibe: ScriptVibe;
  composedScript: ComposedScript | null;
  customRoles: RoleId[];
  recentSignatures: string[];

  // Rules
  settings: GameSettings;

  // Live Game State (Tabletop Mode)
  game: GameState | null;
  narratorVoiceEnabled: boolean;

  // Actions
  setActiveStep: (step: WorkspaceStep) => void;
  openCodex: (roleId: RoleId | 'browse' | null) => void;
  setIssueModalOpen: (open: boolean) => void;
  pushConsoleError: (msg: string) => void;

  setHostName: (name: string) => void;
  assignSeatAsHost: (index: number) => void;
  moveHostToSeat: () => AddPlayersResult;
  setPlayerNames: (names: string[]) => void;
  addPlayer: (name: string) => AddPlayersResult;
  addPlayersBulk: (names: string[]) => AddPlayersResult;
  clearPlayers: () => void;
  removePlayer: (index: number) => void;
  movePlayer: (fromIdx: number, toIdx: number) => void;
  setSavedRosters: (rosters: SavedRoster[]) => void;
  saveCurrentRoster: (name: string) => 'saved' | 'updated' | null;
  loadRoster: (id: string) => void;
  deleteRoster: (id: string) => void;

  setVibe: (vibe: ScriptVibe) => void;
  generateScript: (vibeOverride?: ScriptVibe) => void;
  setCustomRoles: (roles: RoleId[]) => void;
  replaceRoleAt: (index: number, role: RoleId) => void;

  updateSettings: (updater: (prev: GameSettings) => GameSettings) => void;
  resetSettings: () => void;

  // Game lifecycle
  startNewGame: () => void;
  beginNightPhase: () => void;
  submitNight: (actions: NightAction[]) => void;
  goToDayDiscussion: () => void;
  goToDayVoting: () => void;
  doRevealMagistrate: (playerId: string) => void;
  doProsecutorCallout: (prosecutorId: string, targetId: string, guessedRole: RoleId) => void;
  doResolveDayVote: (params: {
    nominatorId: string | null;
    nomineeId: string;
    votes: Record<string, VoteChoice>;
    magistrateVetoById?: string;
    moderatorTieBreakExecute?: boolean;
  }) => void;
  doResolveFinalContract: (guessedPlayerId: string) => void;

  // Undo & 3+ Restart Modes
  doUndo: () => void;
  doRewindNight: () => void;
  doRestartSameRoles: () => void;
  doRematch: () => void;
  doNewScriptRestart: () => void;
  doEndGame: (winner: 'town' | 'syndicate' | 'draw') => void;
  doCloseGameToLobby: () => void;
  restoreTransferredGame: (game: GameState, hostName?: string) => void;

  setNarratorVoiceEnabled: (enabled: boolean) => void;
}

export const useVelvetStore = create<VelvetStore>()(
  persist(
    (set, get) => ({
      activeStep: 'lobby',
      codexRoleId: null,
      issueModalOpen: false,
      consoleErrors: [],

      hostName: '',
      playerNames: [],
      savedRosters: [],

      selectedVibe: 'classic_noir',
      composedScript: null,
      customRoles: [],
      recentSignatures: [],

      settings: structuredClone(DEFAULT_SETTINGS),
      game: null,
      narratorVoiceEnabled: false,

      setActiveStep: (step) => set({ activeStep: step }),
      openCodex: (roleId) => set({ codexRoleId: roleId }),
      setIssueModalOpen: (open) => set({ issueModalOpen: open }),
      pushConsoleError: (msg) =>
        set((s) => ({ consoleErrors: [...s.consoleErrors.slice(-9), msg] })),

      setHostName: (name) => set({ hostName: name }),

      assignSeatAsHost: (index) => {
        const { playerNames, hostName } = get();
        const chosen = playerNames[index];
        if (!chosen) return;
        const remaining = playerNames.filter((_, i) => i !== index);
        const prevHost = normalizePlayerName(hostName);
        if (prevHost && !remaining.some((n) => n.toLowerCase() === prevHost.toLowerCase())) {
          remaining.push(prevHost);
        }
        set({
          hostName: chosen,
          playerNames: remaining,
          composedScript: null,
          customRoles: [],
        });
      },

      moveHostToSeat: () => {
        const prevHost = normalizePlayerName(get().hostName);
        if (!prevHost) return { added: [], duplicates: [], capped: 0 };
        const res = get().addPlayersBulk([prevHost]);
        set({ hostName: '' });
        return res;
      },

      setPlayerNames: (names) => set({ playerNames: names }),

      addPlayer: (name) => get().addPlayersBulk([name]),

      addPlayersBulk: (names) => {
        const current = get().playerNames;
        const existingLower = new Set(current.map((n) => normalizePlayerName(n).toLowerCase()));
        const added: string[] = [];
        const duplicates: string[] = [];
        let capped = 0;

        for (const raw of names) {
          const clean = normalizePlayerName(raw);
          if (!clean) continue;
          const key = clean.toLowerCase();
          if (existingLower.has(key)) {
            duplicates.push(clean);
            continue;
          }
          if (current.length + added.length >= MAX_PLAYERS) {
            capped += 1;
            continue;
          }
          existingLower.add(key);
          added.push(clean);
        }

        if (added.length > 0) {
          set((s) => ({
            playerNames: [...s.playerNames, ...added],
            composedScript: null,
            customRoles: [],
          }));
        }

        return { added, duplicates, capped };
      },

      clearPlayers: () => set({ playerNames: [], composedScript: null, customRoles: [] }),
      removePlayer: (index) =>
        set((s) => ({
          playerNames: s.playerNames.filter((_, i) => i !== index),
          composedScript: null,
          customRoles: [],
        })),
      movePlayer: (fromIdx, toIdx) =>
        set((s) => {
          if (toIdx < 0 || toIdx >= s.playerNames.length) return s;
          const next = [...s.playerNames];
          const [moved] = next.splice(fromIdx, 1);
          if (moved !== undefined) next.splice(toIdx, 0, moved);
          return { playerNames: next };
        }),

      setSavedRosters: (rosters) => set({ savedRosters: rosters }),

      saveCurrentRoster: (name) => {
        const trimmed = normalizePlayerName(name);
        if (!trimmed) return null;
        const { playerNames, savedRosters } = get();
        if (playerNames.length === 0) return null;
        const existed = savedRosters.some((r) => r.name.toLowerCase() === trimmed.toLowerCase());
        const entry: SavedRoster = {
          id: `roster-${Date.now()}`,
          name: trimmed,
          playerNames: [...playerNames],
          updatedAt: new Date().toISOString(),
        };
        set({
          savedRosters: [
            entry,
            ...savedRosters.filter((r) => r.name.toLowerCase() !== trimmed.toLowerCase()),
          ],
        });
        return existed ? 'updated' : 'saved';
      },

      loadRoster: (id) => {
        const found = get().savedRosters.find((r) => r.id === id);
        if (!found) return;
        set({ playerNames: [...found.playerNames], composedScript: null, customRoles: [] });
      },

      deleteRoster: (id) =>
        set((s) => ({ savedRosters: s.savedRosters.filter((r) => r.id !== id) })),

      setVibe: (vibe) => {
        set({ selectedVibe: vibe });
        get().generateScript(vibe);
      },

      generateScript: (vibeOverride) => {
        const { playerNames, selectedVibe, settings, recentSignatures } = get();
        const vibe = vibeOverride ?? selectedVibe;
        const count = Math.max(4, playerNames.length);
        const script = composeBalancedScript({
          playerCount: count,
          vibe,
          settings,
          recentSignatures,
          seed: generateCryptoSeed(),
        });
        set({
          selectedVibe: vibe,
          composedScript: script,
          customRoles: [...script.roles],
          recentSignatures: [...recentSignatures.slice(-5), script.signature],
        });
      },

      setCustomRoles: (roles) =>
        set((s) => {
          const evalCoord = evaluateCoordinationConstraints(roles, s.settings);
          const nextSettings = {
            ...s.settings,
            syndicateProtocol: {
              ...s.settings.syndicateProtocol,
              coordinationTier: evalCoord.effectiveTier,
            },
          };
          return { customRoles: roles, settings: nextSettings };
        }),
      replaceRoleAt: (index, role) =>
        set((s) => {
          const next = [...s.customRoles];
          next[index] = role;
          const evalCoord = evaluateCoordinationConstraints(next, s.settings);
          const nextSettings = {
            ...s.settings,
            syndicateProtocol: {
              ...s.settings.syndicateProtocol,
              coordinationTier: evalCoord.effectiveTier,
            },
          };
          return { customRoles: next, settings: nextSettings };
        }),

      updateSettings: (updater) =>
        set((s) => {
          const rawNext = updater(s.settings);
          const activeRoles = s.game ? s.game.players.map((p) => p.role) : s.customRoles;
          const evalCoord =
            activeRoles.length > 0
              ? evaluateCoordinationConstraints(activeRoles, rawNext)
              : null;
          const nextSettings = evalCoord
            ? {
                ...rawNext,
                syndicateProtocol: {
                  ...rawNext.syndicateProtocol,
                  coordinationTier: evalCoord.effectiveTier,
                },
              }
            : rawNext;
          return {
            settings: nextSettings,
            game: s.game ? { ...s.game, settings: structuredClone(nextSettings) } : null,
          };
        }),
      resetSettings: () =>
        set((s) => {
          const fresh = structuredClone(DEFAULT_SETTINGS);
          return {
            settings: fresh,
            game: s.game ? { ...s.game, settings: structuredClone(fresh) } : null,
          };
        }),

      startNewGame: () => {
        const { playerNames, customRoles, settings } = get();
        if (playerNames.length < 4) return;
        let roles = customRoles;
        if (roles.length !== playerNames.length) {
          const composed = composeBalancedScript({
            playerCount: playerNames.length,
            vibe: get().selectedVibe,
            settings,
          });
          roles = composed.roles;
          set({ composedScript: composed, customRoles: roles });
        }
        const evalCoord = evaluateCoordinationConstraints(roles, settings);
        const finalSettings = {
          ...structuredClone(settings),
          syndicateProtocol: {
            ...settings.syndicateProtocol,
            coordinationTier: evalCoord.effectiveTier,
          },
        };
        const game = createInitialGameState({
          playerNames,
          roles,
          settings: finalSettings,
        });
        set({ game, settings: finalSettings, activeStep: 'grimoire' });
      },

      beginNightPhase: () =>
        set((s) => (s.game ? { game: advanceToNight(s.game) } : s)),

      submitNight: (actions) =>
        set((s) => (s.game ? { game: submitNightPhase(s.game, actions) } : s)),

      goToDayDiscussion: () =>
        set((s) => (s.game ? { game: advanceToDayDiscussion(s.game) } : s)),

      goToDayVoting: () =>
        set((s) => (s.game ? { game: advanceToDayVoting(s.game) } : s)),

      doRevealMagistrate: (playerId) =>
        set((s) => (s.game ? { game: revealMagistrate(s.game, playerId) } : s)),

      doProsecutorCallout: (prosecutorId, targetId, guessedRole) =>
        set((s) =>
          s.game
            ? { game: executeProsecutorCallout(s.game, prosecutorId, targetId, guessedRole) }
            : s
        ),

      doResolveDayVote: (params) =>
        set((s) => (s.game ? { game: resolveDayVote(s.game, params) } : s)),

      doResolveFinalContract: (guessedPlayerId) =>
        set((s) => (s.game ? { game: resolveFinalContract(s.game, guessedPlayerId) } : s)),

      doUndo: () => set((s) => (s.game ? { game: undoLastAction(s.game) } : s)),
      doRewindNight: () => set((s) => (s.game ? { game: rewindNight(s.game) } : s)),
      doRestartSameRoles: () =>
        set((s) => (s.game ? { game: restartSameRoles(s.game) } : s)),
      doRematch: () => set((s) => (s.game ? { game: rematchGame(s.game) } : s)),
      doNewScriptRestart: () => {
        const { game, selectedVibe, settings, recentSignatures } = get();
        if (!game) return;
        const fresh = composeBalancedScript({
          playerCount: game.players.length,
          vibe: selectedVibe,
          settings,
          recentSignatures,
          seed: generateCryptoSeed(),
        });
        set({
          composedScript: fresh,
          customRoles: fresh.roles,
          recentSignatures: [...recentSignatures.slice(-5), fresh.signature],
          game: startNewScript(game, fresh.roles),
        });
      },

      doEndGame: (winner) =>
        set((s) => {
          if (!s.game) return s;
          return {
            game: {
              ...s.game,
              phase: 'game_over',
              winResult: {
                winner,
                coWinnerIds: s.game.players
                  .filter((p) => p.role === 'survivor' && p.alive)
                  .map((p) => p.id),
                reason:
                  winner === 'draw'
                    ? 'Match ended early by the Host as a Draw.'
                    : `Match ended by the Host — ${winner === 'town' ? 'Town' : 'Syndicate'} declared winner.`,
              },
            },
          };
        }),

      doCloseGameToLobby: () => set({ game: null, activeStep: 'lobby' }),

      restoreTransferredGame: (incomingGame, incomingHost) =>
        set({
          game: incomingGame,
          hostName: incomingHost ?? '',
          playerNames: incomingGame.players.map((p) => p.name),
          settings: structuredClone(incomingGame.settings),
          activeStep: 'grimoire',
        }),

      setNarratorVoiceEnabled: (enabled) => set({ narratorVoiceEnabled: enabled }),
    }),
    {
      name: 'velvet-syndicate-state-v2',
      partialize: (state) => ({
        hostName: state.hostName,
        playerNames: state.playerNames,
        savedRosters: state.savedRosters,
        selectedVibe: state.selectedVibe,
        settings: state.settings,
        game: state.game,
      }),
    }
  )
);
