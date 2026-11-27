# THE VELVET SYNDICATE

> *EST. AFTER DARK · PRIVATE MEMBERS ONLY*  
> **A GAME OF DECEIT** — *"An invitation to belong. A temptation to betray."*

## Monorepo Architecture

```text
the-velvet-syndicate/
├── apps/web/                 # Next.js 15 (App Router, TypeScript, Tailwind CSS, Zustand) -> Vercel
├── packages/engine/          # 100% Pure TypeScript Rules Engine, Win Evaluator, Matchmaker + 47 Vitest specs
└── supabase/
    ├── migrations/           # Postgres Schema (12 tables), Split-Table Zero-Leak RLS, Authorized Player View RPC
    └── functions/            # Authoritative Night/Day Resolution & Spoiler-Safe Universal Issue Reporter
```

## Quick Start

```bash
# 1. Install workspace dependencies
npm install

# 2. Run the 47 edge-case Vitest specs for @velvet/engine
npm test

# 3. Run typecheck across engine + web
npm run typecheck

# 4. Start the local dev server (http://localhost:3000)
npm run dev

# 5. Production build
npm run build
```

## Environment Variables (Optional for Offline Tabletop Mode)

Copy `.env.example` to `apps/web/.env.local` and fill in your Supabase credentials to enable Host Auth (Google OAuth / Magic Link), cloud Roster sync, and the server-side `report-issue` Edge Function:

```bash
cp .env.example apps/web/.env.local
```

## Applying Supabase Migrations

```bash
supabase db push
supabase functions deploy resolve-phase
supabase functions deploy report-issue
```
