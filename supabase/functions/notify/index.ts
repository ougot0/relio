// Envoie les notifications push Expo. Déclenchée par des triggers pg_net (INSERT)
// sur public.notifications et public.messages (migration 20261221000200_push.sql).
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

Deno.serve(async (req) => {
  const secret = req.headers.get('x-webhook-secret') ?? '';
  const { data: ok } = await admin.rpc('notify_secret_ok', { p: secret });
  if (!secret || ok !== true) return new Response('forbidden', { status: 403 });
  const { table, record } = await req.json();
  let userIds: string[] = [];
  let title = '';
  let body = '';
  let data: Record<string, string> = {};

  if (table === 'notifications') {
    userIds = [record.user_id];
    title = record.title;
    body = record.body;
    data = { kind: record.kind, ref: record.ref_id ?? '' };
  } else if (table === 'messages') {
    const [{ data: members }, { data: channel }, { data: author }] = await Promise.all([
      admin.from('memberships').select('user_id').eq('company_id', record.company_id).neq('user_id', record.author_id),
      admin.from('channels').select('name').eq('id', record.channel_id).single(),
      admin.from('profiles').select('first_name, last_name').eq('id', record.author_id).single(),
    ]);
    userIds = (members ?? []).map((m) => m.user_id);
    title = `#${channel?.name ?? ''} · ${author?.first_name ?? ''} ${author?.last_name ?? ''}`.trim();
    body = record.body || { voice: 'Message vocal', image: 'Photo', file: 'Document' }[record.kind as string] || '';
    data = { kind: 'message', ref: record.channel_id };
  } else {
    return new Response('ignored');
  }

  if (!userIds.length) return new Response('no recipients');
  const { data: tokens } = await admin.from('push_tokens').select('token').in('user_id', userIds);
  const messages = (tokens ?? []).map((t) => ({ to: t.token, title, body, data, sound: 'default' }));
  for (let i = 0; i < messages.length; i += 100) {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messages.slice(i, i + 100)),
    });
  }
  return new Response(`sent ${messages.length}`);
});
