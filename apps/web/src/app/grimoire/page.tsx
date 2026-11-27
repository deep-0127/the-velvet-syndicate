'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useVelvetStore, type WorkspaceStep } from '@/lib/store';
import { claimTabletopHandoff } from '@/lib/tabletopSync';
import { LobbyStep } from '@/components/LobbyStep';
import { ScriptComposerStep } from '@/components/ScriptComposerStep';
import { RulesAccordionStep } from '@/components/RulesAccordionStep';
import { LiveGrimoireStep } from '@/components/LiveGrimoireStep';
import { RoleCodexModal } from '@/components/RoleCodexModal';
import { IssueReporterModal } from '@/components/IssueReporterModal';
import { MatchHistoryModal } from '@/components/MatchHistoryModal';
import { BookOpen, Dices, Flag, Flame, History, SlidersHorizontal, Users } from 'lucide-react';

const STEPS: Array<{ id: WorkspaceStep; label: string; short: string; icon: typeof Users }> = [
  { id: 'lobby', label: '1. Lobby & Roster', short: 'Roster', icon: Users },
  { id: 'composer', label: '2. Script Composer', short: 'Script', icon: Dices },
  { id: 'rules', label: '3. Rules Accordion', short: 'Rules', icon: SlidersHorizontal },
  { id: 'grimoire', label: '4. Live Grimoire', short: 'Grimoire', icon: Flame },
];

export default function GrimoireWorkspacePage() {
  const {
    activeStep,
    setActiveStep,
    codexRoleId,
    openCodex,
    issueModalOpen,
    setIssueModalOpen,
    consoleErrors,
    pushConsoleError,
    game,
    restoreTransferredGame,
  } = useVelvetStore();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [handoffBanner, setHandoffBanner] = useState<string | null>(null);

  useEffect(() => {
    const onError = (e: ErrorEvent) => pushConsoleError(e.message);
    window.addEventListener('error', onError);
    return () => window.removeEventListener('error', onError);
  }, [pushConsoleError]);

  // Automatic Mode A device-to-device handoff when opening /grimoire?handoff=XXXX
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('handoff')?.trim().toUpperCase();
    if (!code || code.length !== 4) return;

    claimTabletopHandoff(code)
      .then(({ hostName, state }) => {
        restoreTransferredGame(state, hostName);
        setHandoffBanner(`Loaded Round ${state.round} from transfer code ${code}.`);
        window.history.replaceState({}, '', '/grimoire');
      })
      .catch((err) => {
        setHandoffBanner(err instanceof Error ? err.message : 'Transfer code expired or invalid.');
      });
  }, [restoreTransferredGame]);

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-8">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0E0D0B]/90 backdrop-blur-md border-b velvet-hairline">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex flex-col">
            <span className="text-[9px] uppercase tracking-[0.28em] text-[#A88B64]">
              EST. AFTER DARK
            </span>
            <span className="font-display text-sm sm:text-base tracking-[0.18em] text-[#E0C097]">
              THE VELVET SYNDICATE
            </span>
          </Link>

          {/* Desktop 4-Step Stepper */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Workspace Steps">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const active = activeStep === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveStep(s.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs tracking-wider transition ${
                    active
                      ? 'bg-[#E0C097]/15 border border-[#E0C097]/45 text-[#E0C097]'
                      : 'text-[#A88B64] hover:text-[#E0C097] hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utilities: Match History + Role Codex + Universal Issue Reporter (⚑) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097]"
              title="Recent Match History (72h)"
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">History</span>
            </button>
            <button
              type="button"
              onClick={() => openCodex('detective')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097]"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Codex</span>
            </button>
            <button
              type="button"
              onClick={() => setIssueModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097]"
              title="Report an Issue (Spoiler-Safe)"
              aria-label="Report an Issue"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Active Workspace Step */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-4">
        {handoffBanner && (
          <div className="px-4 py-2.5 rounded-lg bg-[#2D6A4F]/20 border border-[#2D6A4F]/50 text-xs text-[#86D3AE] flex items-center justify-between">
            <span>{handoffBanner}</span>
            <button
              type="button"
              onClick={() => setHandoffBanner(null)}
              className="text-[11px] underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeStep === 'lobby' && <LobbyStep />}
        {activeStep === 'composer' && <ScriptComposerStep />}
        {activeStep === 'rules' && <RulesAccordionStep />}
        {activeStep === 'grimoire' && <LiveGrimoireStep />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#141210]/95 backdrop-blur-md border-t velvet-hairline grid grid-cols-4"
        aria-label="Mobile Workspace Navigation"
      >
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = activeStep === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveStep(s.id)}
              className={`flex flex-col items-center justify-center py-2.5 gap-1 text-[10px] uppercase tracking-wider ${
                active ? 'text-[#E0C097] bg-[#E0C097]/10' : 'text-[#A88B64]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{s.short}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <MatchHistoryModal open={historyOpen} onClose={() => setHistoryOpen(false)} />
      <RoleCodexModal
        roleId={codexRoleId}
        onSelectRole={(id) => openCodex(id)}
        onClose={() => openCodex(null)}
      />
      <IssueReporterModal
        open={issueModalOpen}
        onClose={() => setIssueModalOpen(false)}
        phase={game ? `${game.phase}_r${game.round}` : activeStep}
        consoleErrors={consoleErrors}
      />
    </div>
  );
}
