'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, User, X } from 'lucide-react';
import type { WorkspaceStep } from '@/lib/store';
import { useHostAuth, type HostAuthState } from '@/lib/useHostAuth';
import { parlorAudio } from '@/lib/parlorAudio';
import { HostAuthModal } from './HostAuthModal';

export interface WorkspaceStepMeta {
  id: WorkspaceStep;
  label: string;
  available: boolean;
  milestoneLabel: string;
}

export const TABLETOP_STEPS: WorkspaceStepMeta[] = [
  { id: 'lobby', label: 'Lobby', available: true, milestoneLabel: 'Step 1' },
  { id: 'composer', label: 'Script', available: true, milestoneLabel: 'Step 2' },
  { id: 'rules', label: 'Rules', available: true, milestoneLabel: 'Step 2' },
  { id: 'grimoire', label: 'Grimoire', available: true, milestoneLabel: 'Step 3' },
];

interface TabletopWorkspaceShellProps {
  activeStep: WorkspaceStep;
  onSelectStep: (step: WorkspaceStep) => void;
  children: (ctx: {
    auth: HostAuthState;
    openAuthModal: () => void;
  }) => React.ReactNode;
}

export function TabletopWorkspaceShell({
  activeStep,
  onSelectStep,
  children,
}: TabletopWorkspaceShellProps) {
  const auth = useHostAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  return (
    <div className="relative min-h-screen bg-[#070708] text-[#F0ECE4] overflow-x-clip flex flex-col">
      {/* Subtle 1930s candlelit speakeasy ambient glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 42% at 50% -6%, rgba(212, 162, 92, 0.11) 0%, rgba(166, 28, 38, 0.055) 42%, transparent 74%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 40% at 88% 92%, rgba(166, 28, 38, 0.06) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Subtle archival film grain */}
      <div
        aria-hidden="true"
        className="noir-grain pointer-events-none fixed inset-0 z-30 opacity-50 mix-blend-overlay"
      />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-16 md:h-[72px] w-full bg-[#070708]/92 backdrop-blur-md border-b border-[#D4B47C]/18">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            href="/"
            className="font-display text-base sm:text-lg font-semibold tracking-[0.12em] uppercase text-[#F0ECE4] hover:text-[#D4B47C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
          >
            The Velvet Syndicate
          </Link>

          {/* Zone 2: Clean Single-Line Workspace Step Links (Desktop) */}
          <nav
            aria-label="Tabletop workflow steps"
            className="hidden md:flex items-center gap-8 text-[13px] tracking-[0.04em]"
          >
            {TABLETOP_STEPS.map((step) => {
              const isCurrent = activeStep === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    parlorAudio.playFoley('paper');
                    onSelectStep(step.id);
                  }}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C] ${
                    isCurrent
                      ? 'text-[#F0ECE4] font-medium after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1px] after:bg-[#D4B47C]'
                      : step.available
                      ? 'text-[#A8A39B] hover:text-[#F0ECE4]'
                      : 'text-[#746F68] hover:text-[#CFC8BC]'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Account Action + Mobile Menu Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                parlorAudio.playFoley('paper');
                setAuthModalOpen(true);
              }}
              className="min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/65 bg-[#0F0F11] text-xs font-medium text-[#F0ECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
            >
              <User className="w-3.5 h-3.5 text-[#D4B47C] shrink-0" aria-hidden="true" />
              <span className="max-w-[120px] truncate">
                {auth.loading ? 'Host Account' : auth.user ? auth.displayName : 'Host Sign-In'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close workspace menu' : 'Open workspace menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-[2px] border border-[#F0ECE4]/18 text-[#F0ECE4] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Step Menu */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tabletop workflow navigation"
          className="fixed inset-0 top-16 z-50 bg-[#070708] border-t border-[#F0ECE4]/12 md:hidden flex flex-col justify-between p-6"
        >
          <nav className="divide-y divide-[#F0ECE4]/12 border-b border-[#F0ECE4]/12">
            {TABLETOP_STEPS.map((step, index) => (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  parlorAudio.playFoley('paper');
                  onSelectStep(step.id);
                  setMobileMenuOpen(false);
                }}
                className="w-full py-4 flex items-center justify-between text-left cursor-pointer"
              >
                <span
                  className={`font-display text-2xl ${
                    activeStep === step.id ? 'text-[#D4B47C]' : 'text-[#F0ECE4]'
                  }`}
                >
                  {step.label}
                </span>
                <span className="font-mono text-xs text-[#98938B] tabular-nums">
                  {String(index + 1).padStart(2, '0')} · {step.available ? 'Active' : step.milestoneLabel}
                </span>
              </button>
            ))}
          </nav>

          <div className="flex items-center justify-between text-xs text-[#98938B]">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#F0ECE4] transition-colors"
            >
              Return to Landing Page
            </Link>
            <span className="font-mono text-[11px]">Tabletop Mode</span>
          </div>
        </div>
      )}

      {/* Workspace Main Canvas */}
      <main className="relative z-10 flex-1 w-full">
        {children({
          auth,
          openAuthModal: () => setAuthModalOpen(true),
        })}
      </main>

      <HostAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        auth={auth}
        nextPath="/tabletop"
      />
    </div>
  );
}
