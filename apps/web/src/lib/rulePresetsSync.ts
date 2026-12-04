import { mergeSettings, type GameSettings } from '@velvet/engine';
import { getSupabaseClient } from './supabase';

export interface SavedRulePreset {
  id: string;
  name: string;
  settings: GameSettings;
  createdAt: string;
}

const LOCAL_RULE_PRESETS_KEY = 'velvet_rule_presets_v1';

export function normalizePresetName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function mergeCloudAndLocalRulePresets(
  cloud: SavedRulePreset[],
  local: SavedRulePreset[]
): SavedRulePreset[] {
  const merged = new Map<string, SavedRulePreset>();

  for (const preset of cloud) {
    const key = normalizePresetName(preset.name).toLowerCase();
    if (!key) continue;
    merged.set(key, {
      ...preset,
      settings: mergeSettings(preset.settings),
    });
  }

  for (const preset of local) {
    const key = normalizePresetName(preset.name).toLowerCase();
    if (!key || merged.has(key)) continue;
    merged.set(key, {
      ...preset,
      settings: mergeSettings(preset.settings),
    });
  }

  return Array.from(merged.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function loadLocalRulePresets(): SavedRulePreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_RULE_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedRulePreset[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => ({
      ...p,
      settings: mergeSettings(p.settings),
    }));
  } catch {
    return [];
  }
}

export function saveLocalRulePresets(presets: SavedRulePreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_RULE_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchCloudRulePresets(): Promise<{
  signedIn: boolean;
  presets: SavedRulePreset[];
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { signedIn: false, presets: [] };

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { signedIn: false, presets: [] };

  const { data, error } = await supabase
    .from('rule_presets')
    .select('id, name, settings, created_at')
    .eq('host_id', userData.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return { signedIn: true, presets: [], error: error.message };
  }

  return {
    signedIn: true,
    presets: (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      settings: mergeSettings(row.settings as GameSettings),
      createdAt: row.created_at,
    })),
  };
}

export async function upsertCloudRulePreset(
  name: string,
  settings: GameSettings
): Promise<{
  saved?: SavedRulePreset;
  status?: 'saved' | 'updated';
  signedIn: boolean;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { signedIn: false };

  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { signedIn: false };

  await supabase.from('profiles').upsert({
    id: user.id,
    display_name:
      user.user_metadata?.full_name || user.email?.split('@')[0] || 'Club Host',
  });

  const { data: existingList } = await supabase
    .from('rule_presets')
    .select('id, name')
    .eq('host_id', user.id);

  const match = (existingList ?? []).find(
    (r) =>
      normalizePresetName(r.name).toLowerCase() ===
      normalizePresetName(name).toLowerCase()
  );

  if (match) {
    const { data, error } = await supabase
      .from('rule_presets')
      .update({
        name: normalizePresetName(name),
        settings,
      })
      .eq('id', match.id)
      .select('id, name, settings, created_at')
      .single();

    if (error) return { signedIn: true, error: error.message };
    return {
      signedIn: true,
      status: 'updated',
      saved: {
        id: data.id,
        name: data.name,
        settings: mergeSettings(data.settings as GameSettings),
        createdAt: data.created_at,
      },
    };
  }

  const { data, error } = await supabase
    .from('rule_presets')
    .insert({
      host_id: user.id,
      name: normalizePresetName(name),
      settings,
    })
    .select('id, name, settings, created_at')
    .single();

  if (error) return { signedIn: true, error: error.message };
  return {
    signedIn: true,
    status: 'saved',
    saved: {
      id: data.id,
      name: data.name,
      settings: mergeSettings(data.settings as GameSettings),
      createdAt: data.created_at,
    },
  };
}

export async function deleteCloudRulePreset(
  id: string
): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return {};

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return {};

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid) return {};

  const { error } = await supabase
    .from('rule_presets')
    .delete()
    .eq('id', id)
    .eq('host_id', userData.user.id);

  return error ? { error: error.message } : {};
}
