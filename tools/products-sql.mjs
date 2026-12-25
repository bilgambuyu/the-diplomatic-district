// Writes supabase/products.sql from js/products.js. Run after changing products: node tools/products-sql.mjs
import fs from "node:fs";
const P = new Function(fs.readFileSync(new URL("../js/products.js", import.meta.url), "utf8") + ";return { PRODUCTS, SAMPLE_DELIVERY }")();
const q = s => `'${String(s).replace(/'/g, "''")}'`, sell = P.PRODUCTS.filter(p => p.price != null), D = P.SAMPLE_DELIVERY, c = n => Math.round(n * 100);
fs.writeFileSync(new URL("../supabase/products.sql", import.meta.url), `-- Made by tools/products-sql.mjs. Run in Supabase > SQL Editor whenever products or prices change.
begin;
update public.products set active = false where true;
insert into public.products (sku, name, price_cents, sizes, active) values
${sell.map(p => `  (${q(p.sku)}, ${q(p.name)}, ${c(p.price)}, ${p.sizes ? `array[${p.sizes.map(q).join(", ")}]` : "'{}'"}, true)`).join(",\n")}
on conflict (sku) do update set name = excluded.name, price_cents = excluded.price_cents, sizes = excluded.sizes, active = true;
update public.shop_settings set standard_cents = ${c(D.standard)}, express_cents = ${c(D.express)}, free_from_cents = ${c(D.freeFrom)} where id;
commit;
`);
console.log(`${sell.length} products written`);
