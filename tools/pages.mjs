// Writes one real page per product, category and article, plus sitemap.xml: node tools/pages.mjs
// Run it after changing products, texts, js/ or index.html (tools/stamp.mjs runs it for you).
// The pages are drawn by the shop's own code, so search engines get exactly what customers see.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url)), read = f => fs.readFileSync(path.join(root, f), "utf8");
const template = read("index.html");

/* a stand-in browser: just enough for the shop to write its pages into */
const made = {}, stub = (own = {}) => new Proxy(function () {}, {
  get: (_, k) => k in own ? own[k] : k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? function* () {} : k === "then" ? undefined : (own[k] = stub()),
  set: (_, k, v) => { own[k] = v; return true; }, apply: () => stub(), construct: () => stub()
});
const el = s => made[s] ||= stub({ innerHTML: "", isConnected: false, firstElementChild: null });
const view = el("#view"), title = () => ({ textContent: (view.innerHTML.match(/<h1[^>]*>(.*?)<\/h1>/s) || [])[1] || "", focus() {} });
const location = { pathname: "/", hash: "", search: "", origin: "https://shop.example" };
const env = {
  document: { querySelector: s => s === "base" ? { href: "https://shop.example/" } : s === "h1" ? title() : el(s), querySelectorAll: () => [], addEventListener() {}, createElement: () => stub(), head: stub(), body: stub(), documentElement: stub(), currentScript: null, activeElement: null },
  window: {}, location, history: { replaceState() {}, pushState() {} }, matchMedia: () => stub({ matches: true }), addEventListener() {}, setTimeout() {}, requestAnimationFrame() {}, scrollTo() {}, scrollY: 0, innerHeight: 900, innerWidth: 1366,
  localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, navigator: { userAgent: "" }, Element: class {}, IntersectionObserver: class { observe() {} disconnect() {} unobserve() {} }, fetch: () => new Promise(() => {}), out: {}
};
view.querySelector = s => s === "h1" ? title() : el(s); view.querySelectorAll = () => [];
let code = ["routes", "config", "products", "accounts", "account-pages", "product-help", "motion", "help", "store"].map(f => read(`js/${f}.js`)).join("\n");
code = code.replace(/\}\s*$/, "\nout.route = route; out.hero = drawHero; }\nObject.assign(out, { Routes, pageInfo, cleanPhotos, PRODUCTS, CATEGORIES, CODES, SITE });");
new Function(...Object.keys(env), code)(...Object.values(env));
const { route, hero, Routes, pageInfo, cleanPhotos, PRODUCTS, CATEGORIES, CODES, SITE } = env.out;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fill = (html, name, text) => { const r = new RegExp(`<!--${name}-->[\\s\\S]*?<!--/${name}-->`); if (!r.test(html)) throw new Error(`index.html has lost its ${name} marker`); return html.replace(r, () => `<!--${name}-->${text}<!--/${name}-->`); };
function head(i) {
  if (!i) return `<title>Page not found | The Diplomatic District</title>\n<meta name="robots" content="noindex">`;
  return `<title>${esc(i.title)}</title>
<meta name="description" content="${esc(i.text)}">
<link rel="canonical" href="${i.url}">
<meta property="og:site_name" content="The Diplomatic District">
<meta property="og:locale" content="en_GB">
<meta property="og:type" content="${i.type}">
<meta property="og:title" content="${esc(i.title)}">
<meta property="og:description" content="${esc(i.text)}">
<meta property="og:url" content="${i.url}">
<meta property="og:image" content="${esc(i.image)}">
<meta name="twitter:card" content="${i.image.endsWith("share.jpg") ? "summary_large_image" : "summary"}">${i.data ? `\n<script type="application/ld+json" id="data">${JSON.stringify(i.data).replace(/</g, "\\u003c")}</script>` : ""}`;
}
function page(h) {
  location.pathname = "/" + (Routes.path(h) ?? "404-page/x/y/"); view.innerHTML = ""; route();
  let body = view.innerHTML; if (!body) throw new Error(`${h} came out empty`);
  if (body.includes(`<div id="results"></div>`)) body = body.replace(`<div id="results"></div>`, () => `<div id="results">${el("#results").innerHTML}</div>`);
  if (h !== "not-found" && body.includes("We can’t find that page")) throw new Error(`${h} is not a page`);
  const deep = (Routes.path(h) || "").split("/").length - 1, home = h === "home"; if (home) hero();
  let html = fill(fill(template, "seo", "\n" + head(h === "not-found" ? null : pageInfo(h)) + "\n"), "page", body);
  for (const [n, s] of [["swatches", "#swatches"], ["buy", "#heroBuy"]]) html = fill(html, n, home ? el(s).innerHTML : "");
  html = fill(html, "bust", home ? el("#bust").innerHTML : "");
  if (home) return html;
  return html.replace(`<base href="./">`, `<base href="${h === "not-found" ? "/" : "../".repeat(deep)}">`).replace(`<section class="hero" id="hero">`, `<section class="hero" id="hero" hidden>`).replace(`href="#main"`, `href="${Routes.path(h) ?? ""}#main"`)
    .replace(`<!DOCTYPE html>`, `<!DOCTYPE html>\n<!-- Written by tools/pages.mjs. Change index.html or js/, not this file. -->`);
}

const names = ["home", "shop", ...CATEGORIES.filter(c => PRODUCTS.some(p => p.cat === c.id)).map(c => `shop-${c.id}`), "dress-codes", ...CODES.map(c => `for-${c.id}`), "reception-guide", ...PRODUCTS.map(p => `item-${p.slug}`), "delivery", "help", "faq", "imprint", "privacy", "terms"];
const pages = names.map(h => [h, page(h)]), lost = page("not-found");
for (const d of ["shop", "products", "dress-codes", "guides", "delivery", "help", "faq", "imprint", "privacy", "terms"]) fs.rmSync(path.join(root, d), { recursive: true, force: true });
for (const [h, html] of pages) { const at = path.join(root, decodeURIComponent(Routes.path(h)), "index.html"); fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, html); }
fs.writeFileSync(path.join(root, "404.html"), lost);
const pics = h => { const p = PRODUCTS.find(x => `item-${x.slug}` === h); return p ? cleanPhotos(p).map(f => `<image:image><image:loc>${esc(/^https?:/.test(f) ? f : SITE + f)}</image:loc></image:image>`).join("") : ""; };
fs.writeFileSync(path.join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${names.map(h => `<url><loc>${SITE}${Routes.path(h)}</loc>${pics(h)}</url>`).join("\n")}\n</urlset>\n`);
console.log(`${pages.length} pages and sitemap.xml written`);
