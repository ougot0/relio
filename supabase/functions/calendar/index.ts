// Flux iCalendar personnel (Apple Calendrier, Google Agenda, Outlook) :
// créneaux du planning + tâches avec échéance attribuées à l'utilisateur.
// Accès par jeton secret personnel (table calendar_tokens), pas de JWT : verify_jwt = false.
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Plie les lignes à 75 octets environ (RFC 5545).
const fold = (l: string) => l.length <= 74 ? l : l.match(/.{1,74}/g)!.join('\r\n ');

Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get('token') ?? '';
  if (!/^[a-f0-9]{64}$/.test(token)) return new Response('not found', { status: 404 });
  const { data: t } = await admin.from('calendar_tokens').select('user_id').eq('token', token).maybeSingle();
  if (!t) return new Response('not found', { status: 404 });
  const uid = t.user_id as string;

  const { data: mem } = await admin.from('memberships').select('company_id, companies(name)').eq('user_id', uid);
  const companyIds = (mem ?? []).map((m) => m.company_id as string);
  const name = new Map((mem ?? []).map((m) => [m.company_id, (m.companies as unknown as { name: string } | null)?.name ?? 'Relio']));
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const until = new Date(Date.now() + 180 * 864e5).toISOString();

  const [shifts, tasks] = companyIds.length ? await Promise.all([
    admin.from('shifts').select('id, company_id, starts_at, ends_at, label, created_at').eq('user_id', uid).in('company_id', companyIds)
      .gte('starts_at', since).lte('starts_at', until),
    admin.from('tasks').select('id, company_id, title, description, due_at, status, updated_at').eq('assignee_id', uid).in('company_id', companyIds)
      .not('due_at', 'is', null).gte('due_at', since).lte('due_at', until),
  ]) : [{ data: [] }, { data: [] }];

  const now = stamp(new Date().toISOString());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Relio//Planning//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Relio', 'X-WR-TIMEZONE:Europe/Paris', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  for (const s of shifts.data ?? []) {
    lines.push('BEGIN:VEVENT', `UID:shift-${s.id}@relio`, `DTSTAMP:${now}`, `DTSTART:${stamp(s.starts_at)}`, `DTEND:${stamp(s.ends_at)}`,
      `SUMMARY:${esc(`${name.get(s.company_id)} · ${s.label || 'Service'}`)}`, 'END:VEVENT');
  }
  for (const k of tasks.data ?? []) {
    const end = new Date(new Date(k.due_at).getTime() + 30 * 6e4).toISOString();
    lines.push('BEGIN:VEVENT', `UID:task-${k.id}@relio`, `DTSTAMP:${now}`, `DTSTART:${stamp(k.due_at)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(`${k.status === 'terminee' ? '✓ ' : ''}Tâche : ${k.title}`)}`,
      `DESCRIPTION:${esc(`${name.get(k.company_id)}${k.description ? ` — ${k.description}` : ''}`)}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.map(fold).join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, max-age=300', 'Content-Disposition': 'inline; filename="relio.ics"' },
  });
});
