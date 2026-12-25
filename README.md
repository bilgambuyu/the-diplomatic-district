# The Diplomatic District

Online shop for formalwear: tie sets, shoes, shirts, watches, scarves, glasses and accessories, for people who work in international organizations, permanent missions and embassies.

**Status: preview.** Prices, delivery terms and product details are samples. The checkout is a trial and takes no orders or payments.

## Run it

Plain HTML, CSS and JavaScript, with no build step.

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
