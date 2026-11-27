'use client';

import { getSupabaseClient } from './supabase';
import type { SavedRoster } from './store';

export async function fetchCloudRosters(): Promise<{
  signedIn: boolean;
  rosters: SavedRoster[];
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { signedIn: false, rosters: [] };

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { signedIn: false, rosters: [] };

  const { data, error } = await supabase
    .from('rosters')
    .select('id, name, player_names, updated_at')
    .eq('host_id', userData.user.id)
    .order('updated_at', { ascending: false });

  if (error) {
    return { signedIn: true, rosters: [], error: error.message };
  }

  return {
    signedIn: true,
    rosters: (data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      playerNames: r.player_names ?? [],
      updatedAt: r.updated_at,
    })),
  };
}

export async function upsertCloudRoster(
  name: string,
  playerNames: string[]
): Promise<{
  saved?: SavedRoster;
  status?: 'saved' | 'updated';
  signedIn: boolean;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { signedIn: false };

  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { signedIn: false };

  // Ensure profile row exists so foreign key never fails
  await supabase.from('profiles').upsert({
    id: user.id,
    display_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Club Host',
  });

  // Check for existing roster with same name (case-insensitive) for this host
  const { data: existingList } = await supabase
    .from('rosters')
    .select('id, name')
    .eq('host_id', user.id);

  const match = (existingList ?? []).find(
    (r) => r.name.trim().toLowerCase() === name.trim().toLowerCase()
  );

  if (match) {
    const { data, error } = await supabase
      .from('rosters')
      .update({
        name,
        player_names: playerNames,
        updated_at: new Date().toISOString(),
      })
      .eq('id', match.id)
      .select('id, name, player_names, updated_at')
      .single();

    if (error) return { signedIn: true, error: error.message };
    return {
      signedIn: true,
      status: 'updated',
      saved: {
        id: data.id,
        name: data.name,
        playerNames: data.player_names ?? [],
        updatedAt: data.updated_at,
      },
    };
  }

  const { data, error } = await supabase
    .from('rosters')
    .insert({
      host_id: user.id,
      name,
      player_names: playerNames,
    })
    .select('id, name, player_names, updated_at')
    .single();

  if (error) return { signedIn: true, error: error.message };
  return {
    signedIn: true,
    status: 'saved',
    saved: {
      id: data.id,
      name: data.name,
      playerNames: data.player_names ?? [],
      updatedAt: data.updated_at,
    },
  };
}

export async function deleteCloudRoster(id: string): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return {};
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return {};

  // Only attempt DB delete for UUID IDs
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid) return {};

  const { error } = await supabase
    .from('rosters')
    .delete()
    .eq('id', id)
    .eq('host_id', userData.user.id);

  return error ? { error: error.message } : {};
}
