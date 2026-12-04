'use client';

import { useEffect, useState } from 'react';
import { fetchMatchHistory, type MatchHistoryRecord } from '@/lib/tabletopSync';
import { ChevronDown, Clock, History, Trophy, X } from 'lucide-react';

interface MatchHistoryModalProps {
  open: boolean;
  onClose: () => void;
}

function hoursRemaining(expiresAt: string): number {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (60 * 60 * 1000)));
}

export function MatchHistoryModal({ open, onClose }: MatchHistoryModalProps) {
  const [records, setRecords] = useState<MatchHistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchMatchHistory()
      .then((res) => setRecords(res))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Recent Match History"
    >
      <div className="velvet-card w-full max-w-3xl max-h-[86vh] rounded-xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b velvet-hairline bg-[#141210] shrink-0">
          <div className="flex items-center gap-2.5">
            <History className="w-4 h-4 text-[#E0C097]" />
            <div>
              <p className="text-[10px] tracking-[0.26em] uppercase text-[#A88B64]">
                AUTO-CLEARS AFTER 72 HOURS
              </p>
              <h2 className="font-display text-base sm:text-lg tracking-wider text-[#E0C097]">
                RECENT MATCH HISTORY
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
            aria-label="Close Match History"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 min-h-0 space-y-3">
          {loading ? (
            <p className="text-xs text-[#A88B64] text-center py-8">Loading recent matches...</p>
          ) : records.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <Trophy className="w-8 h-8 text-[#A88B64]/50 mx-auto" />
              <p className="text-sm text-[#E0C097]">No matches recorded in the last 72 hours.</p>
              <p className="text-xs text-[#A88B64]">
                Completed matches save automatically with roles, winner, and vote ledger.
              </p>
            </div>
          ) : (
            records.map((rec) => {
              const isOpen = expandedId === rec.id;
              const hrs = hoursRemaining(rec.expiresAt);
              return (
                <div
                  key={rec.id}
                  className="rounded-xl bg-[#0E0D0B] border velvet-hairline overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : rec.id)}
                    className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-white/[0.02]"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm tracking-wider uppercase text-[#E0C097]">
                          {rec.winner.replace(/_/g, ' ')} WIN
                        </span>
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border velvet-hairline text-[#A88B64]">
                          {rec.vibe.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] text-[#A88B64] tabular-nums">
                          {rec.playerCount} players · {rec.roundsPlayed} round
                          {rec.roundsPlayed === 1 ? '' : 's'}
                        </span>
                      </div>
                      <p className="text-xs text-[#A88B64]">
                        {new Date(rec.createdAt).toLocaleString()}
                        {rec.hostName ? ` · Host: ${rec.hostName}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#A88B64] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {hrs}h left
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t velvet-hairline space-y-3 text-xs">
                      <p className="font-serif-quote italic text-sm text-[#E0C097]/90">
                        “{rec.winReason}”
                      </p>
                      {rec.coWinners.length > 0 && (
                        <p className="text-[#86D3AE]">Co-Winners: {rec.coWinners.join(', ')}</p>
                      )}

                      <div className="space-y-1.5">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-[#A88B64]">
                          FINAL ROLE REVEAL
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {rec.playersSummary.map((p, i) => (
                            <div
                              key={i}
                              className="px-2.5 py-1.5 rounded bg-[#141210] border velvet-hairline flex items-center justify-between gap-2"
                            >
                              <span
                                className={
                                  p.alive ? 'text-[#E0C097]' : 'text-[#A88B64] line-through'
                                }
                              >
                                {p.name}
                              </span>
                              <span
                                className={`text-[11px] ${
                                  p.faction === 'syndicate'
                                    ? 'text-[#F09A9B]'
                                    : p.faction === 'town'
                                    ? 'text-[#9CC2E8]'
                                    : 'text-[#E0C097]'
                                }`}
                              >
                                {p.role}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {rec.voteHistory.length > 0 && (
                        <p className="text-[11px] text-[#A88B64]">
                          {rec.voteHistory.length} Day ballot
                          {rec.voteHistory.length === 1 ? '' : 's'} recorded.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
