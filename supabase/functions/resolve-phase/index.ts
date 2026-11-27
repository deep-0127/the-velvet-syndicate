// Supabase Edge Function: resolve-phase
// Authoritative server-side Night/Day phase resolver for Multi-Device Live Rooms.
// Broadcasts lightweight phase-change pings via Supabase Realtime (zero secrets over WebSockets).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization') ?? '';

    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Host authentication required' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json();
    const { room_id, next_phase, next_round, state_json, new_events = [] } = body;

    // Verify caller is the room host
    const { data: room, error: roomErr } = await admin
      .from('rooms')
      .select('id, code, host_id, round, phase')
      .eq('id', room_id)
      .single();

    if (roomErr || !room || room.host_id !== userData.user.id) {
      return new Response(JSON.stringify({ error: 'Forbidden: caller is not room host' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Determine next snapshot sequence number
    const { data: latestSnap } = await admin
      .from('game_snapshots')
      .select('seq')
      .eq('room_id', room_id)
      .order('seq', { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextSeq = (latestSnap?.seq ?? 0) + 1;

    // Persist immutable snapshot
    const { data: snapshot, error: snapErr } = await admin
      .from('game_snapshots')
      .insert({
        room_id,
        seq: nextSeq,
        round: next_round ?? room.round,
        phase: next_phase ?? room.phase,
        state_json,
      })
      .select('id, seq')
      .single();

    if (snapErr) throw snapErr;

    // Persist new game events
    if (Array.isArray(new_events) && new_events.length > 0) {
      const rows = new_events.map((evt: Record<string, unknown>) => ({
        room_id,
        round: evt.round ?? next_round ?? room.round,
        phase: evt.phase ?? next_phase ?? room.phase,
        visibility: evt.visibility ?? 'public',
        recipient_ids: evt.recipient_ids ?? [],
        category: evt.category ?? 'system',
        title: evt.title ?? 'Update',
        message: evt.message ?? '',
      }));
      const { error: evtErr } = await admin.from('game_events').insert(rows);
      if (evtErr) throw evtErr;
    }

    // Update room phase/round (clients refetch authorized RPC on ping)
    const { error: updErr } = await admin
      .from('rooms')
      .update({
        phase: next_phase ?? room.phase,
        round: next_round ?? room.round,
        updated_at: new Date().toISOString(),
      })
      .eq('id', room_id);

    if (updErr) throw updErr;

    return new Response(
      JSON.stringify({
        ok: true,
        snapshot_id: snapshot.id,
        seq: snapshot.seq,
        room_code: room.code,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
