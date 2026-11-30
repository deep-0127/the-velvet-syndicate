'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { callRoomApi, loadGuestSession, saveGuestSession } from '@/lib/roomApi';
import { VELVET_CREST_BLUR } from '@/lib/blurPlaceholders';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';

export function JoinRoomForm({ initialCode = '' }: { initialCode?: string }) {
  const router = useRouter();
  const initialChars = initialCode
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .split('');
  const [digits, setDigits] = useState<string[]>([
    initialChars[0] ?? '',
    initialChars[1] ?? '',
    initialChars[2] ?? '',
    initialChars[3] ?? '',
  ]);
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const roomCode = digits.join('');

  useEffect(() => {
    if (initialCode.length === 4) {
      const saved = loadGuestSession(initialCode);
      if (saved) {
        setNickname(saved.nickname);
      }
    }
  }, [initialCode]);

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    // Support full 4-character paste or iOS/Android one-time-code autofill
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 4).split('');
      setDigits([chars[0] ?? '', chars[1] ?? '', chars[2] ?? '', chars[3] ?? '']);
      const focusIdx = Math.min(3, chars.length);
      inputRefs.current[focusIdx]?.focus();
      setError(null);
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned[0] ?? '';
      return next;
    });
    setError(null);
    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = '';
        return next;
      });
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 3) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData
      .getData('text')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    if (pasted.length > 0) {
      e.preventDefault();
      const chars = pasted.split('');
      setDigits([chars[0] ?? '', chars[1] ?? '', chars[2] ?? '', chars[3] ?? '']);
      inputRefs.current[Math.min(3, chars.length)]?.focus();
      setError(null);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const cleanCode = roomCode.trim().toUpperCase();
    if (cleanCode.length !== 4) {
      setError('Enter the 4-character Room Code shown on the Host screen.');
      const firstEmpty = digits.findIndex((d) => !d);
      inputRefs.current[firstEmpty === -1 ? 0 : firstEmpty]?.focus();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const saved = loadGuestSession(cleanCode);
      const res = await callRoomApi<{
        room_code: string;
        player: { id: string; nickname: string; seat_index: number };
        guest_token: string;
        guest_token_hash: string;
      }>({
        action: 'join_room',
        room_code: cleanCode,
        nickname: nickname.trim() || saved?.nickname || '',
        guest_token: saved?.guestToken,
      });

      saveGuestSession({
        roomCode: res.room_code,
        playerId: res.player.id,
        nickname: res.player.nickname,
        guestToken: res.guest_token,
        guestTokenHash: res.guest_token_hash,
      });

      router.push(`/play/${res.room_code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join room.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 pt-safe pb-safe phase-night-ambient">
      <div className="velvet-card-crimson w-full max-w-md rounded-3xl p-6 sm:p-8 space-y-6 relative overflow-hidden">
        {/* Subtle brass corner filigree */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-2xl border border-[#E0C097]/15"
        />

        <div className="text-center space-y-3 relative">
          <div className="w-16 h-16 mx-auto rounded-2xl overflow-hidden border border-[#E0C097]/50 shadow-[0_12px_32px_rgba(0,0,0,0.75)]">
            <Image
              src="/logo.png"
              alt="The Velvet Syndicate"
              width={64}
              height={64}
              placeholder="blur"
              blurDataURL={VELVET_CREST_BLUR}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#F09A9B]">
              PRIVATE INVITATION · ZERO SIGNUP
            </p>
            <h1 className="font-display text-2xl sm:text-3xl tracking-[0.14em] text-[#F2DAB5]">
              ENTER THE LOUNGE
            </h1>
            <p className="font-serif-quote italic text-base sm:text-lg text-[#D6BE9B]">
              “Your seat awaits. Keep your dossier veiled.”
            </p>
          </div>
        </div>

        <form onSubmit={handleJoin} className="space-y-5 relative">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64] inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#E0C097]" />
                4-Character Room Code
              </span>
              <span className="text-[10px] text-[#A88B64]/70 tabular-nums">
                {roomCode.length}/4
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {digits.map((char, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="text"
                  autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={4}
                  aria-label={`Room code character ${idx + 1}`}
                  value={char}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                  onPaste={handlePaste}
                  placeholder={['V', 'L', 'V', 'T'][idx]}
                  className={`h-16 rounded-2xl bg-[#080707] border text-center font-display text-2xl uppercase text-[#F2DAB5] placeholder:text-[#A88B64]/20 focus:outline-none transition duration-150 ${
                    char
                      ? 'border-[#E0C097]/75 shadow-[0_0_20px_rgba(224,192,151,0.16)]'
                      : 'velvet-hairline focus:border-[#E0C097]'
                  }`}
                />
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
              Your Table Alias (Nickname)
            </span>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 24))}
              placeholder="e.g. Aurelia"
              autoComplete="nickname"
              className="w-full bg-[#080707] border velvet-hairline rounded-2xl px-4 py-3.5 min-h-[52px] text-base sm:text-sm text-[#F2DAB5] placeholder:text-[#A88B64]/45 focus:outline-none focus:border-[#E0C097] transition"
            />
          </label>

          {error && (
            <p className="text-xs text-[#F09A9B] bg-[#8F2426]/20 border border-[#8F2426]/50 rounded-xl px-3.5 py-2.5 animate-reveal-pop">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 min-h-[54px] rounded-2xl bg-gradient-to-r from-[#8F2426] to-[#b02d30] hover:from-[#a42c2e] hover:to-[#c4383b] text-[#F2DAB5] font-display text-xs font-semibold tracking-[0.22em] uppercase flex items-center justify-center gap-2 shadow-[0_12px_32px_rgba(143,36,38,0.5)] disabled:opacity-50 active:scale-[0.98] transition"
          >
            {loading ? 'Verifying Invitation...' : 'Take Your Seat'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-center text-[#A88B64]/80 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E0C097]/75" />
            Private role dossiers stay locked to your phone only.
          </p>
        </form>

        <div className="pt-3 border-t velvet-hairline flex items-center justify-between text-xs text-[#A88B64] relative">
          <Link
            href="/"
            prefetch
            className="hover:text-[#E0C097] py-2 px-1 min-h-[44px] inline-flex items-center"
          >
            ← Back Home
          </Link>
          <Link
            href="/room/host"
            prefetch
            className="hover:text-[#E0C097] py-2 px-1 min-h-[44px] inline-flex items-center"
          >
            Hosting a table? →
          </Link>
        </div>
      </div>
    </div>
  );
}
