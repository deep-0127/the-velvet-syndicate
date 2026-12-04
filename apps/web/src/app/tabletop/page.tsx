'use client';

import { useEffect, useState } from 'react';
import { useVelvetStore, type WorkspaceStep } from '@/lib/store';
import { TabletopWorkspaceShell } from '@/components/workspace/TabletopWorkspaceShell';
import { TabletopLobbyScreen } from '@/components/tabletop/TabletopLobbyScreen';
import { ScriptComposerScreen } from '@/components/tabletop/ScriptComposerScreen';
import { HouseRulesScreen } from '@/components/tabletop/HouseRulesScreen';
import { TabletopGrimoireScreen } from '@/components/tabletop/TabletopGrimoireScreen';

export default function TabletopPage() {
  const activeStep = useVelvetStore((s) => s.activeStep);
  const setActiveStep = useVelvetStore((s) => s.setActiveStep);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentStep: WorkspaceStep = !mounted ? 'lobby' : activeStep;

  const handleSelectStep = (step: WorkspaceStep) => {
    setActiveStep(step);
  };

  return (
    <TabletopWorkspaceShell activeStep={currentStep} onSelectStep={handleSelectStep}>
      {({ auth, openAuthModal }) => (
        <>
          {currentStep === 'lobby' && (
            <TabletopLobbyScreen
              auth={auth}
              openAuthModal={openAuthModal}
              stagedStep={null}
              onSelectStep={handleSelectStep}
              onDismissStagedStep={() => {}}
            />
          )}

          {currentStep === 'composer' && (
            <ScriptComposerScreen onSelectStep={handleSelectStep} />
          )}

          {currentStep === 'rules' && (
            <HouseRulesScreen
              auth={auth}
              openAuthModal={openAuthModal}
              onSelectStep={handleSelectStep}
            />
          )}

          {currentStep === 'grimoire' && (
            <TabletopGrimoireScreen onSelectStep={handleSelectStep} />
          )}
        </>
      )}
    </TabletopWorkspaceShell>
  );
}
