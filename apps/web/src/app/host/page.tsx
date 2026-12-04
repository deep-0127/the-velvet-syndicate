'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, User } from 'lucide-react';
import { useHostAuth } from '@/lib/useHostAuth';
import { HostAuthModal } from '@/components/workspace/HostAuthModal';

export default function LiveHostRoutePage() {
  const auth = useHostAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#070708] text-[#F0ECE4] flex flex-col">
      <div
        aria-hidden="true"
        className="noir-grain pointer-events-none fixed inset-0 z-30 opacity-55 mix-blend-overlay"
      />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-16 md:h-[72px] w-full bg-[#070708]/95 backdrop-blur-md border-b border-[#F0ECE4]/12">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 md:gap-8">
          <Link
            href="/"
            className="font-display text-base sm:text-lg font-semibold tracking-[0.12em] uppercase text-[#F0ECE4] hover:text-[#D4B47C] transition-colors whitespace-nowrap shrink-0"
          >
            The Velvet Syndicate
          </Link>

          <nav
            aria-label="Route navigation"
            className="hidden md:flex items-center gap-8 text-[13px] tracking-[0.04em] text-[#A8A39B]"
          >
            <Link href="/" className="hover:text-[#F0ECE4] transition-colors whitespace-nowrap">
              Overview
            </Link>
            <Link
              href="/tabletop"
              className="hover:text-[#F0ECE4] transition-colors whitespace-nowrap"
            >
              Tabletop Lobby
            </Link>
            <span className="text-[#F0ECE4] font-medium relative py-1.5 after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1px] after:bg-[#D4B47C] whitespace-nowrap">
              Live Host
            </span>
          </nav>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/65 bg-[#0F0F11] text-xs font-medium text-[#F0ECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-[#D4B47C] shrink-0" aria-hidden="true" />
            <span className="max-w-[120px] truncate">
              {auth.loading ? 'Host Account' : auth.user ? auth.displayName : 'Host Sign-In'}
            </span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="w-full max-w-2xl bg-[#0F0F11] border border-[#F0ECE4]/14 p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
              Live Multi-Device Room · Step 4
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-[#F0ECE4] [text-wrap:balance]">
              Live Host Command Deck
            </h1>
            <p className="text-sm leading-relaxed text-[#ABA59C]">
              Multi-device QR check-in, 4-letter Room Passes, and real-time zero-leak phone dealing are scheduled for Step 4. You can assemble and save your guest rosters right now in Tabletop Mode.
            </p>
          </div>

          <div className="pt-4 border-t border-[#F0ECE4]/12 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link
              href="/tabletop"
              className="min-h-[44px] px-6 py-3 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-[#F0ECE4] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>Open Tabletop Lobby</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href="/"
              className="min-h-[44px] px-5 py-3 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#D4B47C]/60 text-xs font-medium text-[#CFC8BC] hover:text-[#F0ECE4] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </main>

      <HostAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        auth={auth}
        nextPath="/host"
      />
    </div>
  );
}
