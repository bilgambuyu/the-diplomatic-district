// Writes supabase/products.sql from js/products.js: node tools/products-sql.mjs
// It fills an empty shop. Once the shop is live, products are changed in the dashboard and this file never overwrites them.
import fs from "node:fs";
const P = new Function(fs.readFileSync(new URL("../js/products.js", import.meta.url), "utf8") + ";return { PRODUCTS, SAMPLE_DELIVERY }")();
const q = s => `'${String(s).replace(/'/g, "''")}'`, sell = P.PRODUCTS.filter(p => p.price != null), D = P.SAMPLE_DELIVERY, c = n => Math.round(n * 100);
const data = ({ sku, name, price, sizes, ...d }) => q(JSON.stringify(d));
fs.writeFileSync(new URL("../supabase/products.sql", import.meta.url), `-- Made by tools/products-sql.mjs. Run once in Supabase > SQL Editor, after schema.sql and admin.sql.
-- Safe to run again: it adds missing products and leaves the ones you have edited alone.
begin;
update public.shop_settings set standard_cents = ${c(D.standard)}, express_cents = ${c(D.express)}, free_from_cents = ${c(D.freeFrom)} where id and not exists (select 1 from public.products);
insert into public.products (sku, name, price_cents, sizes, position, data) values
${sell.map((p, i) => `  (${q(p.sku)}, ${q(p.name)}, ${c(p.price)}, ${p.sizes ? `array[${p.sizes.map(q).join(", ")}]` : "'{}'"}, ${i + 1}, ${data(p)})`).join(",\n")}
on conflict (sku) do update set position = excluded.position, data = excluded.data where products.data = '{}';
commit;
`);
console.log(`${sell.length} products written`);
