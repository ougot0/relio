// Régénère supabase/functions/mcp/catalog.ts depuis src/trades : npx tsx scripts/gen-mcp-catalog.ts
import { writeFileSync } from 'node:fs';
import { CATEGORIES, TRADES } from '../src/trades';

const categories = Object.fromEntries(Object.values(CATEGORIES).map((c) => [c.key, { label: c.label, fields: c.fields ?? [] }]));
const trades = Object.fromEntries(TRADES.map((t) => [t.key, { label: t.label, categories: t.categories }]));
writeFileSync('supabase/functions/mcp/catalog.ts', `// Généré depuis src/trades (catégories et métiers).\nexport default ${JSON.stringify({ categories, trades })};\n`);
