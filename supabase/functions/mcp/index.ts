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
  fields: { type: 'object', additionalProperties: { type: 'string' }, description: 'Champs d\'information (ex. Rendement, Client, Téléphone, Adresse…)' },
  ingredients: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, qty: { type: 'string' }, unit: { type: 'string' } }, required: ['name'] }, description: 'Ingrédients ou pièces : nom, quantité, unité' },
  steps: { type: 'array', items: { type: 'string' }, description: 'Étapes, dans l\'ordre' },
  checklist: { type: 'array', items: { type: 'string' }, description: 'Points de contrôle' },
  allergens: { type: 'array', items: { type: 'string' }, description: 'Allergènes (14 allergènes UE, ex. Gluten, Lait, Œufs, Fruits à coque)' },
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
  { name: 'list_equipments', description: 'Liste les équipements suivis en température (frigos, congélateurs, maintien au chaud) avec plage autorisée.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise') }, required: ['company_id'] } },
  { name: 'list_temperatures', description: 'Derniers relevés de température (HACCP), avec conformité.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), limit: { type: 'integer', minimum: 1, maximum: 200 } }, required: ['company_id'] } },
  { name: 'record_temperature', description: 'Enregistre un relevé de température pour un équipement. Hors plage, les responsables sont alertés.', inputSchema: { type: 'object', properties: { equipment_id: uuid('Équipement'), value: { type: 'number', description: '°C' }, note: str('Note') }, required: ['equipment_id', 'value'] } },
  { name: 'list_checklists', description: 'Liste les check-lists (ouverture, fermeture, nettoyage…) et les points cochés pour la période en cours.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise') }, required: ['company_id'] } },
  { name: 'list_products', description: 'Produits en stock avec DLC (traçabilité).', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), all: { type: 'boolean', description: 'Inclure consommés/jetés' } }, required: ['company_id'] } },
  { name: 'add_product', description: 'Ajoute un produit avec sa DLC (date limite de consommation).', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), name: str('Produit'), dlc: str('DLC AAAA-MM-JJ'), lot: str('Lot'), quantity: str('Quantité'), origin: str('Origine / fournisseur') }, required: ['company_id', 'name', 'dlc'] } },
  { name: 'list_shifts', description: 'Planning de l\'équipe sur une période.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), from: str('Début ISO 8601'), to: str('Fin ISO 8601') }, required: ['company_id'] } },
  { name: 'create_shift', description: 'Planifie un service pour un membre (nécessite la permission planning).', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), user_id: uuid('Membre'), starts_at: str('Début ISO 8601'), ends_at: str('Fin ISO 8601'), label: str('Libellé (ex. Matin, Pâtisserie)') }, required: ['company_id', 'user_id', 'starts_at', 'ends_at'] } },
  { name: 'list_stock', description: 'Liste les produits en stock : quantité, unité, seuil d\'alerte, stock idéal, quantité à recommander, prix, fournisseur.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise') }, required: ['company_id'] } },
  { name: 'add_stock_item', description: 'Ajoute un produit au stock (nécessite la permission de configuration). Prix facultatif.', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise'), name: str('Produit'), unit: { type: 'string', enum: ['kg', 'g', 'L', 'cl', 'ml', 'pièce', 'carton', 'bouteille', 'sachet', 'boîte'] }, quantity: { type: 'number', description: 'Quantité en stock' }, min_quantity: { type: 'number', description: 'Seuil d\'alerte' }, par_quantity: { type: 'number', description: 'Stock idéal' }, price: { type: 'number', description: 'Prix par unité (€)' }, category: str('Catégorie') }, required: ['company_id', 'name'] } },
  { name: 'stock_movement', description: 'Enregistre un mouvement de stock : entree (livraison), sortie (utilisation), perte, inventaire (quantité comptée).', inputSchema: { type: 'object', properties: { item_id: uuid('Produit'), kind: { type: 'string', enum: ['entree', 'sortie', 'perte', 'inventaire'] }, quantity: { type: 'number' }, note: str('Note') }, required: ['item_id', 'kind', 'quantity'] } },
  { name: 'list_suppliers', description: 'Liste les fournisseurs (nom, contact, téléphone, e-mail).', inputSchema: { type: 'object', properties: { company_id: uuid('Entreprise') }, required: ['company_id'] } },
];

function content(a: Record<string, unknown>) {
  const c: Record<string, unknown> = {};
  if (a.text !== undefined) c.text = a.text;
  if (a.fields !== undefined) c.fields = a.fields;
  if (a.ingredients !== undefined) c.ingredients = (a.ingredients as { name: string; qty?: string; unit?: string }[]).map((i) => ({ name: i.name, qty: i.qty ?? '', unit: i.unit ?? '' }));
  if (a.steps !== undefined) c.steps = a.steps;
  if (a.allergens !== undefined) c.allergens = a.allergens;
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
    case 'list_equipments': return must(db.from('equipments').select('id, name, kind, min_temp, max_temp').eq('company_id', a.company_id).order('name'));
    case 'list_temperatures': return must(db.from('temperature_logs').select('id, equipment_id, value, ok, note, author_id, created_at').eq('company_id', a.company_id).order('created_at', { ascending: false }).limit(a.limit ?? 50));
    case 'record_temperature': {
      const eq = await must(db.from('equipments').select('company_id').eq('id', a.equipment_id).single()) as any;
      return must(db.from('temperature_logs').insert({ company_id: eq.company_id, equipment_id: a.equipment_id, value: a.value, note: a.note ?? '' }).select('id, ok').single());
    }
    case 'list_checklists': {
      const lists = await must(db.from('checklists').select('id, title, frequency, items').eq('company_id', a.company_id).order('title')) as any[];
      const since = new Date(Date.now() - 32 * 864e5).toISOString().slice(0, 10);
      const checks = await must(db.from('checklist_checks').select('checklist_id, period, item, user_id, created_at').eq('company_id', a.company_id).gte('period', since));
      return { checklists: lists, checks };
    }
    case 'list_products': {
      let q = db.from('products').select('id, name, lot, quantity, origin, made_on, dlc, status').eq('company_id', a.company_id).order('dlc');
      if (!a.all) q = q.eq('status', 'en_cours');
      return must(q);
    }
    case 'add_product': return must(db.from('products').insert({ company_id: a.company_id, name: a.name, dlc: a.dlc, lot: a.lot ?? '', quantity: a.quantity ?? '', origin: a.origin ?? '' }).select('id').single());
    case 'list_shifts': {
      const from = a.from ?? new Date(Date.now() - 864e5).toISOString();
      const to = a.to ?? new Date(Date.now() + 14 * 864e5).toISOString();
      return must(db.from('shifts').select('id, user_id, starts_at, ends_at, label').eq('company_id', a.company_id).gte('starts_at', from).lte('starts_at', to).order('starts_at'));
    }
    case 'create_shift': return must(db.from('shifts').insert({ company_id: a.company_id, user_id: a.user_id, starts_at: a.starts_at, ends_at: a.ends_at, label: a.label ?? '' }).select('id').single());
    case 'list_stock': {
      const items = await must(db.from('stock_items').select('id, name, category, unit, quantity, min_quantity, par_quantity, price, supplier:suppliers(name)').eq('company_id', a.company_id).order('name')) as any[];
      return items.map((i) => ({ ...i, to_order: i.par_quantity != null && i.par_quantity > 0 ? Math.max(i.par_quantity - i.quantity, 0) : (i.min_quantity > 0 && i.quantity <= i.min_quantity ? i.min_quantity * 2 - i.quantity : 0) }));
    }
    case 'add_stock_item': {
      const it = await must(db.from('stock_items').insert({ company_id: a.company_id, name: a.name, unit: a.unit ?? 'kg', min_quantity: a.min_quantity ?? 0, par_quantity: a.par_quantity ?? null, price: a.price ?? null, category: a.category ?? '' }).select('id, name').single()) as any;
      if (a.quantity) await must(db.from('stock_movements').insert({ company_id: a.company_id, item_id: it.id, kind: 'inventaire', quantity: a.quantity, note: 'Stock initial' }).select('id'));
      return it;
    }
    case 'stock_movement': {
      const it = await must(db.from('stock_items').select('company_id').eq('id', a.item_id).single()) as any;
      return must(db.from('stock_movements').insert({ company_id: it.company_id, item_id: a.item_id, kind: a.kind, quantity: a.quantity, note: a.note ?? '' }).select('id, before, after').single());
    }
    case 'list_suppliers': return must(db.from('suppliers').select('id, name, contact, phone, email, notes').eq('company_id', a.company_id).order('name'));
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
          serverInfo: { name: 'Relio', version: '1.2.0' },
          instructions: 'Relio : espace interne d\'une entreprise (recettes, fiches techniques, procédures, tâches, consignes, messagerie, opérations : températures, check-lists, DLC, planning, stock et fournisseurs). Commencez par list_companies pour connaître les entreprises et les clés de catégories. Rédigez en français.',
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
