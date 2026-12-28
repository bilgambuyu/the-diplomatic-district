{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const eur = n => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(n);
const priceText = n => n == null ? "Price to follow" : eur(n);
const bySku = s => PRODUCTS.find(p => p.sku === s), inCat = c => PRODUCTS.filter(p => p.cat === c), view = $("#view"), hero = $("#hero");
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const okLine = l => { const p = bySku(l.sku); return p && p.price != null && (!p.sizes || p.sizes.includes(l.opt)); };
let bag, saved, seen;
const lists = () => { bag = load("tdd-bag", []).filter(okLine).map(l => bySku(l.sku).sizes ? l : { ...l, opt: "" }); saved = load("tdd-saved", []).filter(bySku); seen = load("tdd-seen", []).filter(bySku); };
lists();
const noFilt = () => ({ q: "", colour: [], code: [], cat: [], max: 0, sort: "new" });
let tryOn = "TDD-102", filt = noFilt(), form = {}, sel = { qty: 1, opt: "" };
const small = matchMedia("(max-width:1023px)"), bagD = $("#bag"), sheet = $("#sheet");

/* photos come in two widths: name-s.webp (480) and name.webp (1000) */
const picture = (p, alt = "", sizes = "(max-width:700px) 46vw, 290px", now) => { const f = p.photos[0], s = f.replace(/\.webp$/, "-s.webp"); return `<img src="${s}" srcset="${s} 480w, ${f} 1000w" sizes="${sizes}" alt="${esc(alt)}" width="600" height="600" decoding="async" ${now ? `fetchpriority="high"` : `loading="lazy"`}>`; };
const X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>`;
const heart = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3.500 15 3.500 8.800A4.600 4.600 0 0 1 12 6.300a4.600 4.600 0 0 1 8.500 2.500C20.500 15 12 20 12 20z"/></svg>`;
let stats = {};
const stars = r => `<span class="stars" role="img" aria-label="${r.toFixed(1)} out of 5 stars" style="--r:${r}">★★★★★</span>`;
// Real figures only: a product without reviews or confirmed orders shows nothing.
const rate = (sku, full) => { const s = stats[sku]; if (!s) return ""; const o = +s.ordered; return [s.n ? `${stars(+s.avg)} <b>${(+s.avg).toFixed(1)}</b> (${s.n})` : "", o ? (full ? `Ordered by ${o} customer${o === 1 ? "" : "s"}` : `${o} ordered`) : ""].filter(Boolean).map(x => `<span>${x}</span>`).join(""); };
const drawRates = () => $$("[data-rate]").forEach(e => { e.innerHTML = rate(e.dataset.rate, "full" in e.dataset); });
const loadStats = async () => { try { stats = await Accounts.stats() || {}; drawRates(); } catch {} };
const card = p => `<article class="card"><a class="pic" href="${L(`item-${p.slug}`)}" tabindex="-1" aria-hidden="true">${picture(p, p.name)}</a>
<button class="heart" data-save="${p.sku}" aria-pressed="${saved.includes(p.sku)}" aria-label="Save ${esc(p.name)}">${heart}</button>
<h3><a href="${L(`item-${p.slug}`)}">${esc(p.name)}</a></h3><p>${esc(p.facts[0][1])}</p><p class="rate" data-rate="${p.sku}">${rate(p.sku)}</p>
<div class="row"><span class="price">${priceText(p.price)}</span><button class="add" data-add="${p.sku}" ${p.price == null ? "disabled" : ""} aria-label="${p.sizes ? "Choose a size for" : "Add"} ${esc(p.name)}${p.sizes ? "" : " to bag"}">+</button></div></article>`;
const sizeBtns = (p, attr, on) => `<div class="opts" style="--n:${({ 5: 5, 6: 3 })[p.sizes.length] || 4}" role="group" aria-label="Size">${p.sizes.map(o => `<button type="button" ${attr}="${o}" aria-pressed="${o === on}">${o}</button>`).join("")}</div>`;
let undo;
function toast(t, label, fn) {
  const e = $("#toast"); undo = fn; e.innerHTML = `<span>${esc(t)}</span>${label ? `<button data-undo>${label}</button>` : ""}`; e.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), label ? 5000 : 2400);
}

/* bag */
const subtotal = () => bag.reduce((s, l) => s + bySku(l.sku).price * l.n, 0);
const ship = (m = "standard") => !bag.length ? 0 : m === "express" ? SAMPLE_DELIVERY.express : /^(vienna|wien)$/i.test(form.city?.trim() || "") || subtotal() >= SAMPLE_DELIVERY.freeFrom ? 0 : SAMPLE_DELIVERY.standard;
function add(sku, n = 1, opt = "", quiet) {
  const p = bySku(sku); if (p.sizes && !opt) return askSize(p);
  const l = bag.find(x => x.sku === sku && x.opt === opt);
  l ? l.n = Math.min(20, l.n + n) : bag.push({ sku, n, opt });
  sync(); if (!quiet) Motion.toBag(sku); if (!quiet) toast("Added to your bag", "View bag", openBag);
}
function askSize(p) {
  sheet.className = "sheet"; sheet.innerHTML = `<header><h2>Choose your size</h2><button class="ico" data-shut aria-label="Close">${X}</button></header><div class="line"><div class="pic">${picture(p, "", "84px")}</div><div><h3>${esc(p.name)}</h3><p>${priceText(p.price)}</p></div></div>${sizeBtns(p, "data-size")}<p class="small">${["shoes", "suits"].includes(p.cat) ? "EU sizes." : ""} Select an available size above.</p>`;
  sheet.dataset.sku = p.sku; sheet.showModal();
}
function zoom(p) { sheet.className = "zoom"; sheet.innerHTML = `<button class="ico" data-shut aria-label="Close photo">${X}</button><div class="pan" tabindex="0"><img src="${p.photos[$("[data-photo][aria-pressed=true]")?.dataset.photo || 0]}" alt="${esc(p.name)}"></div>`; sheet.showModal(); $(".pan", sheet).onclick = e => { const d = e.currentTarget, r = d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (d.classList.toggle("big")) d.scrollTo((d.scrollWidth - d.clientWidth) * x, (d.scrollHeight - d.clientHeight) * y); }; }
function drop(i) { const l = bag[i]; bag.splice(i, 1); sync(); if (now === "checkout") checkout(); toast("Removed from your bag", "Undo", () => { bag.splice(i, 0, l); sync(); if (now === "checkout") checkout(); }); }
function sync() {
  keep("tdd-bag", bag); keep("tdd-saved", saved);
  const n = bag.reduce((s, l) => s + l.n, 0), b = $("#bagN"), s = $("#savedN");
  b.textContent = n; b.hidden = !n; s.textContent = saved.length; s.hidden = !saved.length;
  $("#bagBtn").setAttribute("aria-label", `Open bag, ${n} item${n === 1 ? "" : "s"}`); $("#savedA").setAttribute("aria-label", `Saved items, ${saved.length}`);
  $$("[data-save]").forEach(e => e.setAttribute("aria-pressed", saved.includes(e.dataset.save)));
  if (bagD.open) drawBag();
  if (Accounts.user && String(Accounts.profile?.saved || "") !== String(saved)) Accounts.saveSaved([...saved]).catch(() => {});
}
const totals = m => `<p><span>Items</span><span>${eur(subtotal())}</span></p><p><span>Delivery</span><span>${ship(m) ? eur(ship(m)) : "Free"}</span></p><p class="tot"><span>Total</span><span>${eur(subtotal() + ship(m))}</span></p>`;
function drawBag() {
  const was = $(".meter i", bagD)?.style.width;
  const left = SAMPLE_DELIVERY.freeFrom - subtotal(), top = $(".lines", bagD)?.scrollTop || 0;
  bagD.innerHTML = `<header><h2 id="bagT">Your bag</h2><button class="ico" data-shut aria-label="Close bag">${X}</button></header>` + (!bag.length
    ? `<div class="empty"><p>Your bag is empty.</p><a class="btn" href="shop/" data-shut>Shop all</a></div>`
    : `<p>${left > 0 ? `Add ${eur(left)} more for free delivery` : "Delivery is free on this order"}</p><div class="meter"><i style="width:${Math.min(100, subtotal() / SAMPLE_DELIVERY.freeFrom * 100)}%"></i></div>
<div class="lines">${bag.map((l, i) => { const p = bySku(l.sku); return `<div class="line"><a class="pic" href="${L(`item-${p.slug}`)}" data-shut tabindex="-1" aria-hidden="true">${picture(p, "", "84px")}</a><div><h3>${esc(p.name)}</h3>${l.opt ? `<p class="small">Size ${esc(l.opt)}</p>` : ""}<div class="qty"><button data-n="${i}" data-d="-1" aria-label="One fewer ${esc(p.name)}">−</button><span aria-live="polite">${l.n}</span><button data-n="${i}" data-d="1" aria-label="One more ${esc(p.name)}">+</button></div></div><div class="end"><b>${eur(p.price * l.n)}</b><button class="rm" data-rm="${i}" aria-label="Remove ${esc(p.name)}">Remove</button></div></div>`; }).join("")}</div>
<div class="sum">${totals()}<a class="btn br" href="#checkout" data-shut>Go to checkout</a></div>`);
  const ls = $(".lines", bagD); if (ls) ls.scrollTop = top; Motion.meter($(".meter i", bagD), was);
}
function openBag() { drawBag(); if (!bagD.open) bagD.showModal(); }

/* home */
function drawHero() {
  const p = bySku(tryOn) || inCat("ties")[0] || PRODUCTS[0]; tryOn = p.sku;
  $("#swatches").innerHTML = inCat("ties").map(t => `<button data-try="${t.sku}" aria-pressed="${t.sku === tryOn}" aria-label="${esc(t.name)}">${picture(t, "", "58px")}</button>`).join("");
  $("#heroBuy").innerHTML = `<p>${esc(p.name)}, ${priceText(p.price)}</p><div><button class="btn" data-add="${p.sku}">Add this set</button><a class="btn alt" href="shop/">Shop everything</a></div>`;
  Motion.hero($("#bust"), `<a href="${L(`item-${p.slug}`)}">${picture(p, p.name, "(max-width:700px) 100vw, 600px", true)}</a>`);
}
const wearList = c => `<ul class="wear">${c.wear.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ul>`;
const rail = (title, href, link, list, cls = "") => `<section class="sec ${cls}"><div class="wrap"><div class="head"><h2>${title}</h2>${href ? `<a href="${href}">${link}</a>` : ""}</div><div class="rail" tabindex="0" role="group" aria-label="${title}">${list.map(card).join("")}</div></div></section>`;
const recent = not => { const r = seen.filter(s => s !== not).map(bySku).slice(0, 8); return r.length > 1 ? rail("Recently viewed", "", "", r) : ""; };
// "Show more" on the home page: the hand-picked eight first, then one from each category in turn.
const FIRST = 8, STEP = 12;
let homeAll; const homeList = () => homeAll ||= (() => {
  const pick = ["TDD-735", "TDD-630", "TDD-605", "TDD-603", "TDD-713", "TDD-301", "TDD-609", "TDD-616"].map(bySku).filter(Boolean), left = CATEGORIES.map(c => inCat(c.id).filter(p => !pick.includes(p)));
  while (left.some(c => c.length)) left.forEach(c => c.length && pick.push(c.shift()));
  return pick;
})();
const moreHtml = () => home.n < homeList().length ? `<button class="btn alt" data-more>Show more products</button>` : `<a class="btn alt" href="shop/">Filter and sort all products</a>`;
function showMore() {
  const from = home.n; home.n += STEP; $("#homeGrid").insertAdjacentHTML("beforeend", homeList().slice(from, home.n).map(card).join("")); $("#homeMore").innerHTML = moreHtml(); Motion.rise($$("#homeGrid>*").slice(from));
  $(`#homeGrid>:nth-child(${from + 1}) h3 a`)?.focus({ preventScroll: true });
}
function home(back) {
  if (!back) home.n = FIRST;
  view.innerHTML = `<section class="sec"><div class="wrap"><div class="head"><h2>Shop by category</h2><a href="shop/">Shop all</a></div><div class="tiles">${CATEGORIES.filter(c => inCat(c.id).length).map(c => `<a class="tile" href="${L(`shop-${c.id}`)}"><span class="pic">${picture(inCat(c.id)[0], "", "(max-width:700px) 23vw, 290px")}</span><b>${c.name}</b><small>${c.note}</small></a>`).join("")}</div></div></section>
<section class="sec tight"><div class="wrap"><div class="head"><h2>A good place to start</h2></div><div class="grid" id="homeGrid">${homeList().slice(0, home.n).map(card).join("")}</div><div class="showmore" id="homeMore">${moreHtml()}</div></div></section>
${rail("Suits for every occasion", "shop/suits/", "All suits", ["TDD-720", "TDD-725", "TDD-714", "TDD-721", "TDD-701", "TDD-738", "TDD-710", "TDD-733"].map(bySku).filter(Boolean))}${rail("Shoes for long receptions", "shop/shoes/", "All shoes", inCat("shoes").slice(0, 8))}${rail("On the wrist", "shop/watches/", "All watches", inCat("watches"), "night")}${recent()}
<section class="facts"><div class="wrap"><div><h3>Delivery across Austria</h3><p>Arrives in 7–10 days. Standard delivery is ${eur(SAMPLE_DELIVERY.standard)}, free in Vienna and free from ${eur(SAMPLE_DELIVERY.freeFrom)} elsewhere.</p></div><div><h3>14 days to change your mind</h3><p>Withdraw online in two steps, without giving a reason.</p></div><div><h3>Not sure what to wear?</h3><p><a href="dress-codes/">Read the dress codes</a> in plain words.</p></div></div></section>`;
}

/* listing */
const hay = p => [p.name, p.line, p.cat, CATEGORIES.find(c => c.id === p.cat).name, p.colour, ...p.facts.flat(), ...p.codes.map(c => CODES.find(x => x.id === c).name)].join(" ").toLowerCase();
const words = q => q.toLowerCase().split(/[\s,]+/).filter(Boolean).map(w => w.length > 3 ? w.replace(/(es|s)$/, "") : w);
const find = q => { const w = words(q); return PRODUCTS.filter(p => { const h = hay(p); return w.every(x => h.includes(x)); }).sort((a, b) => w.every(x => b.name.toLowerCase().includes(x)) - w.every(x => a.name.toLowerCase().includes(x))); };
function shop(cat, codeId) {
  const c = CATEGORIES.find(x => x.id === cat), d = CODES.find(x => x.id === codeId);
  const base = (filt.q ? find(filt.q) : PRODUCTS).filter(p => (!c || p.cat === cat) && (!d || p.codes.includes(codeId)));
  const box = (name, title, all) => all.length < 2 ? "" : `<fieldset><legend>${title}</legend>${all.map(([v, t, n]) => `<label for="${name}-${v}"><input type="checkbox" name="${name}" value="${v}" id="${name}-${v}" ${filt[name].includes(v) ? "checked" : ""}>${t}<small>${n}</small></label>`).join("")}</fieldset>`;
  const cols = [...new Set(base.map(p => p.colour))].sort().map(x => [x, x, base.filter(p => p.colour === x).length]);
  const codes = CODES.map(x => [x.id, x.name, base.filter(p => p.codes.includes(x.id)).length]).filter(x => x[2]), cats = CATEGORIES.map(x => [x.id, x.name, base.filter(p => p.cat === x.id).length]).filter(x => x[2]);
  view.innerHTML = `<section class="sec list"><div class="wrap"><h1>${c ? c.name : d ? d.name : filt.q ? `Results for “${esc(filt.q)}”` : ABOUT.shop.h1}</h1>${d ? `<p class="lead">${d.means}</p>` : filt.q ? "" : ABOUT[cat || "shop"] ? `<p class="lead">${ABOUT[cat || "shop"].text}</p>` : ""}
<nav class="jump" aria-label="Categories"><a href="shop/" ${!c && !d && !filt.q ? `aria-current="page"` : ""}>All</a>${CATEGORIES.map(x => `<a href="${L(`shop-${x.id}`)}" ${x.id === cat ? `aria-current="page"` : ""}>${x.name}</a>`).join("")}</nav>
<div class="shop"><div id="side"><form class="filters" id="filters"><header><h2>Filters</h2><button type="button" class="ico" data-shut aria-label="Close filters">${X}</button></header><div class="scrolls">${c ? "" : box("cat", "Category", cats)}${box("colour", "Colour", cols)}${d ? "" : box("code", "Dress code", codes)}<fieldset><legend>Price</legend>${[[0, "Any price"], [30, "Up to €30"], [60, "Up to €60"], [100, "Up to €100"], [150, "Up to €150"]].map(([v, t]) => `<label for="max-${v}"><input type="radio" name="max" value="${v}" id="max-${v}" ${filt.max === v ? "checked" : ""}>${t}</label>`).join("")}</fieldset></div><footer><button type="button" class="btn" data-shut id="showN"></button></footer></form></div>
<div><div class="tools"><span id="count" role="status"></span><button class="btn alt" id="filterBtn">Filters</button><label for="sort"><span class="sr">Sort by</span><select id="sort"><option value="new">Our order</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select></label></div><div id="active" class="active"></div><h2 class="sr">Products</h2><div id="results"></div></div></div></div></section>${d ? `<section class="sec mist"><div class="wrap"><h2>What to wear for ${d.name.toLowerCase()}</h2>${wearList(d)}<p class="lead">Going to an embassy or mission? Read <a href="${L("reception-guide")}">what to wear to a diplomatic reception</a>, or compare all <a href="dress-codes/">dress codes</a>.</p></div></section>` : ""}`;
  $("#sort").value = filt.sort;
  const run = () => {
    let r = base.filter(p => (!filt.colour.length || filt.colour.includes(p.colour)) && (!filt.cat.length || filt.cat.includes(p.cat)) && (!filt.code.length || filt.code.some(x => p.codes.includes(x))) && (!filt.max || (p.price != null && p.price <= filt.max)));
    if (filt.sort !== "new") r = [...r].sort((a, b) => a.price == null ? 1 : b.price == null ? -1 : filt.sort === "low" ? a.price - b.price : b.price - a.price);
    const t = `${r.length} item${r.length === 1 ? "" : "s"}`, on = [...["cat", "colour", "code"].flatMap(k => filt[k].map(v => [k, v, k === "colour" ? v : (k === "cat" ? CATEGORIES : CODES).find(x => x.id === v).name])), ...(filt.max ? [["max", filt.max, `Up to €${filt.max}`]] : [])];
    $("#count").textContent = t; $("#showN").textContent = `Show ${t}`; $("#filterBtn").textContent = on.length ? `Filters (${on.length})` : "Filters";
    $("#active").innerHTML = on.length ? on.map(([k, v, n]) => `<button data-off="${k}" data-v="${v}" aria-label="Remove filter ${n}">${n} ${X}</button>`).join("") + `<button class="plain" data-clear>Clear all</button>` : "";
    Motion.shuffle($("#results"), () => { $("#results").innerHTML = r.length ? `<div class="grid">${r.map(card).join("")}</div>` : `<div class="empty"><p>${base.length ? "Nothing matches all of those filters." : "We couldn’t find that. Try a simpler word, or start here:"}</p>${base.length ? `<button class="btn" data-clear>Clear filters</button>` : `<div class="chips">${CATEGORIES.map(x => `<a href="${L(`shop-${x.id}`)}">${x.name}</a>`).join("")}</div>`}</div>`; });
  };
  shop.run = run;
  $("#filters").onsubmit = e => e.preventDefault();
  $("#filters").onchange = () => { const f = new FormData($("#filters")); for (const k of ["colour", "code", "cat"]) filt[k] = f.getAll(k); filt.max = +f.get("max"); run(); };
  $("#sort").onchange = e => { filt.sort = e.target.value; run(); };
  $("#filterBtn").onclick = () => { const f = $("#filters"); sheet.className = "side"; sheet.replaceChildren(f); sheet.showModal(); };
  run();
}

/* product */
function item(slug) {
  const p = PRODUCTS.find(x => x.slug === slug); if (!p) return missing();
  const c = CATEGORIES.find(x => x.id === p.cat), more = help.goesWith(p), like = inCat(p.cat).filter(x => x !== p).slice(0, 8);
  const buy = `<button class="btn br" data-buy ${p.price == null ? "disabled" : ""}>Add to bag</button>`;
  view.innerHTML = `<section class="sec one"><div class="wrap"><nav class="crumb" aria-label="Breadcrumb"><a href="shop/">Shop</a> <span>/</span> <a href="${L(`shop-${c.id}`)}">${c.name}</a></nav><div class="prod"><div><button class="shot" data-zoom aria-label="Tap to enlarge the photo of ${esc(p.name)}">${picture(p, p.name, "(max-width:700px) 100vw, 680px", true)}<span>Tap to enlarge</span></button>${p.photos.length > 1 ? `<div class="gallery" id="gallery" role="group" aria-label="More photos of ${esc(p.name)}">${p.photos.map((f, i) => `<button type="button" data-photo="${i}" aria-label="View photo ${i + 1}" aria-pressed="${i === 0}"><img src="${f.replace(/\.webp$/, "-s.webp")}" alt="" width="72" height="72" loading="lazy"></button>`).join("")}</div>` : ""}</div>
<div class="info"><h1>${esc(p.name)}</h1><p class="rate" data-rate="${p.sku}" data-full>${rate(p.sku, true)}</p><p class="price">${priceText(p.price)}</p><p>${esc(p.line)}</p>
${p.sizes ? `<div id="sizes"><p class="lab"><b>Size</b> <span class="small">${["shoes", "suits"].includes(p.cat) ? "EU sizes" : ""}</span>${help.hasGuide(p.cat) ? `<button class="link" id="guideBtn">Find my size</button>` : ""}</p>${sizeBtns(p, "data-opt", sel.opt)}<p class="err" id="sizeErr" role="alert" hidden>Choose a size first</p></div>` : ""}
<div class="buy" id="buyRow"><div class="qty"><button data-q="-1" aria-label="One fewer">−</button><span id="qn" aria-live="polite">${sel.qty}</span><button data-q="1" aria-label="One more">+</button></div>${buy}</div>
<button class="btn alt savebtn" data-save="${p.sku}" aria-pressed="${saved.includes(p.sku)}">${heart}<span>Save for later</span></button>
<ul class="promise"><li>Delivery across Austria in 7–10 days; free standard delivery in Vienna${p.price >= SAMPLE_DELIVERY.freeFrom ? " and on this item" : `, or from ${eur(SAMPLE_DELIVERY.freeFrom)} elsewhere`}</li><li>14 days after delivery to change your mind, no reason needed</li><li><a href="delivery/">Delivery and returns</a></li></ul>
<h2 class="sub">Details</h2><dl>${p.facts.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}<dt>Item number</dt><dd>${p.sku}</dd><dt>Manufacturer</dt><dd>${esc(p.maker || "The Diplomatic District")}</dd><dt>EU contact</dt><dd>${esc(p.responsible || "The Diplomatic District, Vienna, Austria")}</dd></dl>
<div><h2 class="sub">Right for</h2><div class="chips">${p.codes.map(x => `<a href="${L(`for-${x}`)}">${CODES.find(y => y.id === x).name}</a>`).join("")}</div></div></div></div></div></section>
<section class="sec" id="reviews"><div class="wrap"><h2>Customer reviews</h2><div id="rv"><p class="small" role="status">Loading…</p></div></div></section>
<section class="sec mist"><div class="wrap"><div class="head"><h2>${["suits", "ties", "shoes", "shirts"].includes(p.cat) ? "Wear it with" : "Goes well with"}</h2></div><div class="grid">${more.map(card).join("")}</div></div></section>${like.length ? rail(`More ${c.name.toLowerCase()}`, L(`shop-${c.id}`), "See all", like) : ""}${recent(p.sku)}
<div class="stick" id="stick"><div><b>${esc(p.name)}</b><span>${priceText(p.price)}</span></div>${buy}</div>`;
  pages.reviews(p); loadStats();
  const gb = $("#guideBtn"); if (gb) gb.onclick = () => help.openGuide(p, s => { const b = $(`[data-opt="${s}"]`); b?.click(); b?.focus(); });
  seen = [p.sku, ...seen.filter(x => x !== p.sku)].slice(0, 9); keep("tdd-seen", seen);
  item.io?.disconnect(); const st = $("#stick"); st.inert = true;
  item.io = new IntersectionObserver(([e]) => { const on = !e.isIntersecting; st.classList.toggle("on", on); st.inert = !on; }); item.io.observe($("#buyRow"));
}
function buyNow() {
  const p = PRODUCTS.find(x => "item-" + x.slug === now);
  if (p.sizes && !sel.opt) { $("#sizeErr").hidden = false; $("#sizes").scrollIntoView({ block: "center" }); return $("#sizes button").focus({ preventScroll: true }); }
  add(p.sku, sel.qty, sel.opt, true); openBag(); Motion.line($$(".line", bagD)[bag.findIndex(l => l.sku === p.sku && l.opt === sel.opt)]);
}

const savedPage = () => { const s = saved.map(bySku); view.innerHTML = `<section class="sec"><div class="wrap"><h1>Saved items</h1><h2 class="sr">Products</h2>${s.length ? `<div class="grid top">${s.map(card).join("")}</div>` : `<div class="empty"><p>Tap the heart on anything you want to come back to.</p><a class="btn" href="shop/">Shop all</a></div>`}</div></section>`; };
const codesPage = () => { view.innerHTML = `<section class="sec"><div class="wrap"><h1>Dress codes in plain words</h1><p class="lead">Customs differ between countries and hosts. If the card leaves room for doubt, ask the host’s protocol office.</p><div class="codes">${CODES.map(c => `<div class="code"><div><h2>${c.name}</h2><p>${c.means}</p><a class="btn alt" href="${L(`for-${c.id}`)}">Shop this look</a></div>${wearList(c)}</div>`).join("")}</div><p class="lead">Invited to an embassy or mission? Read <a href="${L("reception-guide")}">what to wear to a diplomatic reception</a>.</p></div></section>`; };

const guidePage = () => { const see = (id, t) => `<a href="${L(`for-${id}`)}">${t}</a>`; view.innerHTML = `<section class="sec"><div class="wrap prose"><nav class="crumb" aria-label="Breadcrumb"><a href="dress-codes/">Dress codes</a></nav><h1>What to wear to a diplomatic reception</h1>
<p>For most evening receptions at an embassy or permanent mission, a dark suit, a white shirt, a quiet tie and polished black shoes are right. If the invitation names a dress code, that always comes first.</p>
<h2>Read the invitation first</h2><p>The dress code is usually printed in a lower corner of the card. These are the ones you will meet most often:</p>
<ul><li>${see("lounge", "Lounge suit")} means a dark suit and tie. “Informal” on a diplomatic card often means the same.</li><li>${see("business", "Business attire")} is the normal office standard: suit and tie.</li><li>${see("cocktail", "Cocktail")} allows a little more colour in the evening.</li><li>${see("smart", "Smart casual")} means a jacket is safe and a tie is optional.</li><li>${see("blacktie", "Black tie")} means a dinner jacket and a black bow tie. A long tie does not replace it.</li></ul>
<h2>If there is no dress code</h2><p>Look at the time and the host. For a weekday lunch or an early evening reception, office clothes with a tie are usually enough. For a national day or a dinner, choose a dark suit. When in doubt, ask the host’s protocol office. It is a normal question.</p>
<h2>Suit and shirt</h2><p>Navy and charcoal work at almost every event. Wear the jacket buttoned when you stand and greet people, and leave the lowest button open on a single-breasted suit. Choose a plain white or pale blue shirt. See our <a href="shop/suits/">suits</a> and <a href="shop/shirts/">shirts</a>.</p>
<h2>Tie and pocket square</h2><p>Keep the pattern small and the colour calm. A pocket square should go with the tie without matching it too exactly. A <a href="shop/ties/">tie and pocket square set</a> settles both at once.</p>
<h2>Shoes</h2><p>Black lace-ups are the most formal choice for a dark suit. Dark brown is fine for daytime events. You will stand for a long time, so wear <a href="shop/shoes/">shoes</a> you have already broken in.</p>
<h2>National dress</h2><p>National dress is usually welcome at diplomatic events, and many invitations say so. If you are unsure, ask the host.</p>
<h2>Before you leave</h2><ul><li>Jacket and trousers pressed, shoes polished</li><li>Tie reaching the belt buckle</li><li>Phone on silent, business cards within reach</li><li>Invitation and photo ID, as many missions check both at the door</li></ul>
<p class="small">Customs differ between countries and hosts. The host’s instructions always come before general advice.</p><p><a class="btn" href="dress-codes/">Compare all dress codes</a></p></div></section>`; };

/* checkout */
const FIELDS = [["email", "Email", "email"], ["name", "Full name", "name"], ["phone", "Phone number", "tel", 1], ["street", "Street and number", "address-line1"], ["zip", "Postcode", "postal-code"], ["city", "City", "address-level2"], ["country", "Country", "country-name"]];
const field = ([id, t, ac, optional]) => `<div class="field"><label for="f-${id}">${t}${optional ? " <small>(optional)</small>" : ""}</label><input id="f-${id}" name="${id}" ${id === "email" ? `type="email" inputmode="email" autocapitalize="none" spellcheck="false"` : id === "phone" ? `type="tel" inputmode="tel" pattern="[+\\d\\s\\(\\)\\/.\\-]{6,25}"` : `type="text"`} autocomplete="${ac}" enterkeyhint="next" value="${esc(form[id] || "")}" aria-describedby="e-${id}" ${optional ? "" : "required"}><span class="err" id="e-${id}" hidden></span></div>`;
function checkout() {
  if (!bag.length) { view.innerHTML = `<section class="sec"><div class="wrap empty"><h1>Your bag is empty</h1><a class="btn" href="shop/">Shop all</a></div></section>`; return; }
  if (!Accounts.user) { pages.ask("checkout"); go("sign-in", true); return; }
  const u = Accounts.user, pr = Accounts.profile || {}; for (const [k, v] of Object.entries({ email: u.email, name: pr.full_name, phone: pr.phone, street: pr.street, zip: pr.zip, city: pr.city, country: pr.country || "Austria" })) form[k] ||= v || "";
  form.key ||= crypto.randomUUID(); const F = FIELDS.map(field), m = form.ship || "standard", open = checkout.open ?? !matchMedia("(max-width:700px)").matches;
  view.innerHTML = `<section class="sec"><div class="wrap"><h1>Checkout</h1><div class="pay"><details class="box order" ${open ? "open" : ""}><summary><h2>Your order</h2><b id="topTot">${eur(subtotal() + ship(m))}</b></summary>${bag.map((l, i) => { const p = bySku(l.sku); return `<div class="line"><div class="pic">${picture(p, "", "64px")}</div><div><h3>${esc(p.name)}</h3><p class="small">${l.opt ? `Size ${esc(l.opt)}, ` : ""}quantity ${l.n}</p></div><div class="end"><b>${eur(l.n * p.price)}</b><button class="rm" data-rm="${i}" aria-label="Remove ${esc(p.name)}">Remove</button></div></div>`; }).join("")}<div class="sum" id="tot">${totals(m)}</div></details>
<form id="pay" novalidate><h2 class="sub">Where should it go?</h2>${F.slice(0, 4).join("")}<div class="two">${F[4]}${F[5]}</div>${F[6]}<p class="small">We currently deliver only within Austria. Standard delivery takes 7–10 days; delivery in Vienna is free.</p>${u ? `<label class="tick" for="f-keep"><input type="checkbox" id="f-keep" checked>Save these details to my account</label>` : ""}
<fieldset><legend class="sub">Delivery</legend>${[["standard", "Standard"], ["express", "Express"]].map(([v, t]) => `<label class="radio" for="s-${v}"><input type="radio" name="ship" id="s-${v}" value="${v}" ${m === v ? "checked" : ""}>${t}<b>${ship(v) ? eur(ship(v)) : "Free"}</b></label>`).join("")}</fieldset>
<h2 class="sub">Payment</h2>${Accounts.live && SHOP_CONFIG.paymentsEnabled ? `<p class="box">You’ll pay securely with Stripe after placing the order. Card details are entered on Stripe’s page, never here.</p>` : `<p class="box">Card, PayPal and bank payment appear here once a payment provider is connected. This preview never asks for card details.</p>`}<p class="err box" id="payErr" role="alert" hidden></p><button class="btn br">${Accounts.live && SHOP_CONFIG.paymentsEnabled ? "Place order and pay" : "Place trial order"}</button><p class="small">${Accounts.live && SHOP_CONFIG.paymentsEnabled ? "Your order is saved first, then Stripe takes payment for the exact total." : Accounts.live ? "No money is taken. Your order is saved so you can track it." : "No money is taken. In this preview, the order stays in this browser."}</p></form></div></div></section>`;
  const fm = $("#pay"); $(".order").ontoggle = e => checkout.open = e.target.open;
  const check = i => { const country = i.id === "f-country", ok = i.checkValidity() && (!i.required || i.value.trim()) && (!country || /^(austria|österreich)$/i.test(i.value.trim())), w = i.closest(".field"), er = $(".err", w); w.classList.toggle("bad", !ok); er.hidden = ok; er.textContent = country ? "Enter Austria; we currently deliver only within Austria" : i.id === "f-email" && i.value ? "Check the email address, for example name@mission.org" : i.id === "f-phone" ? "Check the phone number, for example +43 660 1234567" : "Please fill this in"; i.setAttribute("aria-invalid", !ok); return ok; };
  fm.oninput = e => { form[e.target.name] = e.target.value; if (e.target.closest(".bad")) check(e.target); if (e.target.name === "ship") { $("#tot").innerHTML = totals(form.ship); $("#topTot").textContent = eur(subtotal() + ship(form.ship)); } };
  fm.addEventListener("focusout", e => { if (e.target.id === "f-email" && e.target.value) check(e.target); });
  fm.onsubmit = async e => {
    e.preventDefault(); const btn = $("button.btn", fm), er = $("#payErr"); if (btn.disabled) return;
    const bad = $$(".field input", fm).filter(i => !check(i)); if (bad.length) return bad[0].focus();
    const pay = Accounts.live && SHOP_CONFIG.paymentsEnabled;
    btn.disabled = true; btn.textContent = pay ? "Preparing payment…" : "Placing your order…"; er.hidden = true;
    const c = { email: form.email.trim(), full_name: form.name.trim(), phone: (form.phone || "").trim(), street: form.street.trim(), zip: form.zip.trim(), city: form.city.trim(), country: form.country.trim() };
    try {
      const o = await Accounts.place(form.key, bag.map(l => ({ sku: l.sku, size: l.opt, qty: l.n })), c, form.ship || "standard");
      if (Accounts.user && $("#f-keep")?.checked) { const { email, ...a } = c; Accounts.saveProfile(a).catch(() => {}); }
      if (pay) {
        const url = await Accounts.createCheckout(o.number);
        bag = []; form = {}; sync();
        location.href = url;
        return;
      }
      bag = []; form = {}; sync(); S.trackFor = { order: o.number, email: c.email };
      view.innerHTML = `<section class="sec"><div class="wrap prose"><h1>Thank you, your order is in</h1><p>Order number <b class="mail">${esc(o.number)}</b>, total ${eur(o.total_cents / 100)}. Nothing has been charged because online payment is unavailable.</p>${Accounts.user ? `<a class="btn" href="#order-${esc(o.number)}">Track this order</a>` : `<p>Keep this number. You’ll need it and your email to track the order.</p><a class="btn" href="#track">Track this order</a><p><a href="#register">Create an account</a> with ${esc(c.email)} and this order appears there.</p>`}<p><a href="./">Back to the shop</a></p></div></section>`; if (!Accounts.user) form = { email: c.email, name: c.full_name, phone: c.phone }; scrollTo(0, 0); focusTitle();
    } catch (x) { er.textContent = pay ? "We couldn’t start the payment. Your order is saved — try again, or track it under your account." : pages.say(x); er.hidden = false; btn.disabled = false; btn.textContent = pay ? "Place order and pay" : "Place trial order"; }
  };
}
function paymentReturn(h) {
  const n = h.replace(/^payment-(success|cancelled)-/, ""), ok = h.startsWith("payment-success-");
  if (!/^DD-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(n)) { missing(); return; }
  if (ok) {
    view.innerHTML = `<section class="sec"><div class="wrap prose"><h1>Thank you — payment received</h1><p>Order <b class="mail">${esc(n)}</b>. Stripe confirmed the payment and marked your order as paid. We’ll confirm the details by email and prepare your delivery.</p><p><a class="btn" href="#order-${esc(n)}">Track this order</a></p><p><a href="./">Back to the shop</a></p></div></section>`;
  } else {
    view.innerHTML = `<section class="sec"><div class="wrap prose"><h1>Payment not completed</h1><p>Order <b class="mail">${esc(n)}</b> is saved, but nothing was charged. You can pay for it from your account, or place a new order.</p><p><a class="btn" href="#checkout">Back to checkout</a></p><p><a href="#order-${esc(n)}">View this order</a> · <a href="./">Back to the shop</a></p></div></section>`;
  }
  scrollTo(0, 0); focusTitle();
}
function withdraw() {
  const d = S.withdrawFor || {}, step = h => { view.innerHTML = `<section class="sec"><div class="wrap prose">${h}</div></section>`; }; S.withdrawFor = null;
  step(`<h1>Withdraw from a contract</h1><p>You have 14 days after delivery to change your mind. You don’t need to give a reason.</p><h2>How it works</h2><ol><li>Submit the order details below. We record the date and time we receive the request.</li><li>Send the goods back within 14 days after your withdrawal. The return address is The Diplomatic District, Vienna, Austria.</li><li>We refund the returned goods and the cheapest standard delivery option offered at checkout. We may wait until the goods or proof of return reaches us.</li></ol><p>You pay the direct return cost unless the goods are faulty or incorrect, or we have agreed otherwise. See <a href="delivery/">Delivery &amp; returns</a> for the full process.</p><form id="wd">${[["order", "Order number", "off"], ["name", "Full name", "name"], ["email", "Email used for the order", "email"]].map(([i, t, a]) => `<div class="field"><label for="w-${i}">${t}</label><input id="w-${i}" name="${i}" type="${i === "email" ? "email" : "text"}" autocomplete="${a}" value="${esc(d[i] || "")}" required></div>`).join("")}<button class="btn">Continue</button></form><p class="small">If the goods are faulty or incorrect, use <a href="help/">Help and support</a> or write to <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a>.</p>`);
  $("#wd").onsubmit = e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); step(`<h1>Confirm withdrawal</h1><p>${esc(f.name)}, you are withdrawing from order <b class="mail">${esc(f.order)}</b>.</p><p class="err box" id="we" role="alert" hidden></p><button class="btn" id="wc">Confirm withdrawal</button><p><a href="#withdraw" id="wb">Change the details</a></p>`); focusTitle();
    $("#wb").onclick = ev => { ev.preventDefault(); S.withdrawFor = f; go("withdraw"); };
    $("#wc").onclick = async ev => {
      const b = ev.currentTarget; b.disabled = true; $("#we").hidden = true;
      try { const at = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short" }).format(new Date(await Accounts.withdraw(f.order, f.email))); step(`<h1>Your withdrawal is received</h1><p>Order ${esc(f.order)}, received on ${at}.</p><p class="small">Please save or photograph this page. We will use the details you provided to process the return and refund. For help, contact <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a>.</p><a class="btn" href="./">Back to the shop</a>`); focusTitle(); }
      catch (x) { const w = $("#we"); w.textContent = pages.say(x); w.hidden = false; b.disabled = false; }
    };
  };
}
const TEXT = () => ({
  delivery: ["Delivery & returns", `<h2>Delivery</h2><p>We deliver across Austria. Standard delivery normally takes 7–10 days.</p><dl><dt>Standard</dt><dd>${eur(SAMPLE_DELIVERY.standard)}</dd><dt>Standard, Vienna</dt><dd>Free</dd><dt>Standard, orders from ${eur(SAMPLE_DELIVERY.freeFrom)}</dt><dd>Free</dd><dt>Express</dt><dd>${eur(SAMPLE_DELIVERY.express)}</dd></dl><p>We use a tracked parcel service. You can <a href="#track">track your order</a> with your order number and email.</p><h2>Returns</h2><p>You have 14 days after delivery to change your mind, without giving a reason.</p><ol><li>Tell us with the <a href="#withdraw">online withdrawal form</a> or by email to <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a>.</li><li>Send the goods back within 14 days after that.</li><li>We refund the price of the returned goods and the cheapest standard delivery option, using your original payment method. We may wait until the goods, or proof that you sent them, reach us.</li></ol><p>You pay the return postage unless the goods are faulty or incorrect, or we have agreed otherwise.</p><h2>Not confirmed yet?</h2><p>While your order status is “received”, you can <a href="#cancel-order">cancel it online</a>.</p><p>More answers are in the <a href="faq/">FAQ</a> and the <a href="terms/">terms</a>.</p>`],
  imprint: ["Imprint", `<p>Last updated: 26 December 2026.</p><h2>Information about the operator</h2><dl><dt>Business name</dt><dd>The Diplomatic District</dd><dt>Business activity</dt><dd>Online retail of formalwear, accessories and related goods</dd><dt>Business address</dt><dd>Vienna, Austria</dd><dt>Customer support</dt><dd><a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a><br>+43 688 6469 7117</dd><dt>Editorial responsibility</dt><dd>The Diplomatic District team, Vienna, Austria</dd></dl><h2>Customer contact</h2><p>For questions about products, orders, delivery, returns, withdrawals, privacy or complaints, contact <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a> or call +43 688 6469 7117.</p><p>When you contact us about an order, include your order number. Do not send your password or complete payment-card details.</p><h2>Applicable business rules</h2><p>The shop operates from Austria and follows the consumer-protection rules applicable to online sales in Austria and the European Union. Austrian law applies to the relationship with customers, subject to mandatory protections that apply in the customer’s country of residence.</p><h2>Content and intellectual property</h2><p>All shop text, logos, layouts, graphics and original product content are owned by The Diplomatic District or used with permission. You may view the site and use it for personal, non-commercial shopping. You may not copy, publish, modify, distribute or commercially exploit the shop content without written permission.</p><h2>External services</h2><p>The website uses Stripe for payment processing and Supabase for customer accounts and order management. Those services process information according to their own terms and privacy documentation as well as the instructions and legal obligations applicable to The Diplomatic District.</p><h2>Consumer complaints</h2><p>If something goes wrong, contact us first at <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a>. We will review the complaint and respond using the contact details connected with the order.</p>`],
  privacy: ["Privacy", `<p>Last updated: 27 December 2026.</p><p>This privacy notice explains how The Diplomatic District collects and uses personal data when you browse the shop, create an account, place an order, contact support or submit a review.</p><h2>Who controls your data</h2><p>The controller is The Diplomatic District, Vienna, Austria. Contact the team at <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a> or +43 688 6469 7117. The same contact handles privacy requests. The Diplomatic District has not appointed a separate data-protection officer.</p><h2>Data we collect</h2><p>We collect the information you provide, including your name, email address, phone number, delivery address, account credentials, profile photo, saved items, order details, delivery status, reviews and support messages.</p><p>If you choose “Continue with Google”, Google confirms who you are and sends us your name, email address and profile picture. We never receive your Google password. Google processes your sign-in under its own privacy policy.</p><p>We also receive technical information needed to deliver and secure the site, such as browser, device, IP address, access time and error information. Stripe receives payment information when you pay. The shop does not store your full payment-card number.</p><h2>How we use personal data</h2><ul><li>To create and maintain your customer account.</li><li>To process, confirm, deliver and support your order.</li><li>To take payment through Stripe and handle payment failures, refunds and fraud prevention.</li><li>To respond to questions, complaints, cancellation requests, withdrawals and returns.</li><li>To display product reviews and manage review abuse or fraud.</li><li>To secure the site, prevent misuse and keep service records.</li><li>To meet accounting, tax, consumer-protection and other legal duties.</li></ul><h2>Legal bases</h2><p>We process information needed to provide the account or perform the purchase contract. We process information where a law requires us to keep records or respond to authorities. We process information for legitimate interests such as site security, fraud prevention, customer support and defending legal claims. We use consent where consent is required, including for optional marketing or non-essential analytics.</p><h2>When we share data</h2><p>We share the data needed for a particular task with service providers that act for the shop. Stripe processes payments and payment-related information. Supabase hosts customer-account and order data and provides database and authentication services. Website hosting and email services process the information needed to deliver the site, account emails and support messages. Delivery partners receive the name, address, phone number and order information needed to deliver a parcel.</p><p>We do not sell customer data. We do not share customer data for another company’s direct marketing without a lawful basis and, where required, your consent.</p><h2>International transfers</h2><p>Some service providers may process data outside Austria or the European Economic Area. Where that happens, The Diplomatic District relies on an adequacy decision, standard contractual clauses or another transfer mechanism recognised by applicable data-protection law.</p><h2>Cookies and browser storage</h2><p>The shop uses necessary browser storage for the shopping bag, saved items and recently viewed products. The site may also use session information needed for account sign-in and secure checkout. Optional analytics or advertising technologies are used only where they are configured and permitted by applicable consent rules.</p><h2>Retention</h2><p>We keep account data while your account is active. We keep order, payment, tax and accounting records for the period required by law. We keep support correspondence for as long as needed to resolve the request and protect against related claims. We keep reviews while the product page remains active or until you ask us to remove the review, subject to legal and fraud-prevention needs.</p><h2>Your rights</h2><p>You may ask for access to your personal data, correction of inaccurate data, deletion, restriction of processing and a portable copy where the law provides that right. You may object to processing based on legitimate interests. You may withdraw consent at any time for future processing. Withdrawal does not affect processing that was lawful before withdrawal.</p><p>Send a request to <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a>. We may ask for reasonable information to verify your identity. We normally respond within one month, subject to lawful extensions for complex requests.</p><h2>Complaints</h2><p>You may complain to the Austrian Data Protection Authority, Barichgasse 40–42, 1030 Vienna, Austria, or to the data-protection authority in your habitual residence or place of work.</p><h2>Account deletion</h2><p>You can delete your account under <a href="#my-details">My details</a>. Deleting an account does not delete order, payment or accounting records that The Diplomatic District must retain by law. It also does not remove information needed to establish, exercise or defend legal claims.</p><h2>Children</h2><p>The shop is intended for customers who can enter a purchase contract. We do not knowingly use children’s personal data for marketing.</p><h2>Changes to this notice</h2><p>We may update this notice when the shop, its services or applicable law changes. The date at the top shows the current version.</p>`],
  terms: ["Terms", `<p>Last updated: 26 December 2026.</p><h2>1. Operator and scope</h2><p>These terms apply to purchases made through The Diplomatic District, an online retailer operating from Vienna, Austria. The shop sells formalwear, accessories and related goods to consumers. Contact us at <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a> or +43 688 6469 7117.</p><h2>2. Products and product information</h2><p>We describe each product with its available name, colour, material, size and product details. Product photos are illustrative of the item. Screen settings can affect how colours appear. Size guidance is general and the cut can vary between products.</p><p>We may correct obvious errors in product descriptions, prices or availability. If an error materially affects an order, we will contact you before dispatch and give you the choice to continue at the corrected terms or cancel for a refund.</p><h2>3. Account and customer information</h2><p>An account is required to place an order through the shop. You must provide accurate information and keep your sign-in details confidential. Tell us promptly if you believe that someone has used your account without permission.</p><h2>4. Placing an order</h2><p>Adding an item to your bag does not reserve it and does not create a contract. You submit an order by completing checkout and selecting the order button. We send an order acknowledgement with the order number. The acknowledgement confirms that we received the request; it does not by itself confirm acceptance.</p><p>The contract is formed when we accept the order, confirm that it is being prepared or dispatch the goods. The acceptance is shown in the order communication. If we cannot accept the order, we will tell you and refund any payment already taken.</p><h2>5. Prices and payment</h2><p>Prices are shown in euros. The product price, delivery charge and total are shown before you submit the order. Any applicable taxes are included or identified at checkout as required by law.</p><p>Payment is accepted through Stripe. Stripe’s secure payment page collects payment-card details. The Diplomatic District does not store the full card number. An order may remain unpaid until the Stripe payment step is completed. If payment fails, the order may be cancelled or held until payment is successfully completed.</p><h2>6. Delivery</h2><p>We deliver across Austria. Standard delivery normally takes 7–10 days. Standard delivery is free in Vienna. Standard delivery elsewhere is charged at the amount shown at checkout, and orders meeting the displayed free-delivery threshold are free. Express delivery is charged at the amount shown at checkout.</p><p>We use a tracked parcel service selected for the destination. We send available tracking information to the email connected with the order. If an accepted item cannot be supplied, we will contact you and refund the affected amount rather than substitute a different product without your agreement.</p><h2>7. Cancellation before dispatch</h2><p>You can cancel an order online while its status is “received”. If the order has already been confirmed or dispatched, use the withdrawal process or contact support. If the order was paid and cancellation is accepted, we refund the payment using the original payment method.</p><h2>8. Statutory withdrawal right</h2><p>For most goods, consumers may withdraw from an online contract within 14 days after receiving the goods without giving a reason. If one order is delivered in separate parts, the period normally runs from receipt of the last part.</p><p>To withdraw, use <a href="#withdraw">Withdraw from a contract</a> or send a clear statement to <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a>. After notifying us, return the goods within 14 days. You pay the direct return cost unless the goods are faulty or incorrect, or we have agreed otherwise. You are responsible for any loss in value caused by handling beyond what is needed to inspect the goods.</p><p>We refund the price of the returned goods and the cheapest standard delivery option offered at checkout. We may wait until the goods or proof of return reaches us, whichever occurs first. We use the original payment method and do not charge a refund fee.</p><p>The statutory withdrawal right may not apply to personalised or made-to-order goods, sealed goods that cannot be returned for health or hygiene reasons after opening, or other statutory exceptions. Any exception that applies will be stated before the order is placed.</p><h2>9. Faulty, damaged or incorrect goods</h2><p>If goods are faulty, damaged or different from the order, contact <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a> with the order number and a description of the issue. We will provide the remedy required by applicable consumer law. Mandatory warranty and consumer rights are not limited by these terms.</p><h2>10. Reviews and customer content</h2><p>You may submit a truthful review about an item you received. Do not submit unlawful, abusive, misleading or third-party personal information. You keep ownership of your review and give The Diplomatic District a non-exclusive permission to display it on the shop for operating and promoting the relevant product. We may remove content that breaches these terms or applicable law.</p><h2>11. Availability and maintenance</h2><p>We may update, suspend or maintain parts of the shop. We do not guarantee that the site will be uninterrupted or error-free. This does not affect rights connected with an accepted order or mandatory consumer protections.</p><h2>12. Liability</h2><p>The Diplomatic District is liable as required by mandatory law. Nothing in these terms excludes or limits liability for intentional conduct, gross negligence, injury to life, body or health, defective products or any liability that cannot legally be excluded. For other loss, liability is limited to the damage reasonably foreseeable at the time of contract formation.</p><h2>13. Governing law and disputes</h2><p>Austrian law applies, subject to mandatory consumer protections in the customer’s country of residence. The competent courts are in Vienna, Austria, where legally permitted. Please contact <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a> first so we can try to resolve a complaint quickly.</p><h2>14. Changes to these terms</h2><p>We may update these terms for future orders when the shop or the law changes. The version displayed when you submit an order applies to that order unless mandatory law requires otherwise.</p>`]
});
/* accounts: pages live in account-pages.js */
const go = (h, replace) => { forward = true; if (now === null) now = Routes.read(location); if (now === h) return route(); history[replace ? "replaceState" : "pushState"](null, "", Routes.url(h)); Motion.page(route); };
function drawUser() { const u = Accounts.user, a = $("#userA"); a.href = u ? "#account" : "#sign-in"; a.setAttribute("aria-label", u ? "Your account" : "Sign in"); a.classList.toggle("on", !!u); const ph = u && Accounts.profile?.photo; a.classList.toggle("pic", !!ph); $("svg", a).style.display = ph ? "none" : ""; $("img", a)?.remove(); if (ph) a.insertAdjacentHTML("beforeend", `<img src="${esc(ph)}" alt="" width="32" height="32">`); $$(".out").forEach(b => b.hidden = !u); $$("[data-user]").forEach(e => { e.textContent = u ? "Your account" : "Sign in or register"; e.setAttribute("href", u ? "#account" : "#sign-in"); }); }
const S = {
  X, sizeBtns, $, $$, esc, eur, view, picture, bySku, toast, add, openBag, go, get form() { return form; }, focusTitle: () => focusTitle(), withdrawFor: null, trackFor: null, drawUser: () => drawUser(), stars, loadStats, refreshShop, say: e => pages.say(e),
  signedIn() { saved = [...new Set([...saved, ...(Accounts.profile?.saved || [])])].filter(bySku); drawUser(); sync(); },
  signedOut() { saved = []; seen = []; keep("tdd-seen", seen); form = {}; drawUser(); sync(); }
};
// Products and delivery prices from the dashboard. Without them the shop uses js/products.js.
async function refreshShop() {
  const c = await Accounts.catalogue().catch(() => null); if (!c?.products?.length) return;
  const ties = () => JSON.stringify(inCat("ties").map(p => [p.sku, p.name, p.price, p.photos[0]])), was = ties();
  PRODUCTS.splice(0, PRODUCTS.length, ...c.products.filter(p => CATEGORIES.some(x => x.id === p.cat) && p.photos?.length).map(p => ({ ...p, price: p.price_cents / 100, line: p.line || "", sizes: p.sizes?.length ? p.sizes : undefined, codes: (p.codes || []).filter(x => CODES.some(y => y.id === x)), facts: p.facts?.length ? p.facts : [["Type", CATEGORIES.find(x => x.id === p.cat).name]] })));
  if (c.delivery) for (const k in SAMPLE_DELIVERY) SAMPLE_DELIVERY[k] = c.delivery[k] / 100;
  homeAll = null; lists(); if (Accounts.user) S.signedIn(); if (ties() !== was) drawHero();
}
// The dashboard is downloaded only when someone opens it.
let admin;
async function dashboard(h) {
  if (!Accounts.user) { pages.ask(h); go("sign-in", true); return; }
  if (!Accounts.isAdmin) return missing();
  if (!admin) {
    view.innerHTML = `<section class="sec"><div class="wrap"><h1>Dashboard</h1><p role="status">Loading…</p></div></section>`;
    try { await Promise.all([["link", "href", "css/admin.css"], ["script", "src", "js/admin.js"]].map(([t, a, u]) => [t, a, u + VERSION]).map(([t, a, u]) => new Promise((ok, no) => { const e = document.createElement(t); if (t === "link") e.rel = "stylesheet"; e[a] = u; e.onload = ok; e.onerror = no; document.head.append(e); }))); admin ||= adminPages(S); }
    catch { view.innerHTML = `<section class="sec"><div class="wrap empty"><h1>The dashboard didn’t load</h1><p>Check your connection, then reload the page.</p></div></section>`; return; }
  }
  if (now?.startsWith("admin")) admin(now);
}
const missing = () => { view.innerHTML = `<section class="sec"><div class="wrap empty"><h1>We can’t find that page</h1><a class="btn" href="shop/">Shop all</a></div></section>`; };

// Keeps the title, description, main address and product data in step with the page on screen.
function describe(h, heading) {
  const i = pageInfo(h), set = (sel, make, attr, v) => { let e = $(sel); if (!v) return e?.remove(); if (!e) { e = document.createElement(make[0]); e.setAttribute(make[1], make[2]); document.head.append(e); } e.setAttribute(attr, v); };
  document.title = i?.title || (heading ? `${heading} | The Diplomatic District` : "The Diplomatic District");
  set(`meta[name="description"]`, ["meta", "name", "description"], "content", i?.text); set(`link[rel="canonical"]`, ["link", "rel", "canonical"], "href", i?.url); set(`meta[name="robots"]`, ["meta", "name", "robots"], "content", i ? "" : "noindex");
  $("#data")?.remove(); if (i?.data) { const s = document.createElement("script"); s.type = "application/ld+json"; s.id = "data"; s.textContent = JSON.stringify(i.data); document.head.append(s); }
}

/* moving between pages: Back returns to the same place with the same filters */
let now = null, forward = false; const memo = {};
const focusTitle = () => { const h = $("h1", view) || $("h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
try { history.scrollRestoration = "manual"; } catch {}
addEventListener("scroll", () => { if (now !== null && !route.busy) (memo[now] ||= {}).y = scrollY; }, { passive: true });
function route() {
  const h = Routes.read(location), want = Routes.url(h);
  // Old "#" links, and private pages opened from another page, move to their proper address.
  if (h !== "not-found" && !location.search && location.pathname + location.hash !== want && location.hash !== "#main") history.replaceState(null, "", want);
  route.busy = true; const first = now === null, back = !first && !forward && memo[h], changed = h !== now;
  if (changed) {
    if (!first) memo[now] = { ...memo[now], filt }; sel = { qty: 1, opt: "" };
    if (back?.filt) filt = back.filt; else filt = { ...noFilt(), q: h === "search" ? route.q || $("#q").value.trim() : "" }; route.q = "";
    if (h !== "search") $("#q").value = ""; else $("#q").value = filt.q;
  }
  now = h; forward = false; hero.hidden = h !== "home"; document.body.classList.toggle("adm", h === "admin" || h.startsWith("admin-")); closeAll(); item.io?.disconnect();
  const [, kind, id] = h.match(/^(shop|for|item)-(.+)$/) || [];
  if (h === "home") home(back); else if (h === "shop" || h === "search") shop(); else if (kind === "shop" && CATEGORIES.some(c => c.id === id)) shop(id); else if (kind === "for" && CODES.some(c => c.id === id)) shop(null, id);
  else if (kind === "item") item(id); else if (h === "saved") savedPage(); else if (h === "dress-codes") codesPage(); else if (h === "reception-guide") guidePage(); else if (h === "checkout") checkout(); else if (h === "withdraw") withdraw(); else if (Object.hasOwn(helpP, h)) helpP[h](); else if (pages.route(h)) ;
  else if (h.startsWith("payment-success-") || h.startsWith("payment-cancelled-")) paymentReturn(h);
  else if (h === "admin" || h.startsWith("admin-")) dashboard(h);
  else if (TEXT()[h]) view.innerHTML = `<section class="sec"><div class="wrap prose"><h1>${TEXT()[h][0]}</h1>${TEXT()[h][1]}</div></section>`; else missing();
  $$("#cats a").forEach(a => a.getAttribute("href") === L(h) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const t = $("h1", view); describe(h, t?.textContent);
  $(".jump [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  if (changed && !first) { scrollTo(0, back?.y || 0); focusTitle(); }
  if (changed) Motion.scan(view);
  $(".top").classList.remove("away"); requestAnimationFrame(() => { route.busy = false; });
}

/* menu and overlays */
const menu = o => { $("#cats").classList.toggle("open", o); $("#menuBtn").setAttribute("aria-expanded", o); $("#menuBtn").setAttribute("aria-label", o ? "Close menu" : "Open menu"); };
const closeAll = () => { menu(false); $("#hints").hidden = true; if (bagD.open) bagD.close(); if (sheet.open) sheet.close(); };
sheet.addEventListener("close", () => { const f = $("#filters", sheet); if (f) $("#side")?.append(f); sheet.replaceChildren(); });
for (const d of [bagD, sheet]) d.addEventListener("click", e => { if (e.target === d) Motion.shut(d); }), d.addEventListener("cancel", e => { if (e.cancelable) { e.preventDefault(); Motion.shut(d); } });
$("#bagBtn").onclick = openBag; $("#menuBtn").onclick = e => menu(e.currentTarget.getAttribute("aria-expanded") !== "true");
small.addEventListener("change", () => { menu(false); if (sheet.open && sheet.className === "side") sheet.close(); });

document.addEventListener("click", e => {
  if (e.target.closest(".skip")) { e.preventDefault(); $("#main").focus(); return; }
  const a = e.target.closest("a[href]"), to = a && !e.defaultPrevented && !e.button && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && Routes.of(a);
  if (to) { e.preventDefault(); const same = to === now; go(to); if (same) scrollTo(0, 0); }
  const t = e.target.closest("[data-add],[data-save],[data-try],[data-shut],[data-n],[data-rm],[data-opt],[data-size],[data-photo],[data-q],[data-buy],[data-zoom],[data-undo],[data-off],[data-clear],[data-more]"); if (!t) return; const d = t.dataset;
  if (d.add) add(d.add);
  else if ("more" in d) showMore();
  else if (d.save) { const on = !saved.includes(d.save); saved = on ? [...saved, d.save] : saved.filter(x => x !== d.save); sync(); if (on) { Motion.pop($("svg", t), 1.4); Motion.pop($("#savedA svg"), 1.25); } if (now === "saved") savedPage(); on ? toast("Saved", "View saved", () => go("saved")) : toast("Removed from saved"); }
  else if (d.try) { tryOn = d.try; drawHero(); const b = $(`[data-try="${tryOn}"]`); b.focus({ preventScroll: true }); Motion.pop(b, 1.12); Motion.rise([$("#heroBuy p")], 0, 0, 10); }
  else if ("shut" in d) { const w = t.closest("dialog"); if (w) t.matches("a") ? w.close() : Motion.shut(w); }
  else if (d.n) { const i = +d.n, l = bag[i]; if (l.n + +d.d < 1) return drop(i); l.n = Math.min(20, l.n + +d.d); sync(); $(`[data-n="${i}"][data-d="${d.d}"]`, bagD)?.focus(); }
  else if (d.rm) drop(+d.rm);
  else if (d.size) { const s = sheet.dataset.sku; sheet.close(); add(s, 1, d.size); }
  else if (d.opt) { sel.opt = d.opt; $$("[data-opt]").forEach(b => b.setAttribute("aria-pressed", b === t)); $("#sizeErr").hidden = true; }
  else if (d.photo) { const p = PRODUCTS.find(x => "item-" + x.slug === now), f = p?.photos[+d.photo], img = $(".shot img"); if (f && img) { img.src = f; img.srcset = f; $$(`[data-photo]`).forEach(b => b.setAttribute("aria-pressed", b === t)); } }
  else if (d.q) { sel.qty = Math.max(1, Math.min(20, sel.qty + +d.q)); $("#qn").textContent = sel.qty; }
  else if ("buy" in d) buyNow();
  else if ("zoom" in d) zoom(PRODUCTS.find(x => "item-" + x.slug === now));
  else if ("undo" in d) { $("#toast").classList.remove("on"); undo?.(); }
  else if (d.off) { if (d.off === "max") filt.max = 0; else filt[d.off] = filt[d.off].filter(v => v !== d.v); const i = $(`#${d.off}-${CSS.escape(d.off === "max" ? "0" : d.v)}`); if (i) i.checked = d.off === "max"; shop.run(); $("#filterBtn").offsetParent ? $("#filterBtn").focus() : $("#sort").focus(); }
  else if ("clear" in d) { filt = { ...noFilt(), q: filt.q, sort: filt.sort }; $("#filters").reset(); $$("#filters input").forEach(i => i.checked = i.id === "max-0"); shop.run(); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { $("#hints").hidden = true; if ($("#cats").classList.contains("open")) { menu(false); $("#menuBtn").focus(); } }
  const r = e.target.closest?.(".rail"); if (r === e.target && r && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); r.scrollBy({ left: e.key === "ArrowRight" ? 240 : -240 }); }
});

/* search */
$("#q").oninput = e => {
  const v = e.target.value.trim(), b = $("#hints"); if (!v) return b.hidden = true;
  const all = find(v), r = all.slice(0, 5); b.hidden = false;
  b.innerHTML = r.length ? r.map(p => `<a href="${L(`item-${p.slug}`)}"><span class="pic">${picture(p, "", "48px")}</span><span>${esc(p.name)}</span><span>${priceText(p.price)}</span></a>`).join("") + (all.length > 5 ? `<button>See all ${all.length} results</button>` : "") : "<p>No match. Try “loafers”, “navy” or “black tie”.</p>";
};
document.addEventListener("pointerdown", e => { if (!e.target.closest("#find")) $("#hints").hidden = true; if (!e.target.closest(".top")) menu(false); });
$("#find").onsubmit = e => { e.preventDefault(); const q = $("#q").value.trim(); if (!q) return $("#q").focus(); $("#hints").hidden = true; $("#q").blur(); if (now === "search") { filt = { ...noFilt(), q }; shop(); scrollTo(0, 0); } else { route.q = q; go("search"); } };

/* on small screens the header slides away while reading down and returns on the way up */
let lastY = 0;
addEventListener("scroll", () => { const y = scrollY; if (Math.abs(y - lastY) < 8) return; $(".top").classList.toggle("away", small.matches && y > lastY && y > 160 && !$("#cats").classList.contains("open") && document.activeElement !== $("#q")); lastY = y; }, { passive: true });

for (const ev of ["popstate", "hashchange"]) addEventListener(ev, () => { if (now !== null && location.hash !== "#main" && Routes.read(location) !== now) Motion.page(route); });
const pages = accountPages(S), help = productHelp(S);
const helpP = helpPages(S, pages);
Accounts.changed = () => { if (Accounts.user) S.signedIn(); else S.signedOut(); if (now) route(); };
const SOCIAL = {
  instagram: ["Instagram", `<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="16.900" cy="7.100" r=".6" class="fill"/>`],
  facebook: ["Facebook", `<path class="fill" d="M13.700 21v-7.700h2.600l.4-3h-3V8.400c0-.9.3-1.500 1.500-1.500h1.600V4.200c-.3 0-1.200-.1-2.300-.1-2.300 0-3.900 1.400-3.900 4v2.200H8v3h2.600V21z"/>`],
  x: ["X", `<path d="M4 4l16 16M20 4L4 20"/><path d="M4 4h3.800L20 20h-3.800z" class="cut"/>`],
  linkedin: ["LinkedIn", `<path class="fill" d="M4.500 9.300h3.200V20H4.500zM6.100 4a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800zM9.900 9.300H13v1.500c.5-.9 1.600-1.800 3.200-1.800 3.300 0 3.900 2.200 3.900 5V20h-3.200v-5.300c0-1.300 0-2.900-1.800-2.900s-2 1.400-2 2.800V20H9.900z"/>`]
};
$("#social").innerHTML = Object.entries(SOCIAL).map(([k, [n, d]]) => { const u = SHOP_CONFIG.social?.[k]; if (!/^https:\/\//.test(u)) return ""; const i = `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`; return `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${n} (opens in a new tab)">${i}</a></li>`; }).join("");
const start = async s => { if (s?.form) form = s.form; if (s?.tryOn && bySku(s.tryOn)) tryOn = s.tryOn; drawHero(); let land = null; try { land = await Accounts.init(); } catch {} await refreshShop().catch(() => {}); if (Accounts.user) S.signedIn(); else { drawUser(); sync(); }
  if (land === "google") { pages.ask("account"); go(Accounts.googleNext, true); toast("You’re signed in"); } else if (land === "google-cancelled" || land === "google-failed") { pages.ask(Accounts.googleNext); go("sign-in", true); toast(land === "google-failed" ? "Google sign-in didn’t work. Try again or use your email." : "Google sign-in was cancelled"); } else if (land === "welcome") { go("account", true); toast("Your email is confirmed. Welcome."); } else if (land) go(land, true); if (now === null) route(); loadStats(); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ form, tryOn }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
