'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Check, Copy, History, Share2, X } from 'lucide-react';
import { getRoleDef, type GameState, type RoleId } from '@velvet/engine';
import { VELVET_CREST_BLUR } from '@/lib/blurPlaceholders';
import { getRoleStillPlate } from '@/lib/landingData';
import {
  claimTabletopHandoff,
  createTabletopHandoff,
  fetchMatchHistory,
  type MatchHistoryRecord,
} from '@/lib/tabletopSync';

// ─── 1. ROLE DOSSIER QUICK-PEEK MODAL ────────────────────────────────────────
export function RoleDossierModal({
  roleId,
  onClose,
}: {
  roleId: RoleId | null;
  onClose: () => void;
}) {
  if (!roleId) return null;
  const def = getRoleDef(roleId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${def.name} role dossier`}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div className="bg-[#0F0F11] border border-[#D4B47C]/55 max-w-[640px] w-full max-h-[90vh] overflow-y-auto divide-y divide-[#242228]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4B47C]">
              Confidential Role Dossier · Tier {def.tier}
            </p>
            <h2 className="font-display text-2xl text-[#F0ECE4]">{def.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close role dossier"
            className="w-9 h-9 border border-[#34303A] text-[#98938B] hover:text-[#F0ECE4] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="relative w-28 h-36 shrink-0 border border-[#34303A] bg-[#070708] overflow-hidden">
              <Image
                src={getRoleStillPlate(def)}
                alt={def.name}
                fill
                sizes="112px"
                placeholder="blur"
                blurDataURL={VELVET_CREST_BLUR}
                className="object-cover"
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm italic text-[#D4B47C]">{def.tagline}</p>
              <p className="text-sm text-[#F0ECE4] leading-relaxed">{def.ability}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="bg-[#131217] border border-[#26232C] p-3.5 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D4B47C]">
                How to Bluff
              </p>
              <p className="text-xs text-[#98938B] leading-relaxed">{def.howToBluff}</p>
            </div>
            <div className="bg-[#131217] border border-[#26232C] p-3.5 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6395BA]">
                How to Counter
              </p>
              <p className="text-xs text-[#98938B] leading-relaxed">{def.howToCounter}</p>
            </div>
          </div>

          {def.edgeCases.length > 0 && (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#98938B]">
                Rulings &amp; Edge Cases
              </p>
              <ul className="space-y-1 text-xs text-[#F0ECE4] list-disc list-inside">
                {def.edgeCases.map((rule, idx) => (
                  <li key={idx} className="text-[#98938B]">
                    <span className="text-[#F0ECE4]">{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── 2. DEVICE HANDOFF MODAL (24-HOUR CLOUD TRANSFER) ────────────────────────
export function DeviceHandoffModal({
  open,
  game,
  hostName,
  onClose,
  onRestoreGame,
}: {
  open: boolean;
  game: GameState;
  hostName: string;
  onClose: () => void;
  onRestoreGame: (incomingGame: GameState, incomingHost?: string) => void;
}) {
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [claimCodeInput, setClaimCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleGenerateCode = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await createTabletopHandoff(game, hostName);
      setGeneratedCode(res.code);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create transfer code.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaimCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimCodeInput.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await claimTabletopHandoff(claimCodeInput);
      onRestoreGame(res.state, res.hostName);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not claim transfer code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tabletop Device Handoff"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div className="bg-[#0F0F11] border border-[#D4B47C]/55 max-w-[540px] w-full divide-y divide-[#242228]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-4 h-4 text-[#D4B47C]" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4B47C]">
                24-Hour Encrypted Snapshot
              </p>
              <h2 className="font-display text-xl text-[#F0ECE4]">
                Host Device Handoff
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close device handoff modal"
            className="w-9 h-9 border border-[#34303A] text-[#98938B] hover:text-[#F0ECE4] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Generate Transfer Code */}
          <div className="space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4B47C]">
              01. Send Active Match to Another Device
            </p>
            <p className="text-xs text-[#98938B] leading-relaxed">
              Generate a one-time 6-character transfer code to move this exact Round {game.round} Grimoire state onto another phone, tablet, or laptop.
            </p>

            {generatedCode ? (
              <div className="bg-[#141318] border border-[#D4B47C]/60 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#98938B]">
                    Active Transfer Code (Expires in 24h)
                  </p>
                  <p className="font-mono text-2xl font-semibold tracking-[0.22em] text-[#D4B47C] tabular-nums">
                    {generatedCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(generatedCode);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="h-9 px-3 bg-[#1B1922] border border-[#34303A] font-mono text-xs uppercase tracking-[0.14em] text-[#F0ECE4] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#D4B47C]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={handleGenerateCode}
                className="h-10 px-4 bg-[#A61C26] hover:bg-[#BC222D] disabled:opacity-40 text-[#F0ECE4] font-mono text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                {loading ? 'Generating Code...' : 'Generate 6-Character Handoff Code'}
              </button>
            )}
          </div>

          {/* Claim Incoming Code */}
          <form
            suppressHydrationWarning
            onSubmit={handleClaimCode}
            className="border-t border-[#242228] pt-5 space-y-3"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#98938B]">
              02. Claim a Transferred Match Code
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                suppressHydrationWarning
                maxLength={8}
                value={claimCodeInput}
                onChange={(e) => setClaimCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter 6-char code..."
                aria-label="Transfer code to claim"
                className="flex-1 h-10 px-3 bg-[#0A0A0C] border border-[#34303A] font-mono text-sm uppercase tracking-[0.16em] text-[#F0ECE4]"
              />
              <button
                type="submit"
                suppressHydrationWarning
                disabled={loading || claimCodeInput.trim().length < 4}
                className="h-10 px-4 bg-[#17161B] hover:bg-[#1F1D24] disabled:opacity-40 border border-[#34303A] font-mono text-xs uppercase tracking-[0.14em] text-[#F0ECE4] cursor-pointer"
              >
                Claim Match
              </button>
            </div>
          </form>

          {errorMsg && (
            <p role="alert" className="text-xs text-[#C83A44] font-mono">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── 3. 72-HOUR MATCH HISTORY ARCHIVE MODAL ──────────────────────────────────
export function MatchHistoryModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [records, setRecords] = useState<MatchHistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchMatchHistory()
      .then((list) => setRecords(list))
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="72-Hour Match History Archive"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div className="bg-[#0F0F11] border border-[#D4B47C]/55 max-w-[720px] w-full max-h-[88vh] overflow-y-auto divide-y divide-[#242228]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <History className="w-4 h-4 text-[#D4B47C]" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4B47C]">
                Rolling 72-Hour Parlor Vault
              </p>
              <h2 className="font-display text-xl text-[#F0ECE4]">
                Recent Match Dossiers
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match history modal"
            className="w-9 h-9 border border-[#34303A] text-[#98938B] hover:text-[#F0ECE4] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {loading ? (
            <p className="text-sm text-[#98938B] font-mono">Loading recent dossiers...</p>
          ) : records.length === 0 ? (
            <div className="p-8 text-center border border-[#242228] bg-[#0B0B0D] space-y-1">
              <p className="font-display text-lg text-[#F0ECE4]">No Archived Matches in Past 72 Hours</p>
              <p className="text-xs text-[#98938B]">
                Completed matches automatically record their cast and forensic ballot matrix here for 72 hours.
              </p>
            </div>
          ) : (
            records.map((rec) => (
              <div
                key={rec.id}
                className="bg-[#131217] border border-[#26232C] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase tracking-[0.14em] tabular-nums">
                  <span className="text-[#D4B47C]">
                    Winner: {rec.winner.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[#98938B]">
                    {rec.playerCount} Guests · {rec.roundsPlayed} Rounds
                  </span>
                </div>
                <p className="text-sm text-[#F0ECE4]">{rec.winReason}</p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-[#98938B]">
                  {rec.playersSummary.map((p, idx) => (
                    <span key={idx}>
                      <strong className="text-[#F0ECE4] font-normal">{p.name}</strong> ({p.role})
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
