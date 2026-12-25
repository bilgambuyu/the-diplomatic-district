# Notes for anyone (or any tool) editing this shop

- This repository is public. Never add supplier or marketplace names, links or listing IDs, not in code, file names, comments or documents. The owner keeps that list privately.
- Name photos by item number: `img/products/TDD-601.webp` (1000 px) and `TDD-601-s.webp` (480 px).
- Give every product a short, readable name, a real colour, and at least one fact. Suits, shoes and shirts need `sizes`.
- State only what is confirmed. Write "to be confirmed" where it is not.
- Never add invented reviews, discounts or stock warnings.
- Check changes at 320, 390, 820 and 1366 px wide.
- After changing products or prices, run `node tools/products-sql.mjs` and run the new `supabase/products.sql` in Supabase.
- Never commit the Supabase secret or `service_role` key, database passwords, customer data or links to shared drives.
- Prices, sizes and totals are checked in `supabase/schema.sql`. Never trust totals sent by the browser.
