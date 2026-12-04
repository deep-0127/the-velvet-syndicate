'use client';

import { useEffect, useState } from 'react';
import { Check, Cloud, LogOut, Mail, RefreshCw, X } from 'lucide-react';
import type { HostAuthState } from '@/lib/useHostAuth';
import { parlorAudio } from '@/lib/parlorAudio';

interface HostAuthModalProps {
  open: boolean;
  onClose: () => void;
  auth: HostAuthState;
  nextPath?: string;
}

export function HostAuthModal({
  open,
  onClose,
  auth,
  nextPath = '/tabletop',
}: HostAuthModalProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [error, setError] = useState('');
  const [magicLinkSentTo, setMagicLinkSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setError('');
      setMagicLinkSentTo(null);
      setSubmitting(false);
      setGooglePending(false);
    }
  }, [open]);

  if (!open) return null;

  const handleGoogle = async () => {
    setError('');
    setGooglePending(true);
    parlorAudio.playFoley('brass');
    const res = await auth.signInWithGoogle(nextPath);
    if (res.error) {
      setError(res.error);
      setGooglePending(false);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await auth.signInWithMagicLink(email, nextPath);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    parlorAudio.playFoley('brass');
    setMagicLinkSentTo(email.trim());
    setEmail('');
  };

  const handleSignOut = async () => {
    parlorAudio.playFoley('paper');
    await auth.signOut();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-auth-title"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain bg-[#0B0B0D] border border-[#D4B47C]/45 shadow-[0_32px_90px_rgba(0,0,0,0.92)]">
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-[#F0ECE4]/12 bg-[#08080A] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B47C]">
              Optional Cloud Sync
            </p>
            <h2
              id="host-auth-title"
              className="mt-1 font-display text-2xl leading-tight text-[#F0ECE4]"
            >
              {auth.user ? 'Host Account' : 'Host Sign-In'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Host Account dialog"
            className="shrink-0 w-10 h-10 inline-flex items-center justify-center border border-[#F0ECE4]/18 hover:border-[#D4B47C] text-[#A8A39B] hover:text-[#F0ECE4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B47C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 space-y-6">
          {auth.user ? (
            <>
              <div className="p-4 bg-[#0F0F11] border border-[#F0ECE4]/12 space-y-1.5">
                <p className="text-sm font-medium text-[#F0ECE4] truncate">
                  {auth.displayName}
                </p>
                {auth.email && (
                  <p className="font-mono text-xs text-[#98938B] truncate">
                    {auth.email}
                  </p>
                )}
                <p className="pt-2 text-xs text-[#D4B47C] flex items-center gap-2">
                  <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {auth.syncingRosters
                      ? 'Syncing cloud rosters...'
                      : auth.syncNote || 'Cloud roster sync active'}
                  </span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    parlorAudio.playFoley('paper');
                    void auth.refreshCloudRosters();
                  }}
                  disabled={auth.syncingRosters}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[2px] border border-[#D4B47C]/50 hover:border-[#D4B47C] bg-[#121215] text-xs font-medium text-[#F0ECE4] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#D4B47C] ${auth.syncingRosters ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Sync Rosters</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[2px] border border-[#F0ECE4]/18 hover:border-[#E87C82]/60 text-xs font-medium text-[#CFC8BC] hover:text-[#F0ECE4] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>

              <p className="text-xs leading-relaxed text-[#98938B]">
                Signing out keeps all currently saved rosters stored locally on this device for offline tabletop nights.
              </p>
            </>
          ) : magicLinkSentTo ? (
            <div className="py-4 text-center space-y-4">
              <div className="w-11 h-11 mx-auto border border-[#D4B47C] flex items-center justify-center text-[#D4B47C]">
                <Check className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-xl text-[#F0ECE4]">
                  Check Your Inbox
                </h3>
                <p className="text-xs leading-relaxed text-[#A8A39B]">
                  We sent a one-click sign-in link to{' '}
                  <span className="text-[#F0ECE4] font-mono">{magicLinkSentTo}</span>.
                  Opening it will return you directly to your Tabletop Lobby.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-6 py-2.5 rounded-[2px] border border-[#D4B47C]/60 hover:bg-[#D4B47C] text-xs font-medium text-[#F0ECE4] hover:text-[#070708] transition-colors cursor-pointer"
              >
                Continue Offline Meanwhile
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-[#ABA59C]">
                Tabletop Mode works completely offline without an account. Sign in only if you want your saved guest rosters synced across devices.
              </p>

              <button
                type="button"
                suppressHydrationWarning
                onClick={handleGoogle}
                disabled={googlePending || !auth.supabaseAvailable}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-[2px] bg-[#A61C26] hover:bg-[#C42430] text-xs font-semibold uppercase tracking-[0.14em] text-[#F0ECE4] transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>{googlePending ? 'Redirecting to Google...' : 'Continue with Google'}</span>
              </button>

              <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7E7971]">
                <span className="flex-1 h-px bg-[#F0ECE4]/12" />
                <span>Or Email Link</span>
                <span className="flex-1 h-px bg-[#F0ECE4]/12" />
              </div>

              <form
                onSubmit={handleMagicLink}
                suppressHydrationWarning
                className="space-y-3.5"
              >
                <div>
                  <label
                    htmlFor="host-magic-email"
                    className="block text-xs font-medium text-[#CFC8BC] mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="flex items-center border border-[#F0ECE4]/18 bg-[#070708] focus-within:border-[#D4B47C]">
                    <Mail className="w-4 h-4 ml-3.5 text-[#8E8A84] shrink-0" aria-hidden="true" />
                    <input
                      id="host-magic-email"
                      type="email"
                      value={email}
                      suppressHydrationWarning
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="host@example.com"
                      autoComplete="email"
                      className="w-full min-h-[44px] px-3 py-2.5 bg-transparent text-sm text-[#F0ECE4] placeholder:text-[#6B665F] focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs text-[#E87C82]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  suppressHydrationWarning
                  disabled={submitting || !auth.supabaseAvailable}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-[2px] border border-[#D4B47C]/60 hover:bg-[#D4B47C] text-xs font-semibold uppercase tracking-[0.14em] text-[#F0ECE4] hover:text-[#070708] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Sending Sign-In Link...' : 'Send Magic Link'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
