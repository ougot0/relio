// Connecteur Claude (serveur MCP, transport HTTP « streamable », sans état).
// Authentification : OAuth 2.1 de Supabase Auth. Chaque requête s'exécute avec le jeton
// de l'utilisateur : la RLS limite tout à ses entreprises et à ses autorisations.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import catalog from './catalog.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const RESOURCE = `${URL_}/functions/v1/mcp`;
const META = `${RESOURCE}/.well-known/oauth-protected-resource`;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, mcp-protocol-version, mcp-session-id',
  'Access-Control-Expose-Headers': 'WWW-Authenticate, Mcp-Session-Id',
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors, ...extra } });

type Cat = { label: string; fields: string[] };
const CATS = catalog.categories as Record<string, Cat>;
const TRADES = catalog.trades as Record<string, { label: string; categories: string[] }>;

const str = (description: string) => ({ type: 'string', description });
const uuid = (description: string) => ({ type: 'string', format: 'uuid', description });
const contentProps = {
  text: str('Description / introduction (texte libre)'),
  fields: { type: 'object', additionalProperties: { type: 'string' }, description: 'Champs d\'information (ex. Rendement, Allergènes, Client…)' },
  ingredients: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, qty: { type: 'string' }, unit: { type: 'string' } }, required: ['name'] }, description: 'Ingrédients ou pièces : nom, quantité, unité' },
  steps: { type: 'array', items: { type: 'string' }, description: 'Étapes, dans l\'ordre' },
  checklist: { type: 'array', items: { type: 'string' }, description: 'Points de contrôle' },
};

const TOOLS = [
  { name: 'list_companies', description: 'Liste les entreprises Relio de l\'utilisateur, avec son rôle, les métiers et les catégories de bibliothèque disponibles.', inputSchema: { type: 'object', properties: {} } },
  { name: 'search', description: 'Recherche globale dans une entreprise (fiches, tâches, messages, consignes).', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), query: str('Texte recherché') }, required: ['company_id', 'query'] } },
  { name: 'list_library_items', description: 'Liste les fiches de la bibliothèque (recettes, fiches techniques, procédures…), éventuellement d\'une catégorie.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), category: str('Clé de catégorie (voir list_companies)') }, required: ['company_id'] } },
  { name: 'get_library_item', description: 'Lit une fiche complète (texte, ingrédients, étapes, check-list, champs).', inputSchema: { type: 'object', properties: { id: uuid('Fiche') }, required: ['id'] } },
  { name: 'create_library_item', description: 'Crée une fiche (ex. une recette) dans une catégorie. Structurer : ingrédients avec quantités et unités, étapes numérotées, champs utiles. Une version est enregistrée dans l\'historique.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), category: str('Clé de catégorie (voir list_companies)'), title: str('Titre'), ...contentProps }, required: ['company_id', 'category', 'title'] } },
  { name: 'update_library_item', description: 'Modifie une fiche. Seules les parties fournies sont remplacées. L\'ancienne version reste dans l\'historique.', inputSchema: { type: 'object', properties: { id: uuid('Fiche'), title: str('Nouveau titre'), ...contentProps, important: { type: 'boolean', description: 'Modification importante : notifie l\'équipe' }, note: str('Note de modification') }, required: ['id'] } },
  { name: 'create_category', description: 'Crée une catégorie personnalisée dans la bibliothèque.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), label: str('Nom de la catégorie') }, required: ['company_id', 'label'] } },
  { name: 'list_tasks', description: 'Liste les tâches d\'une entreprise.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), status: { type: 'string', enum: ['a_faire', 'en_cours', 'terminee'] } }, required: ['company_id'] } },
  { name: 'create_task', description: 'Crée une tâche.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), title: str('Titre'), description: str('Description'), priority: { type: 'string', enum: ['basse', 'normale', 'haute', 'urgente'] }, due_at: str('Échéance ISO 8601'), assignee_id: uuid('Responsable (user_id, voir list_members)') }, required: ['company_id', 'title'] } },
  { name: 'update_task', description: 'Change le statut, la priorité ou le responsable d\'une tâche.', inputSchema: { type: 'object', properties: { id: uuid('Tâche'), status: { type: 'string', enum: ['a_faire', 'en_cours', 'terminee'] }, priority: { type: 'string', enum: ['basse', 'normale', 'haute', 'urgente'] }, assignee_id: uuid('Responsable') }, required: ['id'] } },
  { name: 'list_members', description: 'Liste les membres d\'une entreprise (nom, rôle, user_id).', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise') }, required: ['company_id'] } },
  { name: 'list_channels', description: 'Liste les canaux de discussion.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise') }, required: ['company_id'] } },
  { name: 'read_messages', description: 'Lit les derniers messages d\'un canal.', inputSchema: { type: 'object', properties: { channel_id: uuid('Canal'), limit: { type: 'integer', minimum: 1, maximum: 100 } }, required: ['channel_id'] } },
  { name: 'post_message', description: 'Publie un message texte dans un canal, au nom de l\'utilisateur.', inputSchema: { type: 'object', properties: { channel_id: uuid('Canal'), body: str('Message') }, required: ['channel_id', 'body'] } },
  { name: 'create_handover', description: 'Transmet une consigne à l\'équipe suivante.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), body: str('Consigne'), shift: str('Équipe / service (ex. Soir)') }, required: ['company_id', 'body'] } },
];

function content(a: Record<string, unknown>) {
  const c: Record<string, unknown> = {};
  if (a.text !== undefined) c.text = a.text;
  if (a.fields !== undefined) c.fields = a.fields;
  if (a.ingredients !== undefined) c.ingredients = (a.ingredients as { name: string; qty?: string; unit?: string }[]).map((i) => ({ name: i.name, qty: i.qty ?? '', unit: i.unit ?? '' }));
  if (a.steps !== undefined) c.steps = a.steps;
  if (a.checklist !== undefined) c.checklist = (a.checklist as string[]).map((label) => ({ label }));
  return c;
}

async function must<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

async function call(db: SupabaseClient, uid: string, name: string, a: Record<string, any>): Promise<unknown> {
  switch (name) {
    case 'list_companies': {
      const companies = await must(db.from('companies').select('id, name, trades, memberships(role, user_id), library_categories(id, label)'));
      return (companies as any[]).map((c) => {
        const keys = [...new Set((c.trades as string[]).flatMap((t) => TRADES[t]?.categories ?? []))];
        return {
          id: c.id, name: c.name, my_role: c.memberships.find((m: any) => m.user_id === uid)?.role,
          trades: (c.trades as string[]).map((t) => TRADES[t]?.label ?? t),
          categories: [
            ...keys.map((k) => ({ key: k, label: CATS[k]?.label ?? k, suggested_fields: CATS[k]?.fields ?? [] })),
            ...c.library_categories.map((x: any) => ({ key: `c_${x.id}`, label: x.label, custom: true })),
          ],
        };
      });
    }
    case 'search': return must(db.rpc('search_all', { p_company: a.company_id, q: a.query }));
    case 'list_library_items': {
      let q = db.from('library_items').select('id, category, title, version, updated_at').eq('company_id', a.company_id).order('title');
      if (a.category) q = q.eq('category', a.category);
      return must(q);
    }
    case 'get_library_item': return must(db.from('library_items').select('*').eq('id', a.id).single());
    case 'create_library_item':
      return must(db.from('library_items').insert({ company_id: a.company_id, category: a.category, title: a.title, content: content(a) }).select('id, title, version').single());
    case 'update_library_item': {
      const cur = await must(db.from('library_items').select('title, content, version').eq('id', a.id).single()) as any;
      const data = await must(db.from('library_items')
        .update({ title: a.title ?? cur.title, content: { ...cur.content, ...content(a), _important: !!a.important, _note: a.note || undefined } })
        .eq('id', a.id).eq('version', cur.version).select('id, title, version'));
      if (!(data as unknown[]).length) throw new Error('La fiche a été modifiée entre-temps ou vous n\'avez pas l\'autorisation. Relisez-la puis réessayez.');
      return (data as unknown[])[0];
    }
    case 'create_category': return must(db.from('library_categories').insert({ company_id: a.company_id, label: a.label }).select('id, label').single());
    case 'list_tasks': {
      let q = db.from('tasks').select('id, title, description, priority, status, due_at, assignee_id').eq('company_id', a.company_id).order('created_at', { ascending: false }).limit(100);
      if (a.status) q = q.eq('status', a.status);
      return must(q);
    }
    case 'create_task': {
      const { company_id, title, description, priority, due_at, assignee_id } = a;
      return must(db.from('tasks').insert({ company_id, title, description: description ?? '', priority, due_at, assignee_id }).select('id, title').single());
    }
    case 'update_task': {
      const patch: Record<string, unknown> = {};
      for (const k of ['status', 'priority', 'assignee_id']) if (a[k] !== undefined) patch[k] = a[k];
      const data = await must(db.from('tasks').update(patch).eq('id', a.id).select('id, title, status'));
      if (!(data as unknown[]).length) throw new Error('Tâche introuvable ou modification non autorisée.');
      return (data as unknown[])[0];
    }
    case 'list_members':
      return must(db.from('memberships').select('user_id, role, profile:profiles(first_name, last_name)').eq('company_id', a.company_id));
    case 'list_channels': return must(db.from('channels').select('id, name, is_general').eq('company_id', a.company_id).order('name'));
    case 'read_messages':
      return must(db.from('messages').select('id, author_id, kind, body, attachment_name, pinned, created_at').eq('channel_id', a.channel_id).order('created_at', { ascending: false }).limit(a.limit ?? 30));
    case 'post_message': {
      const ch = await must(db.from('channels').select('company_id').eq('id', a.channel_id).single()) as any;
      return must(db.from('messages').insert({ company_id: ch.company_id, channel_id: a.channel_id, body: a.body }).select('id, created_at').single());
    }
    case 'create_handover':
      return must(db.from('handovers').insert({ company_id: a.company_id, body: a.body, shift: a.shift ?? '' }).select('id').single());
    default: throw new Error(`Outil inconnu : ${name}`);
  }
}

Deno.serve(async (req) => {
  const path = new URL(req.url).pathname;
  if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' } });
  if (path.includes('/.well-known/oauth-protected-resource')) {
    return json({ resource: RESOURCE, authorization_servers: [`${URL_}/auth/v1`], scopes_supported: ['openid', 'email', 'profile'], resource_name: 'Relio' });
  }

  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const db = createClient(URL_, ANON, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user } } = token ? await db.auth.getUser(token) : { data: { user: null } };
  if (!user) {
    return json({ error: 'unauthorized' }, 401, { 'WWW-Authenticate': `Bearer resource_metadata="${META}"` });
  }
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, { Allow: 'POST' });

  const msg = await req.json().catch(() => null);
  const handle = async (m: any) => {
    if (!m || m.id === undefined) return null; // notification : pas de réponse
    const ok = (result: unknown) => ({ jsonrpc: '2.0', id: m.id, result });
    switch (m.method) {
      case 'initialize':
        return ok({
          protocolVersion: m.params?.protocolVersion ?? '2025-06-18',
          capabilities: { tools: {} },
          serverInfo: { name: 'Relio', version: '1.0.0' },
          instructions: 'Relio : espace interne d\'une entreprise (recettes, fiches techniques, procédures, tâches, consignes, messagerie). Commencez par list_companies pour connaître les entreprises et les clés de catégories. Rédigez en français.',
        });
      case 'ping': return ok({});
      case 'tools/list': return ok({ tools: TOOLS });
      case 'tools/call':
        try {
          const out = await call(db, user.id, m.params?.name, m.params?.arguments ?? {});
          return ok({ content: [{ type: 'text', text: JSON.stringify(out, null, 1) }] });
        } catch (e) {
          return ok({ content: [{ type: 'text', text: `Erreur : ${(e as Error).message}` }], isError: true });
        }
      default: return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Method not found' } };
    }
  };

  if (Array.isArray(msg)) {
    const out = (await Promise.all(msg.map(handle))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: cors });
  }
  const out = await handle(msg);
  return out ? json(out) : new Response(null, { status: 202, headers: cors });
});
