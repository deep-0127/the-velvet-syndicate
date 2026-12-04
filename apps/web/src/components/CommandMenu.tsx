'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ROLE_LIST, type RoleId } from '@velvet/engine';
import {
  BookOpen,
  Command,
  CornerDownLeft,
  Home,
  KeyRound,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { RoleEmblem } from './RoleEmblem';
import { RoleCodexModal, type CodexTarget } from './RoleCodexModal';

interface CommandItem {
  id: string;
  group: 'Navigation' | 'Role Dossiers';
  title: string;
  subtitle: string;
  keywords: string;
  shortcut?: string;
  roleId?: RoleId;
  href?: string;
}

export function CommandMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [codexTarget, setCodexTarget] = useState<CodexTarget>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = [
      {
        id: 'nav-home',
        group: 'Navigation',
        title: 'The Velvet Syndicate (Home)',
        subtitle: 'Return to the main stage',
        keywords: 'home landing start lobby',
        href: '/',
      },
      {
        id: 'nav-grimoire',
        group: 'Navigation',
        title: 'Host Tabletop Grimoire',
        subtitle: 'Run a 4–20 guest game from one host device',
        keywords: 'host grimoire tabletop local offline moderator',
        shortcut: 'G',
        href: '/grimoire',
      },
      {
        id: 'nav-live-host',
        group: 'Navigation',
        title: 'Host Live Multi-Phone Room',
        subtitle: 'Generate a 4-letter room code & QR for every guest phone',
        keywords: 'live room host multiplayer qr phones',
        shortcut: 'H',
        href: '/room/host',
      },
      {
        id: 'nav-join',
        group: 'Navigation',
        title: 'Join a Table',
        subtitle: 'Enter a 4-letter room code with zero signup',
        keywords: 'join enter room code player phone',
        shortcut: 'J',
        href: '/join',
      },
      {
        id: 'nav-codex',
        group: 'Navigation',
        title: 'Open Full Role Codex (39 Roles)',
        subtitle: 'Browse Town, Velvet Syndicate, and Neutral dossiers',
        keywords: 'roles codex rules dossier ability',
        shortcut: 'R',
      },
    ];

    const roles: CommandItem[] = ROLE_LIST.map((r) => ({
      id: `role-${r.id}`,
      group: 'Role Dossiers',
      title: r.name,
      subtitle: `${r.faction.toUpperCase()} · Tier ${r.tier} — ${r.tagline}`,
      keywords: `${r.name} ${r.faction} ${r.tagline} ${r.ability}`,
      roleId: r.id,
    }));

    return [...nav, ...roles];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (window.location.pathname === '/') return;
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('tvs:open-command-menu', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('tvs:open-command-menu', onCustomOpen);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const executeItem = (item: CommandItem) => {
    setOpen(false);
    if (item.href) {
      router.push(item.href);
    } else if (item.id === 'nav-codex') {
      setCodexTarget('browse');
    } else if (item.roleId) {
      setCodexTarget(item.roleId);
    }
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-black/80 backdrop-blur-md px-4 pt-[10vh] sm:pt-[14vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Command Menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="velvet-card-gold w-full max-w-xl rounded-2xl overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.85)] animate-reveal-pop">
            <div className="flex items-center gap-3 px-4 py-3.5 border-b velvet-hairline bg-[#110e0c]">
              <Search className="w-4 h-4 text-[#E0C097] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === 'Enter' && filtered[activeIndex]) {
                    e.preventDefault();
                    executeItem(filtered[activeIndex]);
                  }
                }}
                placeholder="Jump to screen or search all 39 secret roles..."
                className="flex-1 bg-transparent text-sm text-[#F2DAB5] placeholder:text-[#A88B64]/55 focus:outline-none"
              />
              <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md border velvet-hairline bg-[#080707] text-[10px] text-[#A88B64] font-mono">
                ESC
              </kbd>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 min-w-[36px] min-h-[36px] rounded-lg text-[#A88B64] hover:text-[#F2DAB5] sm:hidden flex items-center justify-center"
                aria-label="Close command menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[58vh] overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#A88B64]">
                  No screens or roles match “{query}”.
                </p>
              ) : (
                filtered.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const roleDef = item.roleId
                    ? ROLE_LIST.find((r) => r.id === item.roleId)
                    : null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => executeItem(item)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[48px] rounded-xl text-left transition ${
                        isActive
                          ? 'bg-[#E0C097]/15 border border-[#E0C097]/40 text-[#F2DAB5]'
                          : 'border border-transparent text-[#E0C097]/85 hover:bg-white/5'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#080707] border velvet-hairline flex items-center justify-center shrink-0">
                        {roleDef ? (
                          <RoleEmblem
                            emblem={roleDef.emblem}
                            faction={roleDef.faction}
                            size={16}
                          />
                        ) : item.id === 'nav-home' ? (
                          <Home className="w-4 h-4 text-[#E0C097]" />
                        ) : item.id === 'nav-grimoire' ? (
                          <Sparkles className="w-4 h-4 text-[#E0C097]" />
                        ) : item.id === 'nav-live-host' ? (
                          <Users className="w-4 h-4 text-[#F09A9B]" />
                        ) : item.id === 'nav-join' ? (
                          <KeyRound className="w-4 h-4 text-[#E0C097]" />
                        ) : (
                          <BookOpen className="w-4 h-4 text-[#E0C097]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{item.title}</p>
                        <p className="text-[11px] text-[#A88B64] truncate">{item.subtitle}</p>
                      </div>
                      {isActive ? (
                        <CornerDownLeft className="w-3.5 h-3.5 text-[#E0C097] shrink-0 hidden sm:block" />
                      ) : item.shortcut ? (
                        <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded border velvet-hairline bg-[#080707] text-[10px] font-mono text-[#A88B64]">
                          {item.shortcut}
                        </kbd>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>

            <div className="hidden sm:flex items-center justify-between px-4 py-2.5 border-t velvet-hairline bg-[#0b0a09] text-[10px] text-[#A88B64]">
              <span className="inline-flex items-center gap-1.5">
                <Command className="w-3 h-3 text-[#E0C097]" />
                Quick Search · {ROLE_LIST.length} Roles Indexed
              </span>
              <span className="tabular-nums">↑↓ Navigate · ↵ Open · Esc Close</span>
            </div>
          </div>
        </div>
      )}

      <RoleCodexModal
        roleId={codexTarget}
        onSelectRole={(id) => setCodexTarget(id)}
        onClose={() => setCodexTarget(null)}
      />
    </>
  );
}

export function openCommandMenu() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('tvs:open-command-menu'));
  }
}
