'use client';

import { useState } from 'react';
import { useVelvetStore } from '@/lib/store';
import {
  evaluateCoordinationConstraints,
  getRoleDef,
  type DoctorSelfProtectCap,
  type JesterMode,
  type SyndicateCoordinationTier,
  type TieVoteRule,
} from '@velvet/engine';
import { RoleEmblem } from './RoleEmblem';
import { ChevronDown, Lock, Play, RotateCcw, ShieldCheck } from 'lucide-react';

export function RulesAccordionStep() {
  const { settings, game, customRoles, updateSettings, resetSettings, startNewGame, setActiveStep } =
    useVelvetStore();
  const [openSection, setOpenSection] = useState<'syndicate' | 'combat' | 'day'>('syndicate');
  const hasLiveGame = Boolean(game && game.phase !== 'game_over');
  const activeRoles = game ? game.players.map((p) => p.role) : customRoles;
  const coordEval = evaluateCoordinationConstraints(activeRoles, settings);
  const blindStatus = coordEval.tiers.blind;

  return (
    <div className="space-y-5">
      {hasLiveGame && game && (
        <div className="px-4 py-3 rounded-xl bg-[#2D6A4F]/15 border border-[#2D6A4F]/55 text-xs text-[#A8D5BE] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Live Game Active (Round {game.round})</strong> — Any rule you change below
            applies immediately to the current game.
          </span>
          <button
            type="button"
            onClick={() => setActiveStep('grimoire')}
            className="px-3 py-1 rounded bg-[#E0C097] text-[#0E0D0B] text-[11px] font-semibold uppercase tracking-wider"
          >
            Back to Grimoire
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#A88B64]">
            GROUPED SETTINGS ARCHITECTURE
          </p>
          <h2 className="font-display text-lg tracking-wider text-[#E0C097]">
            HOUSE PROTOCOL & EDGE-CASE RULES
          </h2>
        </div>
        <button
          type="button"
          onClick={resetSettings}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097]"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
        </button>
      </div>

      {/* 1. Syndicate Protocol */}
      <div className="velvet-card rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenSection(openSection === 'syndicate' ? 'combat' : 'syndicate')}
          className="w-full flex items-center justify-between px-5 py-4 bg-[#141210] text-left"
        >
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#F09A9B]">SECTION 1</p>
            <h3 className="font-display text-base tracking-wider text-[#E0C097]">
              SYNDICATE PROTOCOL (MAFIA DYNAMICS)
            </h3>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#A88B64] transition-transform ${
              openSection === 'syndicate' ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSection === 'syndicate' && (
          <div className="p-5 space-y-4 border-t velvet-hairline text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5">
                <span className="text-xs text-[#A88B64] uppercase tracking-wider">
                  Default Syndicate Coordination
                </span>
                <select
                  value={settings.syndicateProtocol.coordinationTier}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      syndicateProtocol: {
                        ...s.syndicateProtocol,
                        coordinationTier: e.target.value as SyndicateCoordinationTier,
                      },
                    }))
                  }
                  className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097]"
                >
                  <option value="blind" disabled={!blindStatus.allowed}>
                    Blind Cell (don’t know teammates
                    {!blindStatus.allowed
                      ? ' — locked for core Syndicate'
                      : blindStatus.overridden
                      ? ' — Host Chaos Override'
                      : ''}
                    )
                  </option>
                  <option value="acquainted">
                    Acquainted (know teammates, wake &amp; act separately)
                  </option>
                  <option value="full_syndicate">
                    Full Syndicate (shared channel + consensus kill)
                  </option>
                </select>
                <p className="text-[11px] text-[#A88B64] leading-snug">{coordEval.summary}</p>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs text-[#A88B64] uppercase tracking-wider">
                  Factional Kills / Night
                </span>
                <input
                  type="number"
                  min={1}
                  max={3}
                  value={settings.syndicateProtocol.factionalKillsPerNight}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      syndicateProtocol: {
                        ...s.syndicateProtocol,
                        factionalKillsPerNight: Math.max(1, Number(e.target.value) || 1),
                      },
                    }))
                  }
                  className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097] tabular-nums"
                />
              </label>
            </div>

            {/* Hybrid Per-Role Syndicate Coordination Matrix */}
            {coordEval.perRole.length > 0 && (
              <div className="p-3.5 rounded-lg bg-[#0E0D0B] border velvet-hairline space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64] inline-flex items-center gap-1.5">
                    {coordEval.hasMixedTiers ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#E0C097]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#A88B64]" />
                    )}
                    PER-ROLE SYNDICATE COORDINATION (MIX &amp; MATCH)
                  </span>
                  {coordEval.friendlyFireRiskPct > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#8F2426]/20 border border-[#8F2426]/55 text-[11px] text-[#F09A9B] tabular-nums">
                      Friendly-Fire Risk: ~{coordEval.friendlyFireRiskPct}%/night (auto-balanced)
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {coordEval.perRole.map((entry) => {
                    const def = getRoleDef(entry.roleId);
                    return (
                      <div
                        key={entry.roleId}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-md bg-[#141210] border velvet-hairline"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <RoleEmblem emblem={def.emblem} faction={def.faction} size={18} />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#E0C097]">{def.name}</p>
                            {entry.lockReason && (
                              <p className="text-[11px] text-[#A88B64] leading-snug">
                                {entry.lockReason}
                              </p>
                            )}
                          </div>
                        </div>

                        <select
                          aria-label={`Coordination tier for ${def.name}`}
                          value={entry.effectiveTier}
                          disabled={entry.isAutoLocked}
                          onChange={(e) => {
                            const nextTier = e.target.value as SyndicateCoordinationTier;
                            updateSettings((s) => ({
                              ...s,
                              syndicateProtocol: {
                                ...s.syndicateProtocol,
                                roleCoordinationOverrides: {
                                  ...(s.syndicateProtocol.roleCoordinationOverrides ?? {}),
                                  [entry.roleId]: nextTier,
                                },
                              },
                            }));
                          }}
                          className="bg-[#0E0D0B] border velvet-hairline rounded px-2.5 py-1.5 text-[11px] text-[#E0C097] shrink-0 disabled:opacity-65"
                        >
                          <option value="blind" disabled={!entry.allowedTiers.includes('blind')}>
                            Blind Cell{!entry.allowedTiers.includes('blind') ? ' (locked)' : ''}
                          </option>
                          <option
                            value="acquainted"
                            disabled={!entry.allowedTiers.includes('acquainted')}
                          >
                            Acquainted
                            {!entry.allowedTiers.includes('acquainted') ? ' (locked)' : ''}
                          </option>
                          <option
                            value="full_syndicate"
                            disabled={!entry.allowedTiers.includes('full_syndicate')}
                          >
                            Shared Channel
                          </option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  key: 'capoPromotion' as const,
                  label: 'Capo Promotion',
                  desc: 'Support Mafia promotes to Mafioso if all killers die',
                },
                {
                  key: 'godfatherAppearsInnocent' as const,
                  label: 'Godfather Appears Innocent',
                  desc: 'Reads Innocent to Detective & Sheriff',
                },
                {
                  key: 'finalContractEndgame' as const,
                  label: 'Final Contract Endgame',
                  desc: '30s Syndicate guess on Detective/Informant to steal win',
                },
                {
                  key: 'allowSyndicateFriendlyFire' as const,
                  label: 'Allow Bussing / Friendly Fire',
                  desc: 'Let Syndicate intentionally kill or frame known teammates',
                },
                {
                  key: 'sleeperCanAwaken' as const,
                  label: 'Sleeper Agent Can Awaken',
                  desc: 'Correct guess joins known Syndicate; OFF = permanent lone wolf',
                },
                {
                  key: 'overrideCoordinationLocks' as const,
                  label: 'Host Chaos Override',
                  desc: 'Unlock restricted per-role coordination tiers for chaotic play',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-[#0E0D0B] border velvet-hairline cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(settings.syndicateProtocol[item.key])}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        syndicateProtocol: {
                          ...s.syndicateProtocol,
                          [item.key]: e.target.checked,
                        },
                      }))
                    }
                    className="mt-1 accent-[#E0C097]"
                  />
                  <div>
                    <p className="text-xs font-medium text-[#E0C097]">{item.label}</p>
                    <p className="text-[11px] text-[#A88B64]">{item.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Protection & Combat Rules */}
      <div className="velvet-card rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenSection(openSection === 'combat' ? 'day' : 'combat')}
          className="w-full flex items-center justify-between px-5 py-4 bg-[#141210] text-left"
        >
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#9CC2E8]">SECTION 2</p>
            <h3 className="font-display text-base tracking-wider text-[#E0C097]">
              PROTECTION & COMBAT RULES
            </h3>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#A88B64] transition-transform ${
              openSection === 'combat' ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSection === 'combat' && (
          <div className="p-5 space-y-4 border-t velvet-hairline">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1.5">
                <span className="text-xs text-[#A88B64] uppercase tracking-wider">
                  Doctor Self-Protect Cap
                </span>
                <select
                  value={settings.protectionAndCombat.doctorSelfProtectCap}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      protectionAndCombat: {
                        ...s.protectionAndCombat,
                        doctorSelfProtectCap: Number(e.target.value) as DoctorSelfProtectCap,
                      },
                    }))
                  }
                  className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097]"
                >
                  <option value={0}>0 (Never)</option>
                  <option value={1}>1 (Once per game — Default)</option>
                  <option value={-1}>Unlimited</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs text-[#A88B64] uppercase tracking-wider">
                  Vigilante Bullets
                </span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={settings.protectionAndCombat.vigilanteBullets}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      protectionAndCombat: {
                        ...s.protectionAndCombat,
                        vigilanteBullets: Math.max(1, Number(e.target.value) || 2),
                      },
                    }))
                  }
                  className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097] tabular-nums"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs text-[#A88B64] uppercase tracking-wider">
                  Veteran Alerts
                </span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={settings.protectionAndCombat.veteranAlerts}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      protectionAndCombat: {
                        ...s.protectionAndCombat,
                        veteranAlerts: Math.max(1, Number(e.target.value) || 3),
                      },
                    }))
                  }
                  className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097] tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  key: 'doctorConsecutiveTargetBanned' as const,
                  label: 'No Back-to-Back Heals',
                  desc: 'Doctor cannot save the same player two nights in a row',
                },
                {
                  key: 'saveFeedback' as const,
                  label: 'Save Feedback',
                  desc: 'Notify Doctor & target when an attack is stopped',
                },
                {
                  key: 'vigilanteDieOfGuilt' as const,
                  label: 'Vigilante Dies of Guilt',
                  desc: 'Unstoppable Tier 3 death next night if shooting Town',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-[#0E0D0B] border velvet-hairline cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={settings.protectionAndCombat[item.key]}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        protectionAndCombat: {
                          ...s.protectionAndCombat,
                          [item.key]: e.target.checked,
                        },
                      }))
                    }
                    className="mt-1 accent-[#E0C097]"
                  />
                  <div>
                    <p className="text-xs font-medium text-[#E0C097]">{item.label}</p>
                    <p className="text-[11px] text-[#A88B64]">{item.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Day, Voting & Win Conditions */}
      <div className="velvet-card rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenSection(openSection === 'day' ? 'syndicate' : 'day')}
          className="w-full flex items-center justify-between px-5 py-4 bg-[#141210] text-left"
        >
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#86D3AE]">SECTION 3</p>
            <h3 className="font-display text-base tracking-wider text-[#E0C097]">
              DAY, VOTING & WIN CONDITIONS
            </h3>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#A88B64] transition-transform ${
              openSection === 'day' ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSection === 'day' && (
          <div className="p-5 space-y-4 border-t velvet-hairline">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5">
                <span className="text-xs text-[#A88B64] uppercase tracking-wider">
                  Tie Vote Rule
                </span>
                <select
                  value={settings.dayVotingAndWin.tieVoteRule}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      dayVotingAndWin: {
                        ...s.dayVotingAndWin,
                        tieVoteRule: e.target.value as TieVoteRule,
                      },
                    }))
                  }
                  className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097]"
                >
                  <option value="no_elimination">No Elimination</option>
                  <option value="runoff">Runoff Vote</option>
                  <option value="moderator_decides">Moderator Decides</option>
                  <option value="random">Random Tiebreak</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs text-[#A88B64] uppercase tracking-wider">
                  Jester Mode
                </span>
                <select
                  value={settings.dayVotingAndWin.jesterMode}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      dayVotingAndWin: {
                        ...s.dayVotingAndWin,
                        jesterMode: e.target.value as JesterMode,
                      },
                    }))
                  }
                  className="w-full bg-[#0E0D0B] border velvet-hairline rounded-md px-3 py-2 text-xs text-[#E0C097]"
                >
                  <option value="haunt_and_continue">Haunt & Continue (Default)</option>
                  <option value="instant_end">Instant Game End</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  key: 'ghostBallots' as const,
                  label: 'Ghost Ballots (ON)',
                  desc: 'Eliminated players keep 1 single-use vote',
                },
                {
                  key: 'revealRoleOnDeath' as const,
                  label: 'Reveal Role on Death',
                  desc: 'Show true role in Midnight Gazette (unless Cleaned)',
                },
                {
                  key: 'jesterBlocksTownWin' as const,
                  label: 'Jester Blocks Town Win',
                  desc: 'OFF by default so Jester never deadlocks Town',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-[#0E0D0B] border velvet-hairline cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={settings.dayVotingAndWin[item.key]}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        dayVotingAndWin: {
                          ...s.dayVotingAndWin,
                          [item.key]: e.target.checked,
                        },
                      }))
                    }
                    className="mt-1 accent-[#E0C097]"
                  />
                  <div>
                    <p className="text-xs font-medium text-[#E0C097]">{item.label}</p>
                    <p className="text-[11px] text-[#A88B64]">{item.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {hasLiveGame ? (
        <button
          type="button"
          onClick={() => setActiveStep('grimoire')}
          className="w-full py-3.5 px-5 rounded-xl bg-[#E0C097] hover:bg-[#ebd1ad] text-[#0E0D0B] font-display text-sm font-semibold tracking-[0.2em] uppercase flex items-center justify-center gap-2 transition"
        >
          Return to Live Grimoire (Rules Applied)
        </button>
      ) : (
        <button
          type="button"
          onClick={startNewGame}
          className="w-full py-3.5 px-5 rounded-xl bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] font-display text-sm font-semibold tracking-[0.2em] uppercase flex items-center justify-center gap-2 transition"
        >
          <Play className="w-4 h-4" /> Deal Roles & Launch Tabletop Grimoire
        </button>
      )}
    </div>
  );
}
