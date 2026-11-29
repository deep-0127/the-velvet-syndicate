'use client';

export function PlayerHudSkeleton({ roomCode }: { roomCode?: string }) {
  return (
    <div
      className="min-h-screen pb-14 pb-safe phase-night-ambient"
      aria-busy="true"
      aria-label="Loading private dossier"
    >
      <header className="sticky top-0 z-30 bg-[#080707]/90 backdrop-blur-md border-b velvet-hairline pt-safe">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg noir-shimmer" />
            <div className="space-y-1.5">
              <div className="h-2.5 w-24 rounded noir-shimmer" />
              <div className="h-3 w-20 rounded noir-shimmer" />
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-7 w-16 rounded-full noir-shimmer" />
            <div className="h-9 w-9 rounded-xl noir-shimmer" />
            <div className="h-9 w-9 rounded-xl noir-shimmer" />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-5">
        <div className="rounded-xl px-4 py-3.5 border border-[#8F2426]/35 bg-[#140c0c]/80 flex flex-col items-center gap-2">
          <div className="h-3 w-44 rounded noir-shimmer" />
          <div className="h-3 w-64 rounded noir-shimmer opacity-70" />
        </div>

        {/* Wax Seal Dossier Skeleton */}
        <div className="velvet-card-crimson rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-center gap-5">
          <div className="w-20 h-20 rounded-full noir-shimmer shrink-0" />
          <div className="space-y-2.5 w-full max-w-xs text-center sm:text-left">
            <div className="h-4 w-48 mx-auto sm:mx-0 rounded noir-shimmer" />
            <div className="h-3 w-56 mx-auto sm:mx-0 rounded noir-shimmer opacity-70" />
            {roomCode && (
              <p className="text-[10px] uppercase tracking-[0.26em] text-[#A88B64]/70 pt-1 tabular-nums">
                UNSEALING ROOM {roomCode}
              </p>
            )}
          </div>
        </div>

        {/* Seat Grid Skeleton */}
        <div className="velvet-card rounded-2xl p-5 space-y-3">
          <div className="h-3.5 w-40 rounded noir-shimmer" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 rounded-xl noir-shimmer" />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export function CardRowSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl noir-shimmer" />
      ))}
    </div>
  );
}
