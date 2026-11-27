// Supabase Edge Function: report-issue
// Universal Spoiler-Safe Issue Reporter:
// Client submits description + UI metadata only; server attaches latest game_snapshots ID
// so players never see secret roles while developers get a 1-click replayable bug state.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_CATEGORIES = new Set([
  'rules_bug',
  'sync_connection',
  'balance_feedback',
  'ui_mobile_glitch',
  'abuse',
  'feature_request',
]);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const webhookUrl = Deno.env.get('ISSUE_WEBHOOK_URL');

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json();

    const { room_code, category, description, ui_metadata = {} } = body;

    if (!VALID_CATEGORIES.has(category)) {
      return new Response(JSON.stringify({ error: 'Invalid issue category' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (typeof description !== 'string' || description.trim().length < 5) {
      return new Response(JSON.stringify({ error: 'Please provide a brief description (min 5 chars).' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Server-side lookup of room & latest snapshot ID (spoiler-safe: never returned to client)
    let roomId: string | null = null;
    let snapshotId: string | null = null;

    if (typeof room_code === 'string' && room_code.trim().length === 4) {
      const { data: room } = await admin
        .from('rooms')
        .select('id')
        .eq('code', room_code.trim().toUpperCase())
        .maybeSingle();

      if (room) {
        roomId = room.id;
        const { data: snap } = await admin
          .from('game_snapshots')
          .select('id')
          .eq('room_id', room.id)
          .order('seq', { ascending: false })
          .limit(1)
          .maybeSingle();
        snapshotId = snap?.id ?? null;
      }
    }

    const { data: report, error: insErr } = await admin
      .from('issue_reports')
      .insert({
        room_id: roomId,
        snapshot_id: snapshotId,
        category,
        description: description.trim(),
        ui_metadata,
      })
      .select('id, created_at')
      .single();

    if (insErr) throw insErr;

    // Optional Discord / GitHub webhook dispatch
    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `⚑ **[The Velvet Syndicate] ${category}**\nReport ID: \`${report.id}\`\nSnapshot: \`${snapshotId ?? 'local-tabletop'}\`\nPhase: \`${ui_metadata.phase ?? 'unknown'}\`\n> ${description.trim().slice(0, 500)}`,
        }),
      }).catch(() => {});
    }

    return new Response(
      JSON.stringify({
        ok: true,
        report_id: report.id,
        created_at: report.created_at,
      }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
