'use client';

import { useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import {
  CheckCircle2,
  ChevronDown,
  KeyRound,
  Lock,
  LogOut,
  Settings2,
  UserPlus,
  WifiOff,
} from 'lucide-react';

interface HostAuthPanelProps {
  compact?: boolean;
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
    </svg>
  );
}

export function HostAuthPanel({ compact = false }: HostAuthPanelProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(!compact);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Account drawer for signed-in Google members to set/update optional app password
  const [accountOpen, setAccountOpen] = useState(false);
  const [newAppPassword, setNewAppPassword] = useState('');
  const [confirmAppPassword, setConfirmAppPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleGoogleAuth = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || oauthLoading) return;
    setOauthLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const nextPath =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/grimoire')
          ? '/grimoire'
          : '/';
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start Google sign-in.');
      setOauthLoading(false);
    }
  };

  const handleEmailPasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || loading) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 6) {
      setErrorMsg('Enter your Google email and in-app password (at least 6 characters).');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        throw new Error(
          'Email or app password didn’t match. If you haven’t set an app password yet, use Continue with Google.'
        );
      }
      setPassword('');
      setInfoMsg('Signed in.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSetAppPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || savingPassword) return;

    if (newAppPassword.length < 6) {
      setErrorMsg('App password must be at least 6 characters.');
      return;
    }
    if (newAppPassword !== confirmAppPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSavingPassword(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const { error } = await supabase.auth.updateUser({ password: newAppPassword });
      if (error) throw error;
      setNewAppPassword('');
      setConfirmAppPassword('');
      setPasswordSaved(true);
      setInfoMsg(
        'App password saved. You can now sign in with Google or with your Google email & app password.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save app password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setAccountOpen(false);
    setPasswordSaved(false);
    setInfoMsg(null);
    setErrorMsg(null);
  };

  if (!configured) {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141210] border velvet-hairline text-xs text-[#A88B64]">
        <WifiOff className="w-3.5 h-3.5 text-[#E0C097] shrink-0" />
        <span>
          <strong className="text-[#E0C097]">Offline Tabletop Mode</strong> — Account sign-in is
          unavailable right now; local play still works normally.
        </span>
      </div>
    );
  }

  // ── SIGNED-IN STATE ───────────────────────────────────────────────────────
  if (userEmail) {
    return (
      <div className="velvet-card rounded-xl px-4 py-3 space-y-3 border border-[#2D6A4F]/55 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#86D3AE] shrink-0" />
            <span className="text-[#E0C097] truncate">
              <strong>{userEmail}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((v) => !v);
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border velvet-hairline text-xs text-[#E0C097] hover:bg-white/5 transition"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#A88B64]" />
              <span>Account</span>
              <ChevronDown
                className={`w-3 h-3 text-[#A88B64] transition-transform ${
                  accountOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097] transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {accountOpen && (
          <div className="pt-3 border-t velvet-hairline space-y-3">
            {/* Sign-In Methods Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0E0D0B] border velvet-hairline">
                <span className="inline-flex items-center gap-2 text-[#E0C097]">
                  <GoogleIcon /> Google Sign-In
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#86D3AE]">
                  Connected
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0E0D0B] border velvet-hairline">
                <span className="inline-flex items-center gap-2 text-[#E0C097]">
                  <Lock className="w-3.5 h-3.5 text-[#A88B64]" /> App Password
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#A88B64]">
                  {passwordSaved ? 'Active' : 'Optional'}
                </span>
              </div>
            </div>

            {/* Set / Update Optional App Password */}
            <form onSubmit={handleSetAppPassword} className="space-y-2.5">
              <p className="text-[11px] text-[#A88B64] leading-relaxed">
                Set an optional in-app password to sign in with{' '}
                <strong className="text-[#E0C097]">{userEmail}</strong> on a shared tablet or
                friend’s phone without signing into your Google account.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newAppPassword}
                  onChange={(e) => setNewAppPassword(e.target.value)}
                  placeholder="New app password (min 6 chars)"
                  className="bg-[#0E0D0B] border velvet-hairline rounded-lg px-3 py-2 text-xs text-[#E0C097] placeholder:text-[#A88B64]/50 focus:outline-none focus:border-[#E0C097]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmAppPassword}
                  onChange={(e) => setConfirmAppPassword(e.target.value)}
                  placeholder="Confirm app password"
                  className="bg-[#0E0D0B] border velvet-hairline rounded-lg px-3 py-2 text-xs text-[#E0C097] placeholder:text-[#A88B64]/50 focus:outline-none focus:border-[#E0C097]"
                />
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="px-4 py-2 rounded-lg bg-[#E0C097] hover:bg-[#ebd1ad] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest disabled:opacity-50 transition"
              >
                {savingPassword
                  ? 'Saving...'
                  : passwordSaved
                  ? 'Update App Password'
                  : 'Save App Password'}
              </button>
            </form>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs text-[#F09A9B] bg-[#8F2426]/20 border border-[#8F2426]/50 rounded-md px-3 py-2">
            {errorMsg}
          </p>
        )}
        {infoMsg && (
          <p className="text-xs text-[#86D3AE] bg-[#2D6A4F]/20 border border-[#2D6A4F]/50 rounded-md px-3 py-2">
            {infoMsg}
          </p>
        )}
      </div>
    );
  }

  // ── SIGNED-OUT COMPACT BAR (Inside Grimoire Lobby) ────────────────────────
  if (compact && !expanded) {
    return (
      <div className="velvet-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border velvet-hairline text-left">
        <p className="text-xs text-[#A88B64]">
          Sign in to sync saved rosters and 72-hour match history across devices.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={oauthLoading}
            onClick={handleGoogleAuth}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#E0C097] hover:bg-[#ebd1ad] text-[#0E0D0B] text-xs font-semibold transition disabled:opacity-50"
          >
            <GoogleIcon />
            <span>{oauthLoading ? 'Opening...' : 'Google'}</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="px-3 py-1.5 rounded-lg border velvet-hairline text-xs text-[#E0C097] hover:bg-white/5 transition"
          >
            Sign In / Sign Up
          </button>
        </div>
      </div>
    );
  }

  // ── SIGNED-OUT MAIN CARD (Clean 2-Tab Sign In / New Member) ───────────────
  return (
    <div className="velvet-card rounded-2xl p-4 sm:p-5 space-y-4 border border-[#A88B64]/35 text-left">
      {/* Top Segmented Tabs */}
      <div className="flex items-center justify-between gap-2">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0E0D0B] border velvet-hairline flex-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 transition ${
              mode === 'signin'
                ? 'bg-[#E0C097]/15 text-[#E0C097] font-semibold'
                : 'text-[#A88B64] hover:text-[#E0C097]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" /> Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 transition ${
              mode === 'signup'
                ? 'bg-[#E0C097]/15 text-[#E0C097] font-semibold'
                : 'text-[#A88B64] hover:text-[#E0C097]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> New Member
          </button>
        </div>
        {compact && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="px-2.5 py-2 rounded-lg border velvet-hairline text-xs text-[#A88B64] hover:text-[#E0C097]"
          >
            Hide
          </button>
        )}
      </div>

      {mode === 'signup' ? (
        /* NEW MEMBER TAB — Google-Only 1-Tap Sign Up */
        <div className="space-y-3 text-center py-1">
          <p className="text-xs text-[#A88B64] max-w-md mx-auto leading-relaxed">
            Create your club account with Google in one tap to save rosters and match history. You
            can optionally add an in-app password afterward for shared devices.
          </p>
          <button
            type="button"
            disabled={oauthLoading}
            onClick={handleGoogleAuth}
            className="w-full py-3 px-4 rounded-xl bg-[#E0C097] hover:bg-[#ebd1ad] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest inline-flex items-center justify-center gap-2.5 transition disabled:opacity-50"
          >
            <GoogleIcon />
            <span>{oauthLoading ? 'Redirecting to Google...' : 'Sign Up with Google'}</span>
          </button>
        </div>
      ) : (
        /* SIGN IN TAB — Google Primary + Optional App Password Right Below */
        <div className="space-y-3.5">
          <button
            type="button"
            disabled={oauthLoading || loading}
            onClick={handleGoogleAuth}
            className="w-full py-3 px-4 rounded-xl bg-[#E0C097] hover:bg-[#ebd1ad] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest inline-flex items-center justify-center gap-2.5 transition disabled:opacity-50"
          >
            <GoogleIcon />
            <span>{oauthLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
          </button>

          <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-[#A88B64]/75">
            <span className="h-px flex-1 bg-[#A88B64]/20" />
            <span>or sign in with app password</span>
            <span className="h-px flex-1 bg-[#A88B64]/20" />
          </div>

          <form onSubmit={handleEmailPasswordSignIn} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Google email address"
                className="bg-[#0E0D0B] border velvet-hairline rounded-lg px-3 py-2 text-xs text-[#E0C097] placeholder:text-[#A88B64]/50 focus:outline-none focus:border-[#E0C097]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="In-app password"
                className="bg-[#0E0D0B] border velvet-hairline rounded-lg px-3 py-2 text-xs text-[#E0C097] placeholder:text-[#A88B64]/50 focus:outline-none focus:border-[#E0C097]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || oauthLoading}
              className="w-full py-2.5 rounded-lg border border-[#E0C097]/45 hover:bg-[#E0C097]/10 text-[#E0C097] text-xs font-semibold uppercase tracking-widest transition disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs text-[#F09A9B] bg-[#8F2426]/20 border border-[#8F2426]/50 rounded-md px-3 py-2">
          {errorMsg}
        </p>
      )}
      {infoMsg && (
        <p className="text-xs text-[#86D3AE] bg-[#2D6A4F]/20 border border-[#2D6A4F]/50 rounded-md px-3 py-2">
          {infoMsg}
        </p>
      )}
    </div>
  );
}
