# Notes for anyone (or any tool) editing this shop

- This repository is public. Never add supplier or marketplace names, links or listing IDs, not in code, file names, comments or documents. The owner keeps that list privately.
- Name photos by item number: `img/products/TDD-601.webp` (1000 px) and `TDD-601-s.webp` (480 px).
- Give every product a short, readable name, a real colour, and at least one fact. Suits, shoes and shirts need `sizes`.
- State only what is confirmed. Write "to be confirmed" where it is not.
- Never add invented reviews, discounts or stock warnings.
- Check changes at 320, 390, 820 and 1366 px wide.
- `js/products.js` fills an empty shop: after changing it, run `node tools/products-sql.mjs`. Once the shop is live, products are edited in the dashboard instead.
- The dashboard is `js/admin.js` and `css/admin.css`. What protects it is `supabase/admin.sql`: every function there must call `need_admin()` first. Escape everything customers typed.
- Before committing any change in `js/` or `css/`, run `node tools/stamp.mjs`. Without it, visitors can get new pages with old code. It also writes every public page and `sitemap.xml` again (`tools/pages.mjs`). Commit those files too, and never edit them by hand.
- Page addresses, titles, descriptions and category texts are in `js/routes.js`. Link to public pages with their address (`shop/suits/`, or `L("item-" + slug)`), and to private pages with `#`.
- Never commit the Supabase secret or `service_role` key, database passwords, customer data or links to shared drives.
- Prices, sizes and totals are checked in `supabase/schema.sql`. Never trust totals sent by the browser.
