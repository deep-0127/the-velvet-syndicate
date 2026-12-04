'use client';

import { useEffect, useRef, useState } from 'react';
import type { RoleId } from '@velvet/engine';
import {
  BroadsheetHeader,
  ChooseModeModal,
  RulesReferenceModal,
} from '@/components/landing/BroadsheetHeader';
import { ScrollFilmHero } from '@/components/landing/ScrollFilmHero';
import { BroadsheetHero } from '@/components/landing/BroadsheetHero';
import { HowItPlaysSection } from '@/components/landing/HowItPlaysSection';
import { DossiersSection } from '@/components/landing/DossiersSection';
import { ArtifactsShowcaseSection } from '@/components/landing/ArtifactsShowcaseSection';
import { InvitationFooter } from '@/components/landing/InvitationFooter';
import { ParlorAudioController } from '@/components/landing/ParlorAudioController';

export default function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [playModalOpen, setPlayModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [searchedRoleId, setSearchedRoleId] = useState<RoleId | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let revert: (() => void) | null = null;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled || !root) return;

      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        // 1. Hero atmospheric 35mm backdrop — deep vertical scrub on exit
        const heroBg = root.querySelector<HTMLElement>('[data-parallax-bg="hero"]');
        const heroSection = root.querySelector<HTMLElement>('#invitation');
        if (heroBg && heroSection) {
          gsap.fromTo(
            heroBg,
            { yPercent: -6 },
            {
              yPercent: 14,
              ease: 'none',
              scrollTrigger: {
                trigger: heroSection,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        }

        // 2. All clipped 35mm noir plates (How It Plays acts, Mode backdrop, Closing Invitation table)
        gsap.utils.toArray<HTMLElement>('[data-parallax-plate]').forEach((plate) => {
          const frame = plate.parentElement ?? plate;
          gsap.fromTo(
            plate,
            { yPercent: -10 },
            {
              yPercent: 10,
              ease: 'none',
              scrollTrigger: {
                trigger: frame,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        });

        // 3. Artifacts section — narrative chapter drift alongside sticky stage
        gsap.utils.toArray<HTMLElement>('[data-parallax-chapter]').forEach((chapter) => {
          const wrapper = chapter.parentElement ?? chapter;
          gsap.fromTo(
            chapter,
            { y: 24 },
            {
              y: -18,
              ease: 'none',
              scrollTrigger: {
                trigger: wrapper,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        });

        // 4. Floating focal blocks (Dossiers 3D card stage, Closing Invitation card copy)
        gsap.utils.toArray<HTMLElement>('[data-parallax-float]').forEach((el) => {
          const container = el.parentElement ?? el;
          gsap.fromTo(
            el,
            { y: 22 },
            {
              y: -14,
              ease: 'none',
              scrollTrigger: {
                trigger: container,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        });

        // 5. Desktop-only multi-column counter-parallax (hero split & 3D Casebooks)
        const mm = gsap.matchMedia();
        mm.add('(min-width: 1024px)', () => {
          const heroCopy = root.querySelector<HTMLElement>('[data-parallax-layer="hero-copy"]');
          const heroStage = root.querySelector<HTMLElement>('[data-parallax-layer="hero-stage"]');

          if (heroCopy && heroSection) {
            gsap.to(heroCopy, {
              y: -34,
              ease: 'none',
              scrollTrigger: {
                trigger: heroSection,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.6,
              },
            });
          }

          if (heroStage && heroSection) {
            gsap.to(heroStage, {
              y: 26,
              ease: 'none',
              scrollTrigger: {
                trigger: heroSection,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.6,
              },
            });
          }

          gsap.utils.toArray<HTMLElement>('[data-parallax-book]').forEach((book) => {
            const isCenter = book.dataset.parallaxBook === 'center';
            const offset = isCenter ? 38 : 18;
            const scene = book.parentElement ?? book;
            gsap.fromTo(
              book,
              { y: offset },
              {
                y: -offset,
                ease: 'none',
                scrollTrigger: {
                  trigger: scene,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.6,
                },
              }
            );
          });
        });
      }, root);

      // Refresh after Google Fonts settle so trigger positions stay accurate
      const refresh = () => {
        if (!cancelled) ScrollTrigger.refresh();
      };
      requestAnimationFrame(refresh);
      document.fonts?.ready?.then(refresh).catch(() => {});

      revert = () => {
        ctx.revert();
      };
    })();

    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col bg-[#070708] text-[#F0ECE4]">
      <BroadsheetHeader
        onSelectRoleFromSearch={(roleId) => setSearchedRoleId(roleId)}
        onOpenRules={() => setRulesModalOpen(true)}
      />

      <main className="flex-1 w-full">
        <ScrollFilmHero onPlay={() => setPlayModalOpen(true)} />
        <BroadsheetHero onOpenPlayNow={() => setPlayModalOpen(true)} />
        <HowItPlaysSection />
        <DossiersSection externalSelectedRoleId={searchedRoleId} />
        <ArtifactsShowcaseSection />
      </main>

      <InvitationFooter
        onOpenPlayNow={() => setPlayModalOpen(true)}
        onOpenRules={() => setRulesModalOpen(true)}
      />

      <ChooseModeModal open={playModalOpen} onClose={() => setPlayModalOpen(false)} />
      <RulesReferenceModal open={rulesModalOpen} onClose={() => setRulesModalOpen(false)} />
      <ParlorAudioController />
    </div>
  );
}
