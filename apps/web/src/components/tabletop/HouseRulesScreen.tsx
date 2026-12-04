'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FolderOpen,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  evaluateCoordinationConstraints,
  evaluateLineupBalance,
  getRoleDef,
  VIBE_POOLS,
  type DoctorSelfProtectCap,
  type JesterMode,
  type RoleId,
  type SyndicateCoordinationTier,
  type TieVoteRule,
} from '@velvet/engine';
import { useVelvetStore, type WorkspaceStep } from '@/lib/store';
import {
  deleteCloudRulePreset,
  fetchCloudRulePresets,
  loadLocalRulePresets,
  mergeCloudAndLocalRulePresets,
  normalizePresetName,
  saveLocalRulePresets,
  upsertCloudRulePreset,
  type SavedRulePreset,
} from '@/lib/rulePresetsSync';
import type { HostAuthState } from '@/lib/useHostAuth';
import { parlorAudio } from '@/lib/parlorAudio';

interface HouseRulesScreenProps {
  auth: HostAuthState;
  openAuthModal: () => void;
  onSelectStep: (step: WorkspaceStep) => void;
}

const COORDINATION_TIERS: ReadonlyArray<{
  id: SyndicateCoordinationTier;
  label: string;
  shortDesc: string;
}> = [
  {
    id: 'blind',
    label: 'Blind Cell',
    shortDesc: 'Syndicate allies do not know each other; friendly fire possible.',
  },
  {
    id: 'acquainted',
    label: 'Acquainted',
    shortDesc: 'Allies recognize each other Night 1, then wake alone.',
  },
  {
    id: 'full_syndicate',
    label: 'Shared Channel',
    shortDesc: 'Syndicate wakes together to coordinate kills and support.',
  },
];

const SELF_PROTECT_OPTIONS: ReadonlyArray<{ value: DoctorSelfProtectCap; label: string }> = [
  { value: 0, label: 'None (0)' },
  { value: 1, label: 'Once (1)' },
  { value: -1, label: 'Unlimited' },
];

const TIE_VOTE_OPTIONS: ReadonlyArray<{ value: TieVoteRule; label: string }> = [
  { value: 'no_elimination', label: 'No Elim' },
  { value: 'runoff', label: 'Runoff' },
  { value: 'moderator_decides', label: 'Host Decides' },
  { value: 'random', label: 'Random' },
];

const JESTER_MODE_OPTIONS: ReadonlyArray<{ value: JesterMode; label: string }> = [
  { value: 'haunt_and_continue', label: 'Haunt & Continue' },
  { value: 'instant_end', label: 'Instant End' },
];

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function RuleSwitchRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="py-4 flex items-center justify-between gap-4">
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium text-[#F0ECE4]">{label}</p>
        <p className="text-xs leading-relaxed text-[#98938B]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => {
          parlorAudio.playFoley('paper');
          onToggle();
        }}
        className={`shrink-0 min-h-[40px] min-w-[78px] px-3 py-1.5 rounded-[2px] border font-mono text-xs uppercase tracking-[0.12em] transition-colors cursor-pointer whitespace-nowrap ${
          checked
            ? 'border-[#D4B47C] bg-[#D4B47C] text-[#070708] font-semibold'
            : 'border-[#F0ECE4]/18 bg-[#070708] text-[#98938B] hover:border-[#F0ECE4]/40 hover:text-[#F0ECE4]'
        }`}
      >
        {checked ? 'On' : 'Off'}
      </button>
    </div>
  );
}

function StepperRow({
  label,
  description,
  valueLabel,
  onDecrement,
  onIncrement,
  disableDec,
  disableInc,
}: {
  label: string;
  description: string;
  valueLabel: string;
  onDecrement: () => void;
  onIncrement: () => void;
  disableDec: boolean;
  disableInc: boolean;
}) {
  return (
    <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium text-[#F0ECE4]">{label}</p>
        <p className="text-xs leading-relaxed text-[#98938B]">{description}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            parlorAudio.playFoley('paper');
            onDecrement();
          }}
          disabled={disableDec}
          aria-label={`Decrease ${label}`}
          className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/18 hover:border-[#D4B47C] text-[#E4DFD6] transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <span className="min-w-[60px] text-center font-mono text-sm text-[#D4B47C] tabular-nums">
          {valueLabel}
        </span>
        <button
          type="button"
          onClick={() => {
            parlorAudio.playFoley('paper');
            onIncrement();
          }}
          disabled={disableInc}
          aria-label={`Increase ${label}`}
          className="w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/18 hover:border-[#D4B47C] text-[#E4DFD6] transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function HouseRulesScreen({
  auth,
  openAuthModal,
  onSelectStep,
}: HouseRulesScreenProps) {
  const playerNames = useVelvetStore((s) => s.playerNames);
  const customRoles = useVelvetStore((s) => s.customRoles);
  const selectedVibe = useVelvetStore((s) => s.selectedVibe);
  const settings = useVelvetStore((s) => s.settings);
  const updateSettings = useVelvetStore((s) => s.updateSettings);
  const resetSettings = useVelvetStore((s) => s.resetSettings);
  const startNewGame = useVelvetStore((s) => s.startNewGame);

  const [mounted, setMounted] = useState(false);
  const [presets, setPresets] = useState<SavedRulePreset[]>([]);
  const [presetName, setPresetName] = useState('');
  const [savingPreset, setSavingPreset] = useState(false);
  const [syncingPresets, setSyncingPresets] = useState(false);
  const [presetNotice, setPresetNotice] = useState<{
    tone: 'success' | 'warn';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setMounted(true);
    setPresets(loadLocalRulePresets());
  }, []);

  // Merge cloud rule presets when signed in
  useEffect(() => {
    if (!mounted || !auth.user) return;
    let cancelled = false;
    const sync = async () => {
      setSyncingPresets(true);
      const res = await fetchCloudRulePresets();
      if (!cancelled && res.signedIn && !res.error) {
        const merged = mergeCloudAndLocalRulePresets(
          res.presets,
          loadLocalRulePresets()
        );
        setPresets(merged);
        saveLocalRulePresets(merged);
      }
      if (!cancelled) setSyncingPresets(false);
    };
    void sync();
    return () => {
      cancelled = true;
    };
  }, [mounted, auth.user]);

  const activeRoles = mounted ? customRoles : [];
  const seatCount = mounted ? playerNames.length : 0;

  const coord = useMemo(
    () => evaluateCoordinationConstraints(activeRoles, settings),
    [activeRoles, settings]
  );

  const balance = useMemo(
    () =>
      activeRoles.length > 0
        ? evaluateLineupBalance(activeRoles, settings)
        : null,
    [activeRoles, settings]
  );

  const handleSetGlobalTier = (tier: SyndicateCoordinationTier) => {
    parlorAudio.playFoley('brass');
    updateSettings((prev) => ({
      ...prev,
      syndicateProtocol: {
        ...prev.syndicateProtocol,
        coordinationTier: tier,
      },
    }));
  };

  const handleSetPerRoleTier = (
    roleId: RoleId,
    tier: SyndicateCoordinationTier | 'auto'
  ) => {
    parlorAudio.playFoley('paper');
    updateSettings((prev) => {
      const nextOverrides = { ...prev.syndicateProtocol.roleCoordinationOverrides };
      if (tier === 'auto') {
        delete nextOverrides[roleId];
      } else {
        nextOverrides[roleId] = tier;
      }
      return {
        ...prev,
        syndicateProtocol: {
          ...prev.syndicateProtocol,
          roleCoordinationOverrides: nextOverrides,
        },
      };
    });
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizePresetName(presetName);
    if (!clean) {
      setPresetNotice({ tone: 'warn', text: 'Enter a name for this rule preset.' });
      return;
    }

    setSavingPreset(true);
    setPresetNotice(null);
    parlorAudio.playFoley('brass');

    const localEntry: SavedRulePreset = {
      id: `preset-${Date.now()}`,
      name: clean,
      settings: structuredClone(settings),
      createdAt: new Date().toISOString(),
    };

    const nextLocal = [
      localEntry,
      ...presets.filter(
        (p) => normalizePresetName(p.name).toLowerCase() !== clean.toLowerCase()
      ),
    ];
    setPresets(nextLocal);
    saveLocalRulePresets(nextLocal);

    if (auth.user) {
      const cloudRes = await upsertCloudRulePreset(clean, settings);
      if (cloudRes.error) {
        setPresetNotice({
          tone: 'warn',
          text: `Saved "${clean}" locally. Cloud sync will retry when online.`,
        });
      } else if (cloudRes.saved) {
        const synced = [
          cloudRes.saved,
          ...nextLocal.filter(
            (p) =>
              normalizePresetName(p.name).toLowerCase() !== clean.toLowerCase()
          ),
        ];
        setPresets(synced);
        saveLocalRulePresets(synced);
        setPresetNotice({
          tone: 'success',
          text:
            cloudRes.status === 'updated'
              ? `Updated "${clean}" locally and in cloud.`
              : `Saved "${clean}" locally and in cloud.`,
        });
      }
    } else {
      setPresetNotice({
        tone: 'success',
        text: `Saved "${clean}" on this device.`,
      });
    }

    setPresetName('');
    setSavingPreset(false);
  };

  const handleLoadPreset = (preset: SavedRulePreset) => {
    parlorAudio.playFoley('brass');
    updateSettings(() => structuredClone(preset.settings));
    setPresetNotice({
      tone: 'success',
      text: `Applied preset "${preset.name}".`,
    });
  };

  const handleDeletePreset = async (preset: SavedRulePreset) => {
    parlorAudio.playFoley('paper');
    const next = presets.filter((p) => p.id !== preset.id);
    setPresets(next);
    saveLocalRulePresets(next);
    if (auth.user) {
      await deleteCloudRulePreset(preset.id);
    }
    setPresetNotice({ tone: 'success', text: `Deleted preset "${preset.name}".` });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Masthead */}
      <div className="pb-6 border-b border-[#F0ECE4]/12 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#98938B] tabular-nums">
            <span>Step 2 · House Rules</span>
            <span aria-hidden="true">·</span>
            <span>{seatCount} Seated Guests</span>
            <span aria-hidden="true">·</span>
            <span>{VIBE_POOLS[selectedVibe].label}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#F0ECE4] [text-wrap:balance]">
            House Protocol &amp; Match Rules
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {confirmReset ? (
            <>
              <button
                type="button"
                onClick={() => {
                  parlorAudio.playFoley('paper');
                  resetSettings();
                  setConfirmReset(false);
                  setPresetNotice({ tone: 'success', text: 'Restored official House Defaults.' });
                }}
                className="min-h-[40px] px-4 py-2 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-xs font-semibold text-[#F0ECE4] cursor-pointer whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3.5 py-2 rounded-[2px] border border-[#F0ECE4]/18 text-xs text-[#A8A39B] hover:text-[#F0ECE4] cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-4 py-2 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/60 text-xs font-medium text-[#CFC8BC] hover:text-[#F0ECE4] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary Asymmetric 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (7 cols): 3 Grouped Rule Panels */}
        <div className="lg:col-span-7 space-y-6">
          {/* 01. Syndicate Protocol */}
          <section
            aria-labelledby="rules-syndicate-heading"
            className="bg-[#0F0F11] border border-[#F0ECE4]/12 p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                01. Syndicate Protocol
              </p>
              <h2
                id="rules-syndicate-heading"
                className="font-display text-2xl text-[#F0ECE4]"
              >
                Coordination &amp; Night Operations
              </h2>
            </div>

            {/* Global Coordination Tier */}
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#CFC8BC]">
                Syndicate Coordination Tier
              </p>
              <div
                role="radiogroup"
                aria-label="Syndicate coordination tier"
                className="grid grid-cols-1 sm:grid-cols-3 border border-[#F0ECE4]/14 divide-y sm:divide-y-0 sm:divide-x divide-[#F0ECE4]/14 bg-[#070708]"
              >
                {COORDINATION_TIERS.map((tier) => {
                  const status = coord.tiers[tier.id];
                  const selected = settings.syndicateProtocol.coordinationTier === tier.id;
                  const disabled = !status.allowed;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={disabled}
                      onClick={() => handleSetGlobalTier(tier.id)}
                      className={`p-3.5 text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        selected
                          ? 'bg-[#1A171C] text-[#F0ECE4]'
                          : 'text-[#A8A39B] hover:bg-[#121115] hover:text-[#F0ECE4]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-medium ${
                            selected ? 'text-[#D4B47C]' : 'text-[#F0ECE4]'
                          }`}
                        >
                          {tier.label}
                        </span>
                        {disabled && (
                          <Lock className="w-3.5 h-3.5 text-[#98938B]" aria-hidden="true" />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#98938B]">
                        {tier.shortDesc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {coord.tiers.blind.reasons.length > 0 && !coord.tiers.blind.allowed && (
                <p className="text-xs leading-relaxed text-[#98938B]">
                  Blind Cell locked for current cast: {coord.tiers.blind.reasons[0]}
                </p>
              )}
            </div>

            {/* Per-Role Hybrid Overrides (when 2+ Syndicate roles are in cast) */}
            {coord.perRole.length >= 2 && (
              <div className="pt-2 border-t border-[#F0ECE4]/10 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-medium text-[#CFC8BC]">
                    Per-Role Hybrid Overrides (Active Cast)
                  </p>
                  <span className="font-mono text-[11px] text-[#98938B]">
                    Optional
                  </span>
                </div>
                <div className="divide-y divide-[#F0ECE4]/10 border border-[#F0ECE4]/12 bg-[#0B0B0D]">
                  {coord.perRole.map((entry) => {
                    const def = getRoleDef(entry.roleId);
                    const explicit =
                      settings.syndicateProtocol.roleCoordinationOverrides[entry.roleId];
                    return (
                      <div
                        key={entry.roleId}
                        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#F0ECE4]">
                            {def.name}
                          </p>
                          {entry.lockReason && (
                            <p className="text-[11px] text-[#8E8A84] leading-snug mt-0.5">
                              {entry.lockReason}
                            </p>
                          )}
                        </div>
                        <div className="inline-flex items-center border border-[#F0ECE4]/14 bg-[#070708] shrink-0">
                          {(['blind', 'acquainted', 'full_syndicate'] as const).map(
                            (t) => {
                              const allowed = entry.allowedTiers.includes(t);
                              const active = entry.effectiveTier === t;
                              const label =
                                t === 'blind'
                                  ? 'Blind'
                                  : t === 'acquainted'
                                  ? 'Acq.'
                                  : 'Shared';
                              return (
                                <button
                                  key={t}
                                  type="button"
                                  disabled={!allowed}
                                  onClick={() =>
                                    handleSetPerRoleTier(
                                      entry.roleId,
                                      explicit === t ? 'auto' : t
                                    )
                                  }
                                  className={`min-h-[34px] px-2.5 py-1 text-[11px] font-mono transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed ${
                                    active
                                      ? 'bg-[#D4B47C] text-[#070708] font-semibold'
                                      : 'text-[#98938B] hover:text-[#F0ECE4]'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="divide-y divide-[#F0ECE4]/10 border-t border-[#F0ECE4]/10">
              <StepperRow
                label="Factional Kills per Night"
                description="Number of nightly elimination contracts the Syndicate executes."
                valueLabel={String(settings.syndicateProtocol.factionalKillsPerNight)}
                disableDec={settings.syndicateProtocol.factionalKillsPerNight <= 1}
                disableInc={settings.syndicateProtocol.factionalKillsPerNight >= 2}
                onDecrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    syndicateProtocol: {
                      ...prev.syndicateProtocol,
                      factionalKillsPerNight: Math.max(
                        1,
                        prev.syndicateProtocol.factionalKillsPerNight - 1
                      ),
                    },
                  }))
                }
                onIncrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    syndicateProtocol: {
                      ...prev.syndicateProtocol,
                      factionalKillsPerNight: Math.min(
                        2,
                        prev.syndicateProtocol.factionalKillsPerNight + 1
                      ),
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Capo Promotion"
                description="Promote a Syndicate support role to Mafioso if all Syndicate killers fall."
                checked={settings.syndicateProtocol.capoPromotion}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    syndicateProtocol: {
                      ...prev.syndicateProtocol,
                      capoPromotion: !prev.syndicateProtocol.capoPromotion,
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Godfather Appears Innocent"
                description="Godfather registers as Innocent / Not Suspicious to Detective and Sheriff."
                checked={settings.syndicateProtocol.godfatherAppearsInnocent}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    syndicateProtocol: {
                      ...prev.syndicateProtocol,
                      godfatherAppearsInnocent:
                        !prev.syndicateProtocol.godfatherAppearsInnocent,
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Final Contract Endgame"
                description="When the last Syndicate member is caught, give them one final guess to identify a key Town role and steal victory."
                checked={settings.syndicateProtocol.finalContractEndgame}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    syndicateProtocol: {
                      ...prev.syndicateProtocol,
                      finalContractEndgame:
                        !prev.syndicateProtocol.finalContractEndgame,
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Sleeper Agent Can Awaken"
                description="Sleeper joins the known Syndicate roster upon guessing a real Syndicate ally at night."
                checked={settings.syndicateProtocol.sleeperCanAwaken}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    syndicateProtocol: {
                      ...prev.syndicateProtocol,
                      sleeperCanAwaken: !prev.syndicateProtocol.sleeperCanAwaken,
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Allow Syndicate Friendly Fire"
                description="Permit Syndicate members to target known teammates (for advanced bussing plays)."
                checked={settings.syndicateProtocol.allowSyndicateFriendlyFire}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    syndicateProtocol: {
                      ...prev.syndicateProtocol,
                      allowSyndicateFriendlyFire:
                        !prev.syndicateProtocol.allowSyndicateFriendlyFire,
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Chaos Override: Unlock Coordination Locks"
                description="Allow Blind Cell even with role combinations that normally require Acquainted or Shared Channel."
                checked={settings.syndicateProtocol.overrideCoordinationLocks}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    syndicateProtocol: {
                      ...prev.syndicateProtocol,
                      overrideCoordinationLocks:
                        !prev.syndicateProtocol.overrideCoordinationLocks,
                    },
                  }))
                }
              />
            </div>
          </section>

          {/* 02. Protection & Combat */}
          <section
            aria-labelledby="rules-combat-heading"
            className="bg-[#0F0F11] border border-[#F0ECE4]/12 p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                02. Protection &amp; Combat
              </p>
              <h2
                id="rules-combat-heading"
                className="font-display text-2xl text-[#F0ECE4]"
              >
                Heals, Guards &amp; Vigilante Firepower
              </h2>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#CFC8BC]">
                Doctor Self-Protection Cap
              </p>
              <div
                role="radiogroup"
                aria-label="Doctor self-protection cap"
                className="grid grid-cols-3 border border-[#F0ECE4]/14 divide-x divide-[#F0ECE4]/14 bg-[#070708]"
              >
                {SELF_PROTECT_OPTIONS.map((opt) => {
                  const active =
                    settings.protectionAndCombat.doctorSelfProtectCap === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        updateSettings((prev) => ({
                          ...prev,
                          protectionAndCombat: {
                            ...prev.protectionAndCombat,
                            doctorSelfProtectCap: opt.value,
                          },
                        }));
                      }}
                      className={`min-h-[42px] px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#D4B47C] text-[#070708] font-semibold'
                          : 'text-[#A8A39B] hover:text-[#F0ECE4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-[#F0ECE4]/10 border-t border-[#F0ECE4]/10">
              <RuleSwitchRow
                label="Ban Consecutive Doctor Targets"
                description="Doctor cannot protect the same guest two nights in a row."
                checked={settings.protectionAndCombat.doctorConsecutiveTargetBanned}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    protectionAndCombat: {
                      ...prev.protectionAndCombat,
                      doctorConsecutiveTargetBanned:
                        !prev.protectionAndCombat.doctorConsecutiveTargetBanned,
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Dawn Save Feedback"
                description="Announce when a midnight attack was thwarted by protection."
                checked={settings.protectionAndCombat.saveFeedback}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    protectionAndCombat: {
                      ...prev.protectionAndCombat,
                      saveFeedback: !prev.protectionAndCombat.saveFeedback,
                    },
                  }))
                }
              />

              <StepperRow
                label="Vigilante Bullets"
                description="Total midnight shots available to a Vigilante."
                valueLabel={String(settings.protectionAndCombat.vigilanteBullets)}
                disableDec={settings.protectionAndCombat.vigilanteBullets <= 1}
                disableInc={settings.protectionAndCombat.vigilanteBullets >= 3}
                onDecrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    protectionAndCombat: {
                      ...prev.protectionAndCombat,
                      vigilanteBullets: Math.max(
                        1,
                        prev.protectionAndCombat.vigilanteBullets - 1
                      ),
                    },
                  }))
                }
                onIncrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    protectionAndCombat: {
                      ...prev.protectionAndCombat,
                      vigilanteBullets: Math.min(
                        3,
                        prev.protectionAndCombat.vigilanteBullets + 1
                      ),
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Vigilante Guilt Penalty"
                description="If the Vigilante eliminates a loyal Town guest, they forfeit their life the following night."
                checked={settings.protectionAndCombat.vigilanteDieOfGuilt}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    protectionAndCombat: {
                      ...prev.protectionAndCombat,
                      vigilanteDieOfGuilt:
                        !prev.protectionAndCombat.vigilanteDieOfGuilt,
                    },
                  }))
                }
              />

              <StepperRow
                label="Veteran Alerts"
                description="Total high-alert nights available to a Veteran."
                valueLabel={String(settings.protectionAndCombat.veteranAlerts)}
                disableDec={settings.protectionAndCombat.veteranAlerts <= 1}
                disableInc={settings.protectionAndCombat.veteranAlerts >= 4}
                onDecrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    protectionAndCombat: {
                      ...prev.protectionAndCombat,
                      veteranAlerts: Math.max(
                        1,
                        prev.protectionAndCombat.veteranAlerts - 1
                      ),
                    },
                  }))
                }
                onIncrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    protectionAndCombat: {
                      ...prev.protectionAndCombat,
                      veteranAlerts: Math.min(
                        4,
                        prev.protectionAndCombat.veteranAlerts + 1
                      ),
                    },
                  }))
                }
              />
            </div>
          </section>

          {/* 03. Day Voting, Jester & Timers */}
          <section
            aria-labelledby="rules-day-heading"
            className="bg-[#0F0F11] border border-[#F0ECE4]/12 p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                03. Day Voting &amp; Win Conditions
              </p>
              <h2
                id="rules-day-heading"
                className="font-display text-2xl text-[#F0ECE4]"
              >
                Tribunal, Tie Rules &amp; Timers
              </h2>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#CFC8BC]">Tie Vote Resolution</p>
              <div
                role="radiogroup"
                aria-label="Tie vote resolution"
                className="grid grid-cols-2 sm:grid-cols-4 border border-[#F0ECE4]/14 divide-x divide-y sm:divide-y-0 divide-[#F0ECE4]/14 bg-[#070708]"
              >
                {TIE_VOTE_OPTIONS.map((opt) => {
                  const active = settings.dayVotingAndWin.tieVoteRule === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        updateSettings((prev) => ({
                          ...prev,
                          dayVotingAndWin: {
                            ...prev.dayVotingAndWin,
                            tieVoteRule: opt.value,
                          },
                        }));
                      }}
                      className={`min-h-[42px] px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#D4B47C] text-[#070708] font-semibold'
                          : 'text-[#A8A39B] hover:text-[#F0ECE4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#CFC8BC]">Jester Win Behavior</p>
              <div
                role="radiogroup"
                aria-label="Jester win behavior"
                className="grid grid-cols-2 border border-[#F0ECE4]/14 divide-x divide-[#F0ECE4]/14 bg-[#070708]"
              >
                {JESTER_MODE_OPTIONS.map((opt) => {
                  const active = settings.dayVotingAndWin.jesterMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        parlorAudio.playFoley('paper');
                        updateSettings((prev) => ({
                          ...prev,
                          dayVotingAndWin: {
                            ...prev.dayVotingAndWin,
                            jesterMode: opt.value,
                          },
                        }));
                      }}
                      className={`min-h-[42px] px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#D4B47C] text-[#070708] font-semibold'
                          : 'text-[#A8A39B] hover:text-[#F0ECE4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-[#F0ECE4]/10 border-t border-[#F0ECE4]/10">
              <RuleSwitchRow
                label="Ghost Ballots"
                description="Eliminated guests retain one final Ghost Vote to cast in a crucial tribunal."
                checked={settings.dayVotingAndWin.ghostBallots}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      ghostBallots: !prev.dayVotingAndWin.ghostBallots,
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Reveal Role on Death"
                description="Publish an eliminated guest's role in the Midnight Gazette (unless scrubbed by Janitor)."
                checked={settings.dayVotingAndWin.revealRoleOnDeath}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      revealRoleOnDeath: !prev.dayVotingAndWin.revealRoleOnDeath,
                    },
                  }))
                }
              />

              <RuleSwitchRow
                label="Jester Blocks Town Win"
                description="Prevent a standard Town victory if an executed Jester won earlier in the match."
                checked={settings.dayVotingAndWin.jesterBlocksTownWin}
                onToggle={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      jesterBlocksTownWin:
                        !prev.dayVotingAndWin.jesterBlocksTownWin,
                    },
                  }))
                }
              />

              <StepperRow
                label="Day Discussion Timer"
                description="Open floor debate before nominations close."
                valueLabel={formatDuration(settings.dayVotingAndWin.discussionSeconds)}
                disableDec={settings.dayVotingAndWin.discussionSeconds <= 60}
                disableInc={settings.dayVotingAndWin.discussionSeconds >= 420}
                onDecrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      discussionSeconds: Math.max(
                        60,
                        prev.dayVotingAndWin.discussionSeconds - 30
                      ),
                    },
                  }))
                }
                onIncrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      discussionSeconds: Math.min(
                        420,
                        prev.dayVotingAndWin.discussionSeconds + 30
                      ),
                    },
                  }))
                }
              />

              <StepperRow
                label="Trial Defense Timer"
                description="Time granted to an accused guest to present their alibi."
                valueLabel={formatDuration(settings.dayVotingAndWin.trialDefenseSeconds)}
                disableDec={settings.dayVotingAndWin.trialDefenseSeconds <= 15}
                disableInc={settings.dayVotingAndWin.trialDefenseSeconds >= 120}
                onDecrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      trialDefenseSeconds: Math.max(
                        15,
                        prev.dayVotingAndWin.trialDefenseSeconds - 15
                      ),
                    },
                  }))
                }
                onIncrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      trialDefenseSeconds: Math.min(
                        120,
                        prev.dayVotingAndWin.trialDefenseSeconds + 15
                      ),
                    },
                  }))
                }
              />

              <StepperRow
                label="Ballot Voting Timer"
                description="Window for casting Guilty, Innocent, or Abstain votes."
                valueLabel={formatDuration(settings.dayVotingAndWin.votingSeconds)}
                disableDec={settings.dayVotingAndWin.votingSeconds <= 15}
                disableInc={settings.dayVotingAndWin.votingSeconds >= 120}
                onDecrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      votingSeconds: Math.max(
                        15,
                        prev.dayVotingAndWin.votingSeconds - 15
                      ),
                    },
                  }))
                }
                onIncrement={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    dayVotingAndWin: {
                      ...prev.dayVotingAndWin,
                      votingSeconds: Math.min(
                        120,
                        prev.dayVotingAndWin.votingSeconds + 15
                      ),
                    },
                  }))
                }
              />
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Live Coordination Impact, Saved Presets & Deal Readiness */}
        <aside aria-label="Rule presets and launch summary" className="lg:col-span-5 space-y-6">
          {/* Live Rules & Balance Impact */}
          <section className="bg-[#0F0F11] border border-[#F0ECE4]/12 p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                Live Match Impact
              </p>
              <h2 className="font-display text-xl text-[#F0ECE4]">
                Coordination &amp; Odds
              </h2>
            </div>

            {balance ? (
              <div className="space-y-2.5">
                <div className="h-2 w-full flex overflow-hidden bg-[#070708] border border-[#F0ECE4]/14">
                  <div
                    style={{ width: `${balance.townPct}%` }}
                    className="h-full bg-[#4F79A8] transition-all duration-300"
                  />
                  <div
                    style={{ width: `${balance.syndicatePct}%` }}
                    className="h-full bg-[#A61C26] transition-all duration-300"
                  />
                  {balance.neutralPct > 0 && (
                    <div
                      style={{ width: `${balance.neutralPct}%` }}
                      className="h-full bg-[#D4B47C] transition-all duration-300"
                    />
                  )}
                </div>
                <p className="font-mono text-[11px] text-[#98938B] tabular-nums">
                  Town {balance.townPct}% · Syndicate {balance.syndicatePct}%
                  {balance.neutralPct > 0 ? ` · Neutral ${balance.neutralPct}%` : ''}
                  {coord.friendlyFireRiskPct > 0
                    ? ` · Friendly-fire ~${coord.friendlyFireRiskPct}%/night`
                    : ''}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#98938B]">
                Compose a script in Step 2 to see live balance projections update as you adjust rules.
              </p>
            )}

            <p className="text-xs leading-relaxed text-[#CFC8BC]">{coord.summary}</p>
          </section>

          {/* Saved Rule Presets Vault */}
          <section className="bg-[#0F0F11] border border-[#F0ECE4]/12">
            <div className="p-5 sm:p-6 border-b border-[#F0ECE4]/12 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                    Rule Presets
                  </p>
                  <h2 className="font-display text-xl text-[#F0ECE4]">
                    Saved House Protocols
                  </h2>
                </div>
                {auth.user && (
                  <button
                    type="button"
                    disabled={syncingPresets}
                    onClick={async () => {
                      parlorAudio.playFoley('paper');
                      setSyncingPresets(true);
                      const res = await fetchCloudRulePresets();
                      if (res.signedIn && !res.error) {
                        const merged = mergeCloudAndLocalRulePresets(
                          res.presets,
                          loadLocalRulePresets()
                        );
                        setPresets(merged);
                        saveLocalRulePresets(merged);
                      }
                      setSyncingPresets(false);
                    }}
                    aria-label="Refresh cloud rule presets"
                    className="w-9 h-9 inline-flex items-center justify-center border border-[#F0ECE4]/16 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#D4B47C] cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncingPresets ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#98938B]">
                <span>
                  {auth.user
                    ? syncingPresets
                      ? 'Syncing cloud presets...'
                      : `Synced to ${auth.displayName}`
                    : 'Saved locally on this device'}
                </span>
                {!auth.user && (
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="text-[#D4B47C] hover:text-[#F0ECE4] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Sign in to sync
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSavePreset}
                suppressHydrationWarning
                className="flex items-stretch gap-2"
              >
                <label htmlFor="save-rule-preset-name" className="sr-only">
                  Rule preset name
                </label>
                <input
                  id="save-rule-preset-name"
                  type="text"
                  value={presetName}
                  suppressHydrationWarning
                  onChange={(e) => {
                    setPresetName(e.target.value);
                    if (presetNotice) setPresetNotice(null);
                  }}
                  placeholder="Preset name (e.g. Fast Friday)"
                  maxLength={40}
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] text-sm text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none"
                />
                <button
                  type="submit"
                  suppressHydrationWarning
                  disabled={savingPreset || !presetName.trim()}
                  className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D4B47C]/60 hover:bg-[#D4B47C] text-xs font-semibold text-[#F0ECE4] hover:text-[#070708] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savingPreset ? 'Saving...' : 'Save'}</span>
                </button>
              </form>

              {presetNotice && (
                <p
                  role="status"
                  className={`text-xs ${
                    presetNotice.tone === 'success'
                      ? 'text-[#D4B47C]'
                      : 'text-[#E87C82]'
                  }`}
                >
                  {presetNotice.text}
                </p>
              )}
            </div>

            {presets.length === 0 ? (
              <div className="px-5 sm:px-6 py-8 text-center space-y-1.5">
                <FolderOpen className="w-5 h-5 mx-auto text-[#7E7971]" aria-hidden="true" />
                <p className="text-sm text-[#CFC8BC]">No saved rule presets</p>
                <p className="text-xs text-[#8E8A84]">
                  Save your favorite timer and combat tweaks for instant reuse.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#F0ECE4]/10 max-h-[260px] overflow-y-auto">
                {presets.map((preset) => (
                  <li
                    key={preset.id}
                    className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-[#151418] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F0ECE4] truncate">
                        {preset.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#98938B] tabular-nums">
                        {preset.settings.syndicateProtocol.coordinationTier.replace('_', ' ')} ·{' '}
                        {formatDuration(preset.settings.dayVotingAndWin.discussionSeconds)} debate
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadPreset(preset)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-[2px] border border-[#D4B47C]/50 hover:bg-[#D4B47C] text-xs font-medium text-[#F0ECE4] hover:text-[#070708] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeletePreset(preset)}
                        aria-label={`Delete preset ${preset.name}`}
                        className="w-9 h-9 inline-flex items-center justify-center border border-[#F0ECE4]/14 hover:border-[#E87C82]/60 text-[#8E8A84] hover:text-[#E87C82] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Ready to Deal / Step 3 Handoff Card */}
          <section className="bg-[#0F0F11] border border-[#D4B47C]/35 p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4B47C]">
                Ready to Deal
              </p>
              <h2 className="font-display text-xl text-[#F0ECE4]">
                Enter the Tabletop Grimoire
              </h2>
              <p className="text-xs leading-relaxed text-[#98938B]">
                Your seated roster, composed role deck, and House Rules are locked in and persisted automatically.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={seatCount < 4}
                onClick={() => {
                  parlorAudio.playFoley('wax');
                  startNewGame();
                }}
                className="w-full min-h-[46px] px-5 py-3 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none"
              >
                <span>Deal Roles &amp; Enter Grimoire</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  parlorAudio.playFoley('paper');
                  onSelectStep('composer');
                }}
                className="w-full min-h-[42px] px-4 py-2 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/60 text-xs font-medium text-[#CFC8BC] hover:text-[#F0ECE4] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to Script Composer</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
