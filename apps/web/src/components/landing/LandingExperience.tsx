'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Volume2, VolumeX } from 'lucide-react';
import { ROLE_LIST, type Faction, type RoleDefinition } from '@velvet/engine';
import { useVelvetStore } from '@/lib/store';
import { parlorAudio } from '@/lib/parlorAudio';
import { LandingHeader } from './LandingHeader';
import { FlyingTvsEmblem } from './FlyingTvsEmblem';
import { SectionDivider } from './SectionDivider';
import { HeroSection } from './HeroSection';
import { HowItPlaysSection } from './HowItPlaysSection';
import { DossiersSection } from './DossiersSection';
import { ArtifactsSection } from './ArtifactsSection';
import { ClosingAndFooter } from './ClosingAndFooter';
import {
  CaseFileModal,
  CommandSearchModal,
  FloatingRoleCardModal,
  IssueReportModal,
  PlayModeModal,
  RulesModal,
  SuspectArchiveModal,
} from './LandingModals';

export function LandingExperience() {
  const router = useRouter();
  const issueModalOpen = useVelvetStore((s) => s.issueModalOpen);
  const setIssueModalOpen = useVelvetStore((s) => s.setIssueModalOpen);
  const setActiveStep = useVelvetStore((s) => s.setActiveStep);

  const [playModalOpen, setPlayModalOpen] = useState(false);
  const [playModalIntent, setPlayModalIntent] = useState<'join' | 'host'>('host');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [archiveModalState, setArchiveModalState] = useState<{
    open: boolean;
    faction: Faction | 'all';
  }>({ open: false, faction: 'all' });
  const [floatingRoleState, setFloatingRoleState] = useState<{
    role: RoleDefinition | null;
    list: RoleDefinition[];
  }>({ role: null, list: ROLE_LIST });
  const [caseFileState, setCaseFileState] = useState<{
    role: RoleDefinition | null;
    list: RoleDefinition[];
  }>({ role: null, list: ROLE_LIST });
  const [audioOn, setAudioOn] = useState(false);
  const [soundExpanded, setSoundExpanded] = useState(false);
  const soundCollapseTimerRef = useRef<number | null>(null);

  // Global Cmd/Ctrl+K or '/' shortcut for Command Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if (!isInput && e.key === '/') {
        e.preventDefault();
        setSearchModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (soundCollapseTimerRef.current !== null) {
        window.clearTimeout(soundCollapseTimerRef.current);
      }
      parlorAudio.setEnabled(false);
    };
  }, []);

  const handleToggleAudio = () => {
    const next = parlorAudio.setEnabled(!audioOn);
    setAudioOn(next);
    setSoundExpanded(true);
    if (soundCollapseTimerRef.current !== null) {
      window.clearTimeout(soundCollapseTimerRef.current);
    }
    soundCollapseTimerRef.current = window.setTimeout(() => {
      setSoundExpanded(false);
      soundCollapseTimerRef.current = null;
    }, 2600);
  };

  const handleLaunchLiveHost = () => {
    router.push('/room/host');
  };

  const handleJoinRoomCode = (code: string) => {
    router.push(`/join/${encodeURIComponent(code.toUpperCase())}`);
  };

  const handleLaunchTabletop = () => {
    setActiveStep('lobby');
    router.push('/grimoire');
  };

  return (
    <div className="relative min-h-screen bg-[#070708] text-[#F0ECE4] overflow-x-clip">
      {/* Subtle full-page archival film grain */}
      <div
        aria-hidden="true"
        className="noir-grain pointer-events-none fixed inset-0 z-30 opacity-65 mix-blend-overlay"
      />

      <LandingHeader
        onOpenSearch={() => setSearchModalOpen(true)}
        onOpenRules={() => {
          parlorAudio.playFoley('paper');
          setRulesModalOpen(true);
        }}
      />

      <FlyingTvsEmblem
        onPlayNow={() => {
          setPlayModalIntent('host');
          setPlayModalOpen(true);
        }}
      />

      <main>
        <HeroSection
          onOpenPlayModal={() => {
            setPlayModalIntent('host');
            setPlayModalOpen(true);
          }}
        />

        <SectionDivider chapter="Chapter I" label="The Midnight Loop" />

        <HowItPlaysSection />

        <SectionDivider chapter="Chapter II" label="The Suspect Archive" />

        <DossiersSection
          onOpenArchive={(faction) =>
            setArchiveModalState({ open: true, faction })
          }
        />

        <SectionDivider chapter="Chapter III" label="Four Moments After Dark" />

        <ArtifactsSection />

        <SectionDivider chapter="Chapter IV" label="The Private Invitation" />

        <ClosingAndFooter
          onOpenPlayModal={() => setPlayModalOpen(true)}
          onJoinRoomCode={handleJoinRoomCode}
          onLaunchTabletop={handleLaunchTabletop}
          onOpenRules={() => {
            parlorAudio.playFoley('paper');
            setRulesModalOpen(true);
          }}
          onOpenIssueModal={() => setIssueModalOpen(true)}
          onOpenSearch={() => setSearchModalOpen(true)}
        />
      </main>

      {/* Compact Bottom-Right Speaker Icon Toggle (Expands on click for ~2.6s then collapses back to icon) */}
      <button
        type="button"
        data-testid="sound-toggle-btn"
        data-expanded={String(soundExpanded)}
        onClick={handleToggleAudio}
        aria-pressed={audioOn}
        aria-label={audioOn ? 'Mute ambient soundscape' : 'Enable ambient soundscape'}
        className={`fixed bottom-4 right-4 z-40 h-9 inline-flex items-center justify-center rounded-[2px] bg-[#0B0B0D]/95 border font-mono text-[10px] uppercase tracking-[0.18em] transition-all duration-300 ease-out cursor-pointer shadow-lg overflow-hidden ${
          audioOn
            ? 'border-[#D4B47C]/55 text-[#D4B47C]'
            : 'border-[#F0ECE4]/18 hover:border-[#D4B47C]/50 text-[#98938B]'
        } ${soundExpanded ? 'px-3.5 gap-2' : 'w-9 px-0 gap-0'}`}
      >
        <span className="relative inline-flex items-center justify-center shrink-0">
          {audioOn ? (
            <Volume2 className="w-3.5 h-3.5 text-[#D4B47C]" aria-hidden="true" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-[#8E8A84]" aria-hidden="true" />
          )}
          {audioOn && !soundExpanded && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-[#D4B47C] shadow-[0_0_6px_rgba(212,180,124,0.9)]"
            />
          )}
        </span>

        {soundExpanded && (
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className={audioOn ? 'text-[#D4B47C]' : 'text-[#98938B]'}>
              {audioOn ? 'Sound · On' : 'Sound · Off'}
            </span>
            {audioOn && (
              <span
                aria-hidden="true"
                className="inline-flex items-end gap-[2px] h-2.5"
              >
                <span className="sound-bar w-[2px] h-full bg-[#D4B47C]" />
                <span
                  className="sound-bar w-[2px] h-full bg-[#D4B47C]"
                  style={{ animationDelay: '0.22s' }}
                />
                <span
                  className="sound-bar w-[2px] h-full bg-[#D4B47C]"
                  style={{ animationDelay: '0.45s' }}
                />
              </span>
            )}
          </span>
        )}
      </button>

      {/* Modals */}
      <PlayModeModal
        open={playModalOpen}
        initialIntent={playModalIntent}
        onClose={() => setPlayModalOpen(false)}
        onLaunchLiveHost={handleLaunchLiveHost}
        onJoinRoomCode={handleJoinRoomCode}
        onLaunchTabletop={handleLaunchTabletop}
      />

      <CommandSearchModal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onSelectRole={(role) => setFloatingRoleState({ role, list: ROLE_LIST })}
        onOpenRules={() => setRulesModalOpen(true)}
        onJoinRoomCode={handleJoinRoomCode}
      />

      <SuspectArchiveModal
        open={archiveModalState.open}
        initialFaction={archiveModalState.faction}
        paused={Boolean(floatingRoleState.role || caseFileState.role)}
        onClose={() => setArchiveModalState((s) => ({ ...s, open: false }))}
        onOpenFloatingCard={(role, list) =>
          setFloatingRoleState({ role, list })
        }
      />

      <FloatingRoleCardModal
        role={floatingRoleState.role}
        list={floatingRoleState.list}
        onClose={() => setFloatingRoleState((s) => ({ ...s, role: null }))}
        onSelectRole={(role) => setFloatingRoleState((s) => ({ ...s, role }))}
        onOpenDetailedDossier={(role, list) => {
          setFloatingRoleState((s) => ({ ...s, role: null }));
          setCaseFileState({ role, list });
        }}
      />

      <CaseFileModal
        role={caseFileState.role}
        list={caseFileState.list}
        onClose={() => setCaseFileState((s) => ({ ...s, role: null }))}
        onSelectRole={(role) => setCaseFileState((s) => ({ ...s, role }))}
      />

      <RulesModal
        open={rulesModalOpen}
        onClose={() => setRulesModalOpen(false)}
      />

      <IssueReportModal
        open={issueModalOpen}
        onClose={() => setIssueModalOpen(false)}
      />
    </div>
  );
}
