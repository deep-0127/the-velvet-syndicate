'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Flame,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getRoleDef,
  getValidNightTargets,
  type GameState,
  type NightAction,
} from '@velvet/engine';
import { VELVET_CREST_BLUR } from '@/lib/blurPlaceholders';
import { getFactionAccent, getRoleStillPlate } from '@/lib/landingData';
import {
  computeLiveInvestigatorSignal,
  type NightDraftEntry,
} from '@/lib/liveNightPreview';
import {
  buildNightActionsFromDrafts,
  buildNightRoleSlots,
  createInitialNightDrafts,
  type NightRoleSlot,
} from '@/lib/nightStagePlanner';
import { buildNightNarratorScript, speakNoirLine } from '@/lib/narrator';
import { parlorAudio } from '@/lib/parlorAudio';

interface NightConsolePanelProps {
  game: GameState;
  rolesHidden: boolean;
  narratorVoiceEnabled: boolean;
  onToggleNarratorVoice: (enabled: boolean) => void;
  onSubmitNight: (actions: NightAction[]) => void;
}

const SIGNAL_STYLES: Record<'danger' | 'safe' | 'neutral' | 'blocked', string> = {
  danger: 'bg-[#1F1013] border-[#C83A44]/70 text-[#F5C2C6]',
  safe: 'bg-[#101820] border-[#6395BA]/70 text-[#C2E0F5]',
  neutral: 'bg-[#18161C] border-[#D4B47C]/65 text-[#EFE0C2]',
  blocked: 'bg-[#151418] border-[#5E5A66] text-[#A8A39B]',
};

export function NightConsolePanel({
  game,
  rolesHidden,
  narratorVoiceEnabled,
  onToggleNarratorVoice,
  onSubmitNight,
}: NightConsolePanelProps) {
  const slots = useMemo(() => buildNightRoleSlots(game), [game]);
  const scriptLines = useMemo(() => buildNightNarratorScript(game), [game]);

  const [drafts, setDrafts] = useState<Record<string, NightDraftEntry>>(() =>
    createInitialNightDrafts(game, slots)
  );
  const [cueIndex, setCueIndex] = useState(0);

  useEffect(() => {
    setDrafts(createInitialNightDrafts(game, slots));
    setCueIndex(0);
  }, [game.round, game.history.length, game, slots]);

  const groupedStages = useMemo(() => {
    const map = new Map<number, { title: string; items: NightRoleSlot[] }>();
    for (const slot of slots) {
      if (!map.has(slot.stageNumber)) {
        map.set(slot.stageNumber, { title: slot.stageTitle, items: [] });
      }
      map.get(slot.stageNumber)!.items.push(slot);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [slots]);

  const handleSetDraft = (actorId: string, entry: NightDraftEntry) => {
    parlorAudio.playFoley('paper');
    setDrafts((prev) => ({
      ...prev,
      [actorId]: entry,
    }));
  };

  const handleSpeakCurrentCue = (idx: number) => {
    const line = scriptLines[idx];
    if (line && narratorVoiceEnabled) {
      speakNoirLine(line);
    }
  };

  const handleResolveNight = () => {
    parlorAudio.playFoley('wax');
    const actions = buildNightActionsFromDrafts(slots, drafts);
    onSubmitNight(actions);
  };

  const configuredCount = buildNightActionsFromDrafts(slots, drafts).length;

  return (
    <div className="space-y-6">
      {/* Noir Narrator Teleprompter */}
      <section
        aria-label="Noir narrator teleprompter"
        className="relative bg-[#0F0F11] border border-[#D4B47C]/35 p-5 sm:p-6 space-y-4 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 desk-venetian-beam opacity-30 mix-blend-screen"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#98938B] tabular-nums">
              <span className="text-[#D4B47C]">Narrator Teleprompter</span>
              <span aria-hidden="true" className="text-[#4E4A45]">·</span>
              <span>
                Cue {String(cueIndex + 1).padStart(2, '0')} of{' '}
                {String(scriptLines.length).padStart(2, '0')}
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-xl text-[#F0ECE4]">
              Night {game.round} Script Cues
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !narratorVoiceEnabled;
                onToggleNarratorVoice(next);
                if (next && scriptLines[cueIndex]) {
                  speakNoirLine(scriptLines[cueIndex]!);
                }
              }}
              className={`h-9 px-3.5 rounded-[2px] border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                narratorVoiceEnabled
                  ? 'bg-[#D4B47C] border-[#D4B47C] text-[#070708] font-semibold'
                  : 'bg-[#141318] border-[#F0ECE4]/18 text-[#98938B] hover:text-[#F0ECE4]'
              }`}
            >
              {narratorVoiceEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Voice On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Voice Off</span>
                </>
              )}
            </button>

            <div className="inline-flex items-center border border-[#F0ECE4]/18 bg-[#141318]">
              <button
                type="button"
                disabled={cueIndex <= 0}
                onClick={() => {
                  const prev = Math.max(0, cueIndex - 1);
                  setCueIndex(prev);
                  handleSpeakCurrentCue(prev);
                }}
                aria-label="Previous narrator cue"
                className="w-9 h-9 inline-flex items-center justify-center text-[#F0ECE4] disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={cueIndex >= scriptLines.length - 1}
                onClick={() => {
                  const next = Math.min(scriptLines.length - 1, cueIndex + 1);
                  setCueIndex(next);
                  handleSpeakCurrentCue(next);
                }}
                aria-label="Next narrator cue"
                className="w-9 h-9 inline-flex items-center justify-center text-[#F0ECE4] disabled:opacity-35 border-l border-[#F0ECE4]/18 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Teleprompter Cue Box */}
        <div className="relative z-10 bg-[#08080A] border border-[#D4B47C]/25 p-4 sm:p-5">
          <p className="font-display italic text-lg sm:text-xl text-[#F0ECE4] leading-relaxed">
            “{scriptLines[cueIndex] ?? ''}”
          </p>
        </div>
      </section>

      {/* Guided 5-Stage Night Action Console */}
      <section
        aria-label="Guided 5-stage night action console"
        className="bg-[#0F0F11] border border-[#F0ECE4]/12 divide-y divide-[#F0ECE4]/12"
      >
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#98938B] tabular-nums">
              <span className="text-[#D4B47C]">5-Stage Resolution Stack</span>
              <span aria-hidden="true" className="text-[#4E4A45]">·</span>
              <span>
                {configuredCount} of {slots.length} Actions Logged
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-2xl text-[#F0ECE4]">
              Night {game.round} Host Action Ledger
            </h2>
          </div>

          <button
            type="button"
            onClick={handleResolveNight}
            className="h-11 px-5 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_24px_rgba(166,28,38,0.4)]"
          >
            <span>Resolve Night {game.round} &amp; Break Dawn</span>
            <ArrowRight className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
          </button>
        </div>

        {rolesHidden ? (
          <div className="p-10 text-center space-y-2">
            <EyeOff className="w-6 h-6 text-[#D4B47C] mx-auto" aria-hidden="true" />
            <h3 className="font-display text-2xl text-[#F0ECE4]">
              Shoulder-Safe Privacy Curtain Active
            </h3>
            <p className="text-sm text-[#98938B] max-w-[46ch] mx-auto leading-relaxed">
              Secret role identities and night target selectors are hidden while guests can see the screen. Turn off the Privacy Curtain on the Parlor Ring panel to log Night {game.round} actions.
            </p>
          </div>
        ) : groupedStages.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="font-display text-xl text-[#F0ECE4]">
              No Active Night Roles Remaining
            </p>
            <p className="text-sm text-[#98938B]">
              Proceed directly to break Dawn for Round {game.round}.
            </p>
          </div>
        ) : (
          groupedStages.map(([stageNum, group]) => (
            <div key={stageNum} className="p-5 sm:p-6 space-y-4">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D4B47C]">
                {group.title}
              </p>

              <div className="space-y-4">
                {group.items.map((slot) => {
                  const roleDef = getRoleDef(slot.actor.role);
                  const factionAccent = getFactionAccent(roleDef.faction);
                  const draft = drafts[slot.actor.id] ?? {
                    type: slot.actionType,
                    targetId: '',
                  };

                  const liveSignal = slot.isInvestigator
                    ? computeLiveInvestigatorSignal(game, slot.actor, draft, drafts)
                    : null;

                  const secondaryTargets =
                    slot.inputKind === 'dual_target' && draft.targetId
                      ? getValidNightTargets(game, slot.actor, slot.actionType, draft.targetId)
                      : [];

                  return (
                    <div
                      key={slot.slotKey}
                      className="bg-[#131217] border border-[#F0ECE4]/12 p-4 sm:p-5 space-y-4"
                    >
                      {/* Role & Actor Header with Mini Cinema Plate */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <div
                            className="relative w-11 h-12 shrink-0 border bg-[#070708] overflow-hidden"
                            style={{ borderColor: factionAccent }}
                          >
                            <Image
                              src={getRoleStillPlate(roleDef)}
                              alt={roleDef.name}
                              fill
                              sizes="44px"
                              placeholder="blur"
                              blurDataURL={VELVET_CREST_BLUR}
                              className="object-cover object-top"
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                              <span
                                className="font-semibold uppercase font-mono tracking-[0.14em]"
                                style={{ color: factionAccent }}
                              >
                                {roleDef.name}
                              </span>
                              <span aria-hidden="true" className="text-[#4E4A45]">·</span>
                              <span className="text-[#F0ECE4] font-medium">
                                {slot.actor.name} (Seat {String(slot.actor.seatIndex + 1).padStart(2, '0')})
                              </span>
                              {!slot.actor.alive && (
                                <>
                                  <span aria-hidden="true" className="text-[#4E4A45]">·</span>
                                  <span className="text-[#DF656E]">Posthumous Haunt</span>
                                </>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-[#E4DFD6]">{slot.promptLabel}</p>
                            {slot.helperNote && (
                              <p className="mt-0.5 text-xs text-[#98938B]">{slot.helperNote}</p>
                            )}
                          </div>
                        </div>

                        {/* Toggle input (Veteran Alert / Survivor Vest) */}
                        {slot.inputKind === 'toggle' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSetDraft(slot.actor.id, {
                                type: slot.actionType,
                                targetId: draft.targetId === 'ACTIVE' ? '' : 'ACTIVE',
                              })
                            }
                            aria-pressed={draft.targetId === 'ACTIVE'}
                            className={`h-10 px-4 rounded-[2px] border font-mono text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              draft.targetId === 'ACTIVE'
                                ? 'bg-[#A61C26] border-[#E6A98A]/40 text-[#F0ECE4] font-semibold'
                                : 'bg-[#0B0A0D] border-[#F0ECE4]/18 text-[#98938B] hover:text-[#F0ECE4]'
                            }`}
                          >
                            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {draft.targetId === 'ACTIVE' ? 'Activated Tonight' : 'Stand Down (No Use)'}
                            </span>
                          </button>
                        )}
                      </div>

                      {/* Tactile 1-Tap Seat Target Grid for single_target */}
                      {slot.inputKind === 'single_target' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#98938B]">
                              Select Target Seat
                            </span>
                            {draft.targetId && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetDraft(slot.actor.id, {
                                    type: slot.actionType,
                                    targetId: '',
                                  })
                                }
                                className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4B47C] hover:text-[#F0ECE4] cursor-pointer"
                              >
                                Clear Target
                              </button>
                            )}
                          </div>

                          <div
                            role="group"
                            aria-label={`${roleDef.name} target seats for ${slot.actor.name}`}
                            className="grid grid-cols-2 sm:grid-cols-3 gap-1.5"
                          >
                            {slot.primaryTargets.map((target) => {
                              const selected = draft.targetId === target.id;
                              const targetRoleDef = getRoleDef(target.role);
                              return (
                                <button
                                  key={target.id}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() =>
                                    handleSetDraft(slot.actor.id, {
                                      type: slot.actionType,
                                      targetId: selected ? '' : target.id,
                                    })
                                  }
                                  className={`px-3 py-2 text-left border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                    selected
                                      ? 'bg-[#22181C] border-[#D4B47C] text-[#F0ECE4]'
                                      : 'bg-[#0B0A0D] border-[#F0ECE4]/14 text-[#CFC8BC] hover:border-[#D4B47C]/50 hover:text-[#F0ECE4]'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                                      <span className={selected ? 'text-[#D4B47C]' : 'text-[#8E8980]'}>
                                        {String(target.seatIndex + 1).padStart(2, '0')}
                                      </span>
                                      <span className="font-sans text-xs font-medium truncate">
                                        {target.name}
                                      </span>
                                    </div>
                                    <p className="font-mono text-[10px] text-[#8E8980] truncate">
                                      {targetRoleDef.name}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Dual-target selector (Fixer / Puppeteer) */}
                      {slot.inputKind === 'dual_target' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor={`night-primary-${slot.actor.id}`}
                              className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#98938B] mb-1.5"
                            >
                              {slot.actor.role === 'fixer' ? 'First Guest (Room A)' : 'Controlled Guest (A)'}
                            </label>
                            <select
                              id={`night-primary-${slot.actor.id}`}
                              suppressHydrationWarning
                              value={draft.targetId}
                              onChange={(e) =>
                                handleSetDraft(slot.actor.id, {
                                  type: slot.actionType,
                                  targetId: e.target.value,
                                  secondaryTargetId: '',
                                })
                              }
                              className="w-full h-10 px-3 bg-[#0B0A0D] border border-[#F0ECE4]/18 text-sm text-[#F0ECE4] focus:outline-none focus:border-[#D4B47C]"
                            >
                              <option value="">— Select Guest A —</option>
                              {slot.primaryTargets.map((target) => (
                                <option key={target.id} value={target.id}>
                                  Seat {String(target.seatIndex + 1).padStart(2, '0')} · {target.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor={`night-secondary-${slot.actor.id}`}
                              className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#98938B] mb-1.5"
                            >
                              {slot.actor.role === 'fixer' ? 'Second Guest (Room B)' : 'Forced Target (B)'}
                            </label>
                            <select
                              id={`night-secondary-${slot.actor.id}`}
                              suppressHydrationWarning
                              disabled={!draft.targetId}
                              value={draft.secondaryTargetId ?? ''}
                              onChange={(e) =>
                                handleSetDraft(slot.actor.id, {
                                  type: slot.actionType,
                                  targetId: draft.targetId,
                                  secondaryTargetId: e.target.value,
                                })
                              }
                              className="w-full h-10 px-3 bg-[#0B0A0D] border border-[#F0ECE4]/18 text-sm text-[#F0ECE4] disabled:opacity-40 focus:outline-none focus:border-[#D4B47C]"
                            >
                              <option value="">— Select Guest B —</option>
                              {secondaryTargets.map((target) => (
                                <option key={target.id} value={target.id}>
                                  Seat {String(target.seatIndex + 1).padStart(2, '0')} · {target.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}

                      {/* Arsonist Douse OR Ignite selector */}
                      {slot.inputKind === 'arsonist_mode' && (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#98938B]">
                              Select Guest to Douse or Ignite All Doused
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleSetDraft(
                                  slot.actor.id,
                                  draft.type === 'arsonist_ignite'
                                    ? { type: 'arsonist_douse', targetId: '' }
                                    : { type: 'arsonist_ignite', targetId: 'IGNITE' }
                                )
                              }
                              aria-pressed={draft.type === 'arsonist_ignite'}
                              className={`h-9 px-3.5 rounded-[2px] border font-mono text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                                draft.type === 'arsonist_ignite'
                                  ? 'bg-[#A61C26] border-[#E6A98A]/40 text-[#F0ECE4] font-semibold'
                                  : 'bg-[#0B0A0D] border-[#D4B47C]/50 text-[#D4B47C] hover:border-[#D4B47C]'
                              }`}
                            >
                              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {draft.type === 'arsonist_ignite'
                                  ? 'Igniting All Doused!'
                                  : 'Ignite Doused Targets'}
                              </span>
                            </button>
                          </div>

                          {draft.type !== 'arsonist_ignite' && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                              {slot.primaryTargets.map((target) => {
                                const selected = draft.targetId === target.id;
                                return (
                                  <button
                                    key={target.id}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() =>
                                      handleSetDraft(slot.actor.id, {
                                        type: 'arsonist_douse',
                                        targetId: selected ? '' : target.id,
                                      })
                                    }
                                    className={`px-3 py-2 text-left border transition-colors cursor-pointer ${
                                      selected
                                        ? 'bg-[#22181C] border-[#D4B47C] text-[#F0ECE4]'
                                        : 'bg-[#0B0A0D] border-[#F0ECE4]/14 text-[#CFC8BC] hover:border-[#D4B47C]/50'
                                    }`}
                                  >
                                    <div className="font-mono text-[11px] tabular-nums">
                                      {String(target.seatIndex + 1).padStart(2, '0')} · {target.name}
                                    </div>
                                    <div className="font-mono text-[10px] text-[#98938B]">
                                      {target.doused ? 'Already Doused' : getRoleDef(target.role).name}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Live Investigator Hand-Signal Verdict Box */}
                      {liveSignal && (
                        <div
                          role="status"
                          aria-live="polite"
                          className={`border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            SIGNAL_STYLES[liveSignal.tone]
                          }`}
                        >
                          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em]">
                            <span className="opacity-75">Host Hand Signal:</span>
                            <strong className="font-semibold">{liveSignal.verdict}</strong>
                          </div>
                          {liveSignal.note && (
                            <span className="font-mono text-[11px] opacity-85">
                              {liveSignal.note}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {/* Bottom Resolve Night Bar */}
        <div className="p-5 sm:p-6 bg-[#0B0B0D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#F0ECE4] tabular-nums">
              {configuredCount} of {slots.length} night slots assigned
            </p>
            <p className="text-xs text-[#98938B]">
              Unassigned roles take no night action. You can Rewind Night at any time if a guest misspoke.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResolveNight}
            className="h-12 px-6 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] border border-[#E6A98A]/35 text-[#F7F2E8] font-mono text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_28px_rgba(166,28,38,0.42)]"
          >
            <span>Resolve Night {game.round} &amp; Break Dawn</span>
            <ArrowRight className="w-4 h-4 text-[#F4D594]" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
