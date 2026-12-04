'use client';

import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';
import { fetchCloudRosters } from './rostersSync';
import { useVelvetStore, type SavedRoster } from './store';

export function mergeCloudAndLocalRosters(
  cloud: SavedRoster[],
  local: SavedRoster[]
): SavedRoster[] {
  const merged = new Map<string, SavedRoster>();

  // Cloud rows take precedence when names match case-insensitively
  for (const r of cloud) {
    merged.set(r.name.trim().toLowerCase(), r);
  }
  for (const r of local) {
    const key = r.name.trim().toLowerCase();
    if (!merged.has(key)) {
      merged.set(key, r);
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export interface HostAuthState {
  user: User | null;
  displayName: string;
  email: string | null;
  loading: boolean;
  syncingRosters: boolean;
  syncNote: string | null;
  supabaseAvailable: boolean;
  signInWithGoogle: (nextPath?: string) => Promise<{ error?: string }>;
  signInWithMagicLink: (email: string, nextPath?: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  refreshCloudRosters: () => Promise<void>;
}

export function useHostAuth(): HostAuthState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncingRosters, setSyncingRosters] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const supabaseAvailable = isSupabaseConfigured();

  const refreshCloudRosters = useCallback(async () => {
    setSyncingRosters(true);
    setSyncNote(null);
    try {
      const res = await fetchCloudRosters();
      if (res.error) {
        setSyncNote('Offline or unable to reach cloud rosters. Local rosters remain active.');
        return;
      }
      if (res.signedIn) {
        const local = useVelvetStore.getState().savedRosters;
        const merged = mergeCloudAndLocalRosters(res.rosters, local);
        useVelvetStore.getState().setSavedRosters(merged);
        setSyncNote(
          res.rosters.length > 0
            ? `Synced ${res.rosters.length} cloud ${res.rosters.length === 1 ? 'roster' : 'rosters'}`
            : 'Cloud sync active'
        );
      }
    } catch {
      setSyncNote('Offline mode active. Rosters are saved on this device.');
    } finally {
      setSyncingRosters(false);
    }
  }, []);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const init = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (cancelled) return;
        setUser(data.user ?? null);
        if (data.user) {
          void refreshCloudRosters();
        }
      } catch {
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void init();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        void refreshCloudRosters();
      } else {
        setSyncNote(null);
      }
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, [refreshCloudRosters]);

  const signInWithGoogle = useCallback(async (nextPath = '/tabletop') => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { error: 'Cloud account sign-in is unavailable in offline mode.' };
    }
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) return { error: error.message };
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to start Google sign-in.' };
    }
  }, []);

  const signInWithMagicLink = useCallback(async (rawEmail: string, nextPath = '/tabletop') => {
    const email = rawEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: 'Enter a valid email address.' };
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { error: 'Cloud account sign-in is unavailable in offline mode.' };
    }
    try {
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo },
      });
      if (error) return { error: error.message };
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to send magic link.' };
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      await supabase.auth.signOut();
      setUser(null);
      setSyncNote(null);
    } catch {
      setUser(null);
    }
  }, []);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Host Account';

  return {
    user,
    displayName,
    email: user?.email ?? null,
    loading,
    syncingRosters,
    syncNote,
    supabaseAvailable,
    signInWithGoogle,
    signInWithMagicLink,
    signOut,
    refreshCloudRosters,
  };
}
