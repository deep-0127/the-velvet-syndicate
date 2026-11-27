'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { callRoomApi, loadGuestSession, saveGuestSession } from '@/lib/roomApi';
import { RoleEmblem } from '@/components/RoleEmblem';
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
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="velvet-card w-full max-w-md rounded-2xl p-6 sm:p-8 space-y-6 border border-[#E0C097]/30">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#0E0D0B] border velvet-hairline flex items-center justify-center">
            <RoleEmblem emblem="signet" faction="syndicate" size={24} />
          </div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#A88B64]">
            PRIVATE MEMBERS ONLY · ZERO SIGNUP
          </p>
          <h1 className="font-display text-2xl tracking-[0.16em] text-[#E0C097]">
            ENTER THE LOUNGE
          </h1>
          <p className="font-serif-quote italic text-sm text-[#A88B64]">
            “Your seat awaits. Keep your dossier veiled.”
          </p>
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
                className="w-full bg-[#0E0D0B] border velvet-hairline rounded-lg pl-10 pr-4 py-3 font-display text-lg tracking-[0.35em] uppercase text-[#E0C097] placeholder:text-[#A88B64]/35 focus:outline-none focus:border-[#E0C097]"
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
              className="w-full bg-[#0E0D0B] border velvet-hairline rounded-lg px-4 py-3 text-sm text-[#E0C097] placeholder:text-[#A88B64]/45 focus:outline-none focus:border-[#E0C097]"
            />
          </label>

          {error && (
            <p className="text-xs text-[#F09A9B] bg-[#8F2426]/20 border border-[#8F2426]/50 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#8F2426] hover:bg-[#a42c2e] text-[#E0C097] font-display text-xs font-semibold tracking-[0.22em] uppercase flex items-center justify-center gap-2 disabled:opacity-50 transition"
          >
            {loading ? 'Verifying Invitation...' : 'Take Your Seat'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-2 border-t velvet-hairline flex items-center justify-between text-xs text-[#A88B64]">
          <Link href="/" className="hover:text-[#E0C097]">
            ← Back Home
          </Link>
          <Link href="/room/host" className="hover:text-[#E0C097]">
            Hosting a table? →
          </Link>
        </div>
      </div>
    </div>
  );
}
