'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { isValidRoomCode, sanitizeRoomCode } from '@/lib/landingData';

export default function RoomJoinRoutePage() {
  const params = useParams<{ code?: string }>();
  const router = useRouter();
  const rawCode = typeof params?.code === 'string' ? params.code : '';
  const cleanedCode = sanitizeRoomCode(rawCode);
  const validCode = isValidRoomCode(cleanedCode);

  const [inputCode, setInputCode] = useState(cleanedCode);
  const [codeError, setCodeError] = useState('');

  const handleTryCode = (e: React.FormEvent) => {
    e.preventDefault();
    const next = sanitizeRoomCode(inputCode);
    if (!isValidRoomCode(next)) {
      setCodeError('Enter a valid 4-character room code (letters or numbers).');
      return;
    }
    setCodeError('');
    router.push(`/room/${encodeURIComponent(next)}`);
  };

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
            <Link href="/host" className="hover:text-[#F0ECE4] transition-colors whitespace-nowrap">
              Live Host
            </Link>
          </nav>

          <Link
            href="/tabletop"
            className="min-h-[40px] inline-flex items-center justify-center px-3.5 py-2 rounded-[2px] border border-[#D4B47C]/50 hover:border-[#D4B47C] text-xs font-medium text-[#F0ECE4] transition-colors whitespace-nowrap shrink-0"
          >
            Tabletop Mode
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="w-full max-w-xl bg-[#0F0F11] border border-[#F0ECE4]/14 p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4B47C]">
              {validCode ? `Room Pass · ${cleanedCode}` : 'Invalid Room Code'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-[#F0ECE4] [text-wrap:balance]">
              {validCode ? `Room ${cleanedCode} Ready to Connect` : 'Check Your 4-Character Code'}
            </h1>
            <p className="text-sm leading-relaxed text-[#ABA59C]">
              {validCode
                ? 'Player Phone check-in, private role envelopes, and zero-leak live room syncing are scheduled for Step 4. This dedicated room URL is wired and ready.'
                : 'Live Room Passes are 4 letters or numbers shared by the Host. Enter a valid code below or start a single-device Tabletop night.'}
            </p>
          </div>

          <form
            onSubmit={handleTryCode}
            suppressHydrationWarning
            className="space-y-2.5"
          >
            <label
              htmlFor="room-route-code"
              className="block text-xs font-medium text-[#CFC8BC]"
            >
              Room Code
            </label>
            <div className="flex items-stretch gap-2">
              <input
                id="room-route-code"
                type="text"
                value={inputCode}
                maxLength={4}
                suppressHydrationWarning
                onChange={(e) => {
                  setInputCode(sanitizeRoomCode(e.target.value));
                  if (codeError) setCodeError('');
                }}
                placeholder="ABCD"
                className="flex-1 min-w-0 min-h-[44px] px-4 py-2 bg-[#070708] border border-[#F0ECE4]/18 focus:border-[#D4B47C] font-mono text-sm uppercase tracking-[0.22em] text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none"
              />
              <button
                type="submit"
                suppressHydrationWarning
                className="min-h-[44px] px-5 py-2 rounded-[2px] border border-[#D4B47C]/60 hover:bg-[#D4B47C] text-xs font-semibold uppercase tracking-[0.14em] text-[#F0ECE4] hover:text-[#070708] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Update Code
              </button>
            </div>
            {codeError && (
              <p role="alert" className="text-xs text-[#E87C82]">
                {codeError}
              </p>
            )}
          </form>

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
    </div>
  );
}
