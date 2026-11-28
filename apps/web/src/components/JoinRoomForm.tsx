'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { callRoomApi, loadGuestSession, saveGuestSession } from '@/lib/roomApi';
import { ArrowRight, KeyRound } from 'lucide-react';

export function JoinRoomForm({ initialCode = '' }: { initialCode?: string }) {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState(initialCode.toUpperCase());
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCode.length === 4) {
      const saved = loadGuestSession(initialCode);
      if (saved) {
        setNickname(saved.nickname);
      }
    }
  }, [initialCode]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = roomCode.trim().toUpperCase();
    if (cleanCode.length !== 4) {
      setError('Enter the 4-character Room Code shown on the Host screen.');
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
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 pb-safe">
      <div className="velvet-card-crimson w-full max-w-md rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl overflow-hidden border border-[#E0C097]/45 shadow-[0_12px_30px_rgba(0,0,0,0.65)]">
            <Image
              src="/logo.png"
              alt="The Velvet Syndicate"
              width={64}
              height={64}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#F09A9B]">
              PRIVATE MEMBERS ONLY · ZERO SIGNUP
            </p>
            <h1 className="font-display text-2xl sm:text-3xl tracking-[0.16em] text-[#F2DAB5]">
              ENTER THE LOUNGE
            </h1>
            <p className="font-serif-quote italic text-base text-[#A88B64]">
              “Your seat awaits. Keep your dossier veiled.”
            </p>
          </div>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
              4-Character Room Code
            </span>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#A88B64] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 4))}
                placeholder="VLVT"
                maxLength={4}
                autoCapitalize="characters"
                className="w-full bg-[#0b0a09] border velvet-hairline rounded-xl pl-10 pr-4 py-3.5 min-h-[50px] font-display text-xl tracking-[0.35em] uppercase text-[#F2DAB5] placeholder:text-[#A88B64]/35 focus:outline-none focus:border-[#E0C097]"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#A88B64]">
              Your Table Alias (Nickname)
            </span>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 24))}
              placeholder="e.g. Aurelia"
              className="w-full bg-[#0b0a09] border velvet-hairline rounded-xl px-4 py-3.5 min-h-[50px] text-base sm:text-sm text-[#F2DAB5] placeholder:text-[#A88B64]/45 focus:outline-none focus:border-[#E0C097]"
            />
          </label>

          {error && (
            <p className="text-xs text-[#F09A9B] bg-[#8F2426]/20 border border-[#8F2426]/50 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 min-h-[52px] rounded-xl bg-gradient-to-r from-[#8F2426] to-[#a82b2e] hover:from-[#a42c2e] hover:to-[#bc3538] text-[#F2DAB5] font-display text-xs font-semibold tracking-[0.22em] uppercase flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(143,36,38,0.45)] disabled:opacity-50 active:scale-[0.98] transition"
          >
            {loading ? 'Verifying Invitation...' : 'Take Your Seat'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t velvet-hairline flex items-center justify-between text-xs text-[#A88B64]">
          <Link href="/" className="hover:text-[#E0C097] py-1">
            ← Back Home
          </Link>
          <Link href="/room/host" className="hover:text-[#E0C097] py-1">
            Hosting a table? →
          </Link>
        </div>
      </div>
    </div>
  );
}
