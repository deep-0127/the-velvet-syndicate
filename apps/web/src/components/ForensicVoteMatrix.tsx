'use client';

import { getRoleDef, type ForensicVoteRecord, type PlayerState } from '@velvet/engine';

interface ForensicVoteMatrixProps {
  voteHistory: ForensicVoteRecord[];
  players: PlayerState[];
}

export function ForensicVoteMatrix({ voteHistory, players }: ForensicVoteMatrixProps) {
  if (voteHistory.length === 0) {
    return (
      <div className="velvet-card rounded-xl p-5 text-center text-xs text-[#A88B64]">
        Forensic Vote Matrix will populate automatically after the first Day ballot.
      </div>
    );
  }

  const byId = new Map(players.map((p) => [p.id, p]));

  const nameChip = (playerId: string) => {
    const p = byId.get(playerId);
    if (!p) return playerId;
    if (!p.alive && p.revealedRole) {
      const f = getRoleDef(p.revealedRole).faction;
      const cls =
        f === 'syndicate'
          ? 'text-[#F09A9B]'
          : f === 'town'
          ? 'text-[#9CC2E8]'
          : 'text-[#E0C097]';
      return <span className={cls}>{p.name}</span>;
    }
    return <span className="text-[#E0C097]">{p.name}</span>;
  };

  return (
    <div className="velvet-card rounded-xl p-5 space-y-3 overflow-x-auto">
      <div>
        <p className="text-[10px] uppercase tracking-[0.24em] text-[#A88B64]">
          FORENSIC ACCOUNTABILITY LEDGER
        </p>
        <h3 className="font-display text-sm tracking-wider text-[#E0C097]">
          FORENSIC VOTE MATRIX
        </h3>
      </div>

      <table className="w-full text-xs text-left border-collapse tabular-nums">
        <thead>
          <tr className="border-b velvet-hairline text-[10px] uppercase tracking-wider text-[#A88B64]">
            <th className="py-2 pr-3">Day</th>
            <th className="py-2 pr-3">Nominee</th>
            <th className="py-2 pr-3">Tally (G–I–A)</th>
            <th className="py-2 pr-3">Outcome</th>
            <th className="py-2">Guilty Voters</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#A88B64]/15">
          {voteHistory.map((rec, idx) => {
            const guiltyIds = Object.entries(rec.votes)
              .filter(([, v]) => v === 'guilty')
              .map(([id]) => id);
            return (
              <tr key={idx}>
                <td className="py-2.5 pr-3 text-[#A88B64]">D{rec.round}</td>
                <td className="py-2.5 pr-3 font-medium">{nameChip(rec.nomineeId)}</td>
                <td className="py-2.5 pr-3 text-[#E0C097]">
                  {rec.guiltyCount}–{rec.innocentCount}–{rec.abstainCount}
                </td>
                <td className="py-2.5 pr-3 uppercase text-[10px] tracking-wider text-[#A88B64]">
                  {rec.outcome.replace(/_/g, ' ')}
                </td>
                <td className="py-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {guiltyIds.length === 0 ? (
                      <span className="text-[#A88B64]">—</span>
                    ) : (
                      guiltyIds.map((id) => (
                        <span
                          key={id}
                          className="px-1.5 py-0.5 rounded bg-[#0E0D0B] border velvet-hairline"
                        >
                          {nameChip(id)}
                          {rec.ghostVoterIds.includes(id) ? ' 👻' : ''}
                        </span>
                      ))
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
