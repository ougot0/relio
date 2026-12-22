// Scan photo du stock : lit une photo (bon de livraison, facture, étagère, réserve)
// et renvoie la liste des produits avec quantité, unité et prix éventuel.
// Appelée par l'app avec le JWT de l'utilisateur (verify_jwt = true).
// Secret requis : ANTHROPIC_API_KEY (Supabase → Edge Functions → Secrets).
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const UNITS = ['kg', 'g', 'L', 'cl', 'ml', 'pièce', 'carton', 'bouteille', 'sachet', 'boîte'];
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          quantity: { type: 'number' },
          unit: { type: 'string', enum: UNITS },
          price: { type: ['number', 'null'] },
          match: { type: ['string', 'null'] },
        },
        required: ['name', 'quantity', 'unit', 'price', 'match'],
        additionalProperties: false,
      },
    },
    note: { type: 'string' },
  },
  required: ['items', 'note'],
  additionalProperties: false,
};

const SYSTEM = `Tu aides une entreprise à mettre à jour son stock à partir d'une photo.
La photo peut être un bon de livraison, une facture, un ticket, une étagère, une réserve ou une chambre froide.
Liste chaque produit visible avec la quantité reçue ou présente.
- Document (bon, facture) : reprends les quantités livrées et le prix unitaire HT s'il est écrit, sinon price = null.
- Photo de produits : compte les unités visibles ; n'invente pas ce qui est caché. price = null.
- unit : choisis l'unité la plus naturelle parmi la liste imposée. Convertis si besoin (ex. 6 × 1 L de lait = 6 bouteille ou 6 L selon l'article existant).
- match : si le produit correspond à un article existant de la liste fournie, mets son id exact et utilise son unité ; sinon null.
- name : nom court en français, avec la marque ou le format seulement s'ils sont utiles.
- note : une phrase courte si la photo est floue, partielle ou ne contient aucun produit ; sinon chaîne vide.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) return json({ error: 'not_configured' }, 503);

  let body: { company_id?: string; image?: string; media_type?: string };
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const { company_id, image, media_type = 'image/jpeg' } = body;
  if (!company_id || !image || !/^image\/(jpeg|png|webp)$/.test(media_type)) return json({ error: 'bad_request' }, 400);
  if (image.length > 7_000_000) return json({ error: 'too_large' }, 413);

  // Client au nom de l'utilisateur : la RLS limite tout à son entreprise.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: allowed } = await db.rpc('has_perm', { cid: company_id, perm: 'ops_manage' });
  if (allowed !== true) return json({ error: 'forbidden' }, 403);
  const { data: items } = await db.from('stock_items').select('id, name, unit').eq('company_id', company_id).order('name').limit(400);
  const known = (items ?? []).map((i) => `${i.id} | ${i.name} | ${i.unit}`).join('\n') || '(aucun article)';

  const client = new Anthropic({ apiKey: key });
  try {
    const res = await client.beta.messages.create({
      model: 'claude-opus-5-6',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type, data: image } },
          { type: 'text', text: `Articles déjà en stock (id | nom | unité) :\n${known}` },
        ],
      }],
    } as never) as unknown as { stop_reason: string; content: { type: string; text?: string }[] };
    if (res.stop_reason !== 'end_turn') return json({ error: 'unreadable', reason: res.stop_reason }, 422);
    const text = res.content.filter((b) => b.type === 'text').pop()?.text ?? '';
    return json(JSON.parse(text));
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'busy' }, 429);
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return json({ error: 'bad_key' }, 503);
    if (e instanceof Anthropic.BadRequestError && /credit/i.test(e.message)) return json({ error: 'no_credit' }, 402);
    if (e instanceof SyntaxError) return json({ error: 'unreadable' }, 422);
    console.error(e);
    return json({ error: 'failed' }, 502);
  }
});
