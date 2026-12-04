'use client';

import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';

const desktop = '/films/the-wrong-verdict.mp4';
const portrait = '/films/the-wrong-verdict-portrait.mp4';
const frameDuration = 1 / 30;

export function ScrollFilmHero({ onPlay }: { onPlay: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const video = videoRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const tall = window.matchMedia('(max-aspect-ratio: 4/5)');
    let dispose = () => {};
    let unmounted = false;

    async function configure() {
      dispose();
      delete section.dataset.filmError;
      let stale = false;
      let cleanup = () => {};
      dispose = () => { stale = true; cleanup(); };
      if (unmounted || reduced.matches) return;

      const plugins = await Promise.all([import('gsap/ScrollTrigger'), import('gsap')]).catch(() => null);
      if (stale || unmounted) return;
      if (!plugins) {
        section.dataset.filmError = 'true';
        return;
      }
      const [{ ScrollTrigger }, { gsap }] = plugins;
      gsap.registerPlugin(ScrollTrigger);

      let timeline: ReturnType<typeof gsap.to> | undefined;
      const playhead = { progress: 0 };
      function seek() {
        if (!video.seeking && video.readyState >= 1 && Number.isFinite(video.duration)) {
          const time = Math.min(playhead.progress * video.duration, video.duration - frameDuration);
          if (Math.abs(video.currentTime - time) > frameDuration / 2) video.currentTime = time;
        }
      }
      function ready() {
        if (timeline || stale) return;
        section.dataset.scrub = 'true';
        timeline = gsap.to(playhead, {
          progress: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: () => 'top ' + getComputedStyle(section).getPropertyValue('--film-header').trim(),
            end: 'bottom bottom',
            scrub: 0.38,
          },
          onUpdate: () => {
            section.style.setProperty('--film-progress', String(playhead.progress));
            seek();
          },
        });
        ScrollTrigger.refresh();
      }
      function reset() {
        timeline?.scrollTrigger?.kill();
        timeline?.kill();
        timeline = undefined;
        delete section.dataset.scrub;
        section.style.removeProperty('--film-progress');
        ScrollTrigger.refresh();
      }
      video.addEventListener('loadeddata', ready);
      video.addEventListener('seeked', seek);
      function failed() {
        section.dataset.filmError = 'true';
        reset();
      }
      video.addEventListener('error', failed);
      video.src = tall.matches ? portrait : desktop;
      cleanup = () => {
        video.removeEventListener('loadeddata', ready);
        video.removeEventListener('seeked', seek);
        video.removeEventListener('error', failed);
        reset();
        video.removeAttribute('src');
        video.load();
      };
    }

    const update = () => { void configure(); };
    update();
    reduced.addEventListener('change', update);
    tall.addEventListener('change', update);
    return () => {
      unmounted = true;
      reduced.removeEventListener('change', update);
      tall.removeEventListener('change', update);
      dispose();
    };
  }, []);

  return (
    <section id="top" ref={sectionRef} className="scroll-film" aria-label="The Wrong Verdict, a Velvet Syndicate short film">
      <div className="scroll-film__stage">
        <video ref={videoRef} muted playsInline preload="auto" aria-describedby="film-description" />
        <p id="film-description" className="sr-only">
          Your Godfather card closes. Five guilty ballots slide toward another seat. The accused
          card turns over to reveal a Citizen. Your card opens onto the Velvet Syndicate crest.
        </p>
        <div className="scroll-film__controls">
          <span className="scroll-film__cue"><ArrowDown size={14} aria-hidden="true" /> Scroll to watch</span>
          <div className="scroll-film__actions">
            <a href="#invitation">Skip film</a>
            <button type="button" onClick={onPlay}>Play now <ArrowUpRight size={15} aria-hidden="true" /></button>
          </div>
        </div>
        <div className="scroll-film__progress" aria-hidden="true" />
      </div>
    </section>
  );
}
