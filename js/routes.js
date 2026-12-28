// Web addresses, page titles and descriptions. Loaded first, and also used by tools/pages.mjs.
// Public pages have their own address, so search engines can list them. Private pages (bag, account, orders,
// dashboard) stay behind "#" on the home address, so they are never listed.
// Every page has a <base> tag, so "img/..." and "shop/suits/" always start at the shop's root.
const SITE = "https://thediplomaticdistrict.com/";
const Routes = (() => {
  const tag = typeof document === "undefined" ? null : document.querySelector("base");
  if (tag) tag.href = tag.href; // Fixed now, so it stays right when the address changes later.
  const base = tag ? new URL(tag.href).pathname : "/";
  const CAT = { squares: "pocket-squares", eyewear: "glasses" }, CODE = { business: "business-attire", lounge: "lounge-suit", smart: "smart-casual", blacktie: "black-tie" };
  const back = (map, v) => Object.keys(map).find(k => map[k] === v) || v;
  const PLAIN = ["shop", "dress-codes", "delivery", "help", "faq", "imprint", "privacy", "terms"], GUIDE = "guides/diplomatic-reception/";
  // Page name to address, without the leading slash. Null means a private page.
  const path = h => {
    if (h === "home") return "";
    if (h === "reception-guide") return GUIDE;
    if (PLAIN.includes(h)) return `${h}/`;
    const [, kind, id] = h.match(/^(shop|for|item)-(.+)$/) || [];
    return kind === "shop" ? `shop/${CAT[id] || id}/` : kind === "for" ? `dress-codes/${CODE[id] || id}/` : kind === "item" ? `products/${encodeURIComponent(id)}/` : null;
  };
  // Address to page name.
  const name = p => {
    p = p.replace(/index\.html$/, "").replace(/\/*$/, "/").replace(/^\/+/, "");
    if (!p) return "home"; if (p === GUIDE) return "reception-guide";
    const [a, b, c] = p.split("/"); if (!b) return PLAIN.includes(a) ? a : a === "products" ? "shop" : "not-found";
    let id = b; try { id = decodeURIComponent(b); } catch {}
    return c ? "not-found" : a === "shop" ? `shop-${back(CAT, id)}` : a === "dress-codes" ? `for-${back(CODE, id)}` : a === "products" ? `item-${id}` : "not-found";
  };
  const read = u => { let h = u.hash.slice(1); try { h = decodeURIComponent(h); } catch {} return h && h !== "main" ? h : u.pathname.startsWith(base) ? name(u.pathname.slice(base.length)) : "not-found"; };
  return {
    base, path, read,
    url: h => { const p = path(h); return base + (p ?? "#" + h); },
    link: h => { const p = path(h); return p === "" ? "./" : p ?? "#" + h; },
    // The page a link opens inside the shop, or null when the browser should handle it.
    of(a) {
      const raw = a.getAttribute("href"); if (raw?.startsWith("#")) return raw.slice(1) || null;
      if (!raw || a.target || a.hasAttribute("download") || a.origin !== location.origin || !a.pathname.startsWith(base)) return null;
      const h = read(a); return h === "not-found" ? null : h;
    }
  };
})();
const L = Routes.link;

// Short texts above each category. State only what is true for every item in it.
const ABOUT = {
  shop: { title: "Men’s formalwear online", h1: "Everything in the shop", text: "Suits, ties, shoes, shirts and accessories for receptions, meetings and formal evenings, delivered across Austria." },
  suits: { title: "Men’s suits, single & double-breasted", h1: "Suits", text: "Single and double-breasted two-piece suits in EU sizes 48 to 58. Navy and charcoal are the safe choice for meetings and receptions. Pinstripes and lighter colours suit daytime events." },
  ties: { title: "Tie & pocket square sets", h1: "Ties & sets", text: "Ties that come with a matching pocket square, so the two always work together. Quiet patterns suit the office. Stronger colours are for evenings and celebrations." },
  shoes: { title: "Men’s dress shoes: Oxfords, loafers & monks", h1: "Shoes", text: "Oxfords, brogues, loafers and monk straps in EU sizes 39 to 46. Black lace-ups go with the most formal invitations. Loafers are for smart casual days." },
  watches: { title: "Dress watches, automatic & quartz", h1: "Watches", text: "Automatic and quartz watches that sit well with a suit. With black tie, choose the plainest one." },
  shirts: { title: "Men’s dress shirts", h1: "Shirts", text: "Dress shirts for the working day and for a jacket and tie." },
  squares: { title: "Pocket squares", h1: "Pocket squares", text: "Pocket squares for jackets and suits. Pick up one colour from your tie rather than copying it exactly." },
  scarves: { title: "Dress scarves & cravats", h1: "Scarves", text: "Necktie scarves, cravats and winter scarves. Wear a cravat with an open collar, and a winter scarf over an overcoat." },
  eyewear: { title: "Glasses frames", h1: "Glasses", text: "Frames for the office and for formal evenings, from frameless to bold black." },
  accessories: { title: "Shirt stays & formalwear accessories", h1: "Accessories", text: "Small things nobody sees that keep a shirt neat under a suit all day." }
};
const LOOK = {
  business: "Business attire for men: suit, shirt, tie & shoes", lounge: "Lounge suit dress code: what it means", cocktail: "Cocktail attire for men: what to wear", smart: "Smart casual for men: what to wear", blacktie: "Black tie dress code: what to wear"
};
const PAGE_INFO = {
  home: ["Suits & formalwear in Vienna, Austria", "Men’s formalwear for receptions, meetings and missions: suits, tie sets, shoes, shirts and watches. Based in Vienna, with delivery across Austria and 14-day returns."],
  "dress-codes": ["Dress codes explained: lounge suit, black tie & more", "What business attire, lounge suit, cocktail, smart casual and black tie mean on an invitation, in plain words, with what to wear for each."],
  "reception-guide": ["What to wear to a diplomatic reception", "How to read the dress code on an embassy or mission invitation and what to wear: suit, shirt, tie, shoes and national dress, with a short checklist."],
  delivery: ["Delivery & returns", "Delivery across Austria in 7–10 days, free standard delivery in Vienna, and 14 days after delivery to change your mind. See costs and how returns work."],
  help: ["Help and support", "Track or cancel an order, return an item or contact The Diplomatic District team in Vienna."],
  faq: ["Frequently asked questions", "Answers about ordering, card payment, delivery in Austria, returns, sizes and your account at The Diplomatic District."],
  imprint: ["Imprint", "Business and contact information for The Diplomatic District, an online formalwear shop in Vienna, Austria."],
  privacy: ["Privacy", "How The Diplomatic District collects, uses and protects personal data."],
  terms: ["Terms", "Terms for purchases from The Diplomatic District: orders, prices, payment, delivery and your right of withdrawal."]
};
// Photos with another name printed in the picture are not used in link previews, product data or the image list.
const NAMED = ["TDD-101", "TDD-102", "TDD-104", "TDD-630"], cleanPhotos = p => NAMED.includes(p.sku) || p.facts.some(f => /^Brand/.test(f[0])) ? [] : p.photos;
// What search engines and link previews see for a page. Null for private and unknown pages.
const pageInfo = h => {
  const NAME = "The Diplomatic District", at = u => /^https?:/.test(u) ? u : SITE + u, url = SITE + (Routes.path(h) ?? ""), crumbs = l => ({ "@type": "BreadcrumbList", itemListElement: l.map(([n, k], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: SITE + Routes.path(k) })) });
  const list = l => ({ "@type": "ItemList", itemListElement: l.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + Routes.path("item-" + p.slug) })) });
  const make = (title, text, graph, image) => ({ title: `${title} | ${NAME}`, text, url, image: image ? at(image) : SITE + "img/share.jpg", type: h.startsWith("item-") ? "product" : h === "reception-guide" ? "article" : "website", data: graph.length ? { "@context": "https://schema.org", "@graph": graph } : null });
  const [, kind, id] = h.match(/^(shop|for|item)-(.+)$/) || [];
  if (kind === "item") {
    const p = PRODUCTS.find(x => x.slug === id), c = p && CATEGORIES.find(x => x.id === p.cat); if (!p) return null;
    const codes = p.codes.map(x => CODES.find(y => y.id === x).name.toLowerCase()), sizes = p.sizes?.length ? ` EU sizes ${p.sizes[0]} to ${p.sizes.at(-1)}.` : "", D = SAMPLE_DELIVERY;
    const text = `${p.name}${codes.length ? ` for ${codes.length > 1 ? `${codes.slice(0, -1).join(", ")} and ${codes.at(-1)} dress codes` : `the ${codes[0]} dress code`}` : ""}.${p.cat === "shirts" ? sizes.replace("EU sizes", "Sizes") : sizes} Delivery across Austria, 14-day returns.`, full = `${text} ${p.line}`;
    return make(p.name, full.length > 165 ? text : full, [
      { "@type": "Product", name: p.name, sku: p.sku, description: p.line, color: p.colour, category: c.name, url, ...(cleanPhotos(p).length && { image: cleanPhotos(p).map(at) }),
        ...(p.price == null ? {} : { offers: { "@type": "Offer", url, price: p.price.toFixed(2), priceCurrency: "EUR", itemCondition: "https://schema.org/NewCondition", seller: { "@id": SITE + "#shop" },
          shippingDetails: { "@type": "OfferShippingDetails", shippingDestination: { "@type": "DefinedRegion", addressCountry: "AT" }, shippingRate: { "@type": "MonetaryAmount", value: (p.price >= D.freeFrom ? 0 : D.standard).toFixed(2), currency: "EUR" } }, hasMerchantReturnPolicy: { "@id": SITE + "#returns" } } }) },
      { "@type": "MerchantReturnPolicy", "@id": SITE + "#returns", applicableCountry: "AT", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 14, returnMethod: "https://schema.org/ReturnByMail", returnFees: "https://schema.org/ReturnFeesCustomerResponsibility", merchantReturnLink: SITE + "delivery/" },
      crumbs([["Shop", "shop"], [c.name, "shop-" + c.id], [p.name, h]])], cleanPhotos(p)[0]);
  }
  if (kind === "shop") { const c = CATEGORIES.find(x => x.id === id), a = ABOUT[id], l = c && PRODUCTS.filter(p => p.cat === id); return c && make(a?.title || c.name, `${a?.text || c.note} Delivery across Austria.`, [list(l), crumbs([["Shop", "shop"], [c.name, h]])], l.flatMap(cleanPhotos)[0]); }
  if (kind === "for") { const c = CODES.find(x => x.id === id), l = c && PRODUCTS.filter(p => p.codes.includes(id)); return c && make(LOOK[id] || c.name, `${c.means} See what to wear and shop the look.`, [list(l), crumbs([["Dress codes", "dress-codes"], [c.name, h]])]); }
  if (h === "shop") return make(ABOUT.shop.title, ABOUT.shop.text, [list(PRODUCTS)]);
  const i = Object.hasOwn(PAGE_INFO, h) && PAGE_INFO[h]; if (!i) return null;
  const shop = { "@type": "OnlineStore", "@id": SITE + "#shop", name: NAME, url: SITE, logo: SITE + "img/icon-512.png", image: SITE + "img/share.jpg", description: i[1], email: "support@thediplomaticdistrict.com", telephone: "+43 688 6469 7117", address: { "@type": "PostalAddress", addressLocality: "Vienna", addressCountry: "AT" }, areaServed: { "@type": "Country", name: "Austria" }, sameAs: Object.values(SHOP_CONFIG.social || {}).filter(u => /^https:/.test(u)) };
  if (!shop.sameAs.length) delete shop.sameAs;
  return make(i[0], i[1], h === "home" ? [shop, { "@type": "WebSite", "@id": SITE + "#site", name: NAME, url: SITE, inLanguage: "en", publisher: { "@id": SITE + "#shop" } }]
    : h === "reception-guide" ? [{ "@type": "Article", headline: i[0], description: i[1], image: SITE + "img/share.jpg", mainEntityOfPage: url, inLanguage: "en", datePublished: "2026-12-28", dateModified: "2026-12-28", author: { "@type": "Organization", name: NAME, url: SITE }, publisher: { "@type": "Organization", name: NAME, url: SITE } }, crumbs([["Dress codes", "dress-codes"], [i[0], h]])] : []);
};
