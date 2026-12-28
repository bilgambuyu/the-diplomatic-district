# The Diplomatic District

Online shop for formalwear: tie sets, shoes, shirts, watches, scarves, glasses and accessories, for people who work in international organizations, permanent missions and embassies.

**Status: preview.** Prices, delivery terms and product details are samples. The checkout is a trial and takes no orders or payments.

## Run it

Plain HTML, CSS and JavaScript. After a change, run `node tools/stamp.mjs`: it writes one page per product, category and article, so search engines can list them.

    python3 -m http.server 8000

Then open http://localhost:8000. Any static web host can serve this folder.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | Page frame, header and footer |
| `css/store.css` | All styles |
| `js/products.js` | Products, categories, prices, delivery terms and dress codes |
| `js/store.js` | Pages, search, filters, bag, checkout and withdrawal form |
| `img/` | Logos and product photos |
| `brand/` | Full logo set in SVG and PNG |

## Search engines

Every public page has its own address, title, description and product data. `js/routes.js` holds the texts, `tools/pages.mjs` writes the pages and `sitemap.xml`. `_redirects` and `_headers` are settings for Netlify. Prices changed in the dashboard show in the shop at once; run `node tools/stamp.mjs` after changing `js/products.js` to match, so the saved pages agree.

## Photo rights

The product photos are for this preview. Confirm that the shop has permission to use each one, or replace it with an original photo, before launch.

## Add a product photo

Save each photo as WebP in two square sizes, `TDD-101.webp` (1000 px) and `TDD-101-s.webp` (480 px), in `img/products/`. List the large one on the product in `js/products.js`:

    photos: ["img/products/TDD-101.webp"]

## Before launch

- Confirm product details, and set real prices and sizes
- Add product photos that the shop has the right to use
- Fill in `maker` and `responsible` for every product
- Connect payment, order emails and the withdrawal form
- Complete the imprint, privacy and terms pages
- Remove the preview notice in `index.html`

## Brand colours

Navy `#12204A`, brass `#E9B24A`

## Customer accounts

Customers can register, sign in, log out, reset a password, add a profile photo and phone number, save their address and favourites, order (an account is required), see past orders, track, reorder, cancel, withdraw and delete their account.

- **Preview mode** (now): `js/config.js` is empty, so accounts and orders stay in one browser. No password is stored.
- **Real accounts**: follow `supabase/SETUP.md`. Prices and totals are then calculated in the database, and customers can only reach their own orders.

`js/accounts.js` talks to the account service, `js/account-pages.js` draws the pages, `supabase/schema.sql` holds the database and its rules.

## Motion

Animations live in `js/motion.js` and the last part of `css/store.css`. Keep them short, never looping, and off when the device asks for less motion.

## Size guide and matching pieces

`js/product-help.js` holds the size guide and which ties, shoes and watches go with each suit colour. Sizes are general EU sizes: replace them with the maker's own.

## Dashboard

Open `#admin` while signed in. It covers orders, products, customers, withdrawals and reviews. In trial mode it works on what is stored in your browser, and can show sample orders. For real use, follow `supabase/SETUP.md`.

## Help pages

Help and support, FAQ and Cancel an order are in `js/help.js`. Set `supportEmail` in `js/config.js` to show the shop's contact address. Update the answers whenever delivery, payment or returns change.
