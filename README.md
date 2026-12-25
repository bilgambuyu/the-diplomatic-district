# The Diplomatic District

Online shop for formalwear: tie sets, pocket squares, scarves, watches and glasses, for people who work in international organizations, permanent missions and embassies.

**Status: preview.** Prices, delivery terms and product pictures are samples. The checkout is a trial and takes no orders or payments.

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
| `js/art.js` | Drawn product pictures, used until photos are added |
| `js/store.js` | Pages, search, filters, bag, checkout and withdrawal form |
| `img/` | Logos used on the site |
| `brand/` | Full logo set in SVG and PNG |

## Source attribution

The currently pictured catalogue items use locally stored reference images from Temu listings supplied for this preview. Each product page links visibly to its source listing. Confirm that you have permission to use each image and product description before launch; replace them with licensed or original assets where necessary.

## Add a product photo

Put the files in `img/products/` and list them on the product in `js/products.js`:

    photos: ["img/products/TDD-101.jpg", "img/products/TDD-101-close.jpg"]

## Before launch

- Confirm product details and set real prices
- Add product photos that the shop has the right to use
- Fill in `maker` and `responsible` for every product
- Connect payment, order emails and the withdrawal form
- Complete the imprint, privacy and terms pages
- Remove the preview notice in `index.html`

## Brand colours

Navy `#12204A`, brass `#E9B24A`
