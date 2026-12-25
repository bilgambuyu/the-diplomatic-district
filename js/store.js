{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const eur = n => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(n);
const priceText = n => n == null ? "Price to be confirmed" : eur(n);
const bySku = s => PRODUCTS.find(p => p.sku === s), view = $("#view"), hero = $("#hero");
const hasPendingPrice = () => bag.some(l => bySku(l.sku)?.price == null);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let bag = load("tdd-bag", []).filter(l => bySku(l.sku)).map(l => bySku(l.sku).options ? l : { ...l, opt: "" }), saved = load("tdd-saved", []).filter(bySku);
let code = "lounge", tryOn = "TDD-102", filt = { q: "", colour: [], code: [], max: 0, sort: "new" };
let form = {}, sel = { qty: 1, opt: "" }, lastFocus;

const picture = (p, alt = "") => `<img src="${p.photos[0]}" alt="${esc(alt)}" width="600" height="600" loading="lazy">`;
const heart = `<svg viewBox="0 0 24 24"><path d="M12 20S3.500 15 3.500 8.800A4.600 4.600 0 0 1 12 6.300a4.600 4.600 0 0 1 8.500 2.500C20.500 15 12 20 12 20z"/></svg>`;
const card = p => `<article class="card"><a class="pic" href="#item-${p.slug}" tabindex="-1" aria-hidden="true">${picture(p)}</a>
<button class="heart" data-save="${p.sku}" aria-pressed="${saved.includes(p.sku)}" aria-label="Save ${esc(p.name)}">${heart}</button>
<h3><a href="#item-${p.slug}">${esc(p.name)}</a></h3><p>${esc(p.facts[0][1])}</p>
<div class="row"><span class="price">${priceText(p.price)}</span><button class="add" data-add="${p.sku}" aria-label="Add ${esc(p.name)} to bag">+</button></div></article>`;
const toast = t => { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2400); };

/* bag */
const subtotal = () => bag.reduce((s, l) => s + (bySku(l.sku).price == null ? 0 : bySku(l.sku).price * l.n), 0);
const ship = (m = "standard") => !bag.length || hasPendingPrice() ? null : m === "express" ? SAMPLE_DELIVERY.express : subtotal() >= SAMPLE_DELIVERY.freeFrom ? 0 : SAMPLE_DELIVERY.standard;
function add(sku, n = 1, opt) {
  const p = bySku(sku); opt = opt || (p.options ? p.options[0] : "");
  const l = bag.find(x => x.sku === sku && x.opt === opt);
  l ? l.n = Math.min(20, l.n + n) : bag.push({ sku, n, opt });
  sync(); toast("Added to your bag");
}
function sync() {
  keep("tdd-bag", bag); keep("tdd-saved", saved);
  const n = bag.reduce((s, l) => s + l.n, 0), b = $("#bagN"), s = $("#savedN");
  b.textContent = n; b.hidden = !n; s.textContent = saved.length; s.hidden = !saved.length;
  $("#bagBtn").setAttribute("aria-label", `Open bag, ${n} item${n === 1 ? "" : "s"}`);
  $$("[data-save]").forEach(e => e.setAttribute("aria-pressed", saved.includes(e.dataset.save)));
  if (!$("#bag").hidden) drawBag();
}
const totals = m => hasPendingPrice() ? `<p><span>Items</span><span>Price to be confirmed</span></p><p><span>Delivery</span><span>Price to be confirmed</span></p><p class="tot"><span>Total</span><span>Price to be confirmed</span></p>` : `<p><span>Items</span><span>${eur(subtotal())}</span></p><p><span>Delivery</span><span>${ship(m) ? eur(ship(m)) : "Free"}</span></p><p class="tot"><span>Total</span><span>${eur(subtotal() + ship(m))}</span></p>`;
function drawBag() {
  const left = SAMPLE_DELIVERY.freeFrom - subtotal();
  $("#bag").innerHTML = `<header><h2 id="bagT">Your bag</h2><button class="ico" data-close aria-label="Close bag"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header>` + (!bag.length
    ? `<div class="empty"><p>Your bag is empty.</p><a class="btn" href="#shop" data-close>Shop all</a></div>`
    : `<p>${hasPendingPrice() ? "Delivery and total will be calculated after prices are confirmed" : left > 0 ? `Add ${eur(left)} more for free delivery` : "Delivery is free on this order"}</p><div class="meter"><i style="width:${hasPendingPrice() ? 0 : Math.min(100, subtotal() / SAMPLE_DELIVERY.freeFrom * 100)}%"></i></div>
<div class="lines">${bag.map((l, i) => { const p = bySku(l.sku); return `<div class="line"><div class="pic">${picture(p)}</div><div><h3>${esc(p.name)}</h3>${l.opt ? `<p class="small">${esc(l.opt)}</p>` : ""}<div class="qty"><button data-n="${i}" data-d="-1" aria-label="One fewer">−</button><span>${l.n}</span><button data-n="${i}" data-d="1" aria-label="One more">+</button></div></div><div><b>${p.price == null ? "Price to be confirmed" : eur(p.price * l.n)}</b><br><button class="rm" data-rm="${i}">Remove</button></div></div>`; }).join("")}</div>
<div class="sum">${totals()}<a class="btn br" href="#checkout" data-close>Go to checkout</a></div>`);
}
function openBag(o) {
  if (o) lastFocus = document.activeElement;
  $("#bag").hidden = $("#shade").hidden = !o; document.body.style.overflow = o ? "hidden" : "";
  if (o) { drawBag(); $("#bag [data-close]").focus(); } else lastFocus?.focus?.();
}

/* hero */
function drawHero() {
  const ties = PRODUCTS.filter(p => p.cat === "ties"), p = bySku(tryOn);
  $("#swatches").innerHTML = ties.map(t => `<button data-try="${t.sku}" aria-pressed="${t.sku === tryOn}" aria-label="${esc(t.name)}"><img src="${t.photos[0]}" alt=""></button>`).join("");
  $("#heroBuy").innerHTML = `<p>${esc(p.name)}, ${priceText(p.price)}</p><div><button class="btn" data-add="${p.sku}">Add this set</button><a class="btn alt" href="#shop">Shop everything</a></div>`;
  $("#bust").innerHTML = picture(p, p.name).replace(` loading="lazy"`, "");
}

/* pages */
const wearList = c => `<ul class="wear">${c.wear.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ul>`;
function inviteHtml() {
  const c = CODES.find(x => x.id === code);
  return `<div class="wrap"><div class="paper">The Ambassador<br>requests the pleasure of your company at<strong>${c.event}</strong>on Thursday at seven o’clock<br><mark>${c.name}</mark></div>
<div><h2>What does the invitation say?</h2><div class="chips" role="group" aria-label="Dress code">${CODES.map(x => `<button data-code="${x.id}" aria-pressed="${x.id === code}">${x.name}</button>`).join("")}</div><p>${c.means}</p>${wearList(c)}<a class="btn br" href="#for-${c.id}">See what suits this card</a></div></div>`;
}
function home() {
  const tile = c => `<a class="tile" href="#shop-${c.id}"><span class="pic">${picture(PRODUCTS.find(p => p.cat === c.id))}</span><b>${c.name}</b><small>${c.note}</small></a>`;
  view.innerHTML = `<section class="sec"><div class="wrap"><div class="head"><h2>Shop by category</h2></div><div class="tiles">${CATEGORIES.map(tile).join("")}</div></div></section>
<section class="sec invite" id="invite">${inviteHtml()}</section>
<section class="sec"><div class="wrap"><div class="head"><h2>Tie sets, squares and scarves</h2><a href="#shop">See all</a></div><div class="grid">${PRODUCTS.filter(p => p.cat !== "watches").map(card).join("")}</div></div></section>
<section class="sec night"><div class="wrap"><div class="head"><h2>On the wrist</h2><a href="#shop-watches">All watches</a></div><div class="rail" tabindex="0" aria-label="Watches">${PRODUCTS.filter(p => p.cat === "watches").map(card).join("")}</div></div></section>
<section class="facts"><div class="wrap"><div><h3>Delivery</h3><p>Standard ${eur(SAMPLE_DELIVERY.standard)}, free from ${eur(SAMPLE_DELIVERY.freeFrom)}.</p></div><div><h3>14 days to change your mind</h3><p>Withdraw online in two steps, without giving a reason.</p></div><div><h3>Not sure what to wear?</h3><p><a href="#dress-codes">Read the dress codes</a> in plain words.</p></div></div></section>`;
}
function shop(cat, codeId) {
  const c = CATEGORIES.find(x => x.id === cat), d = CODES.find(x => x.id === codeId);
  const base = PRODUCTS.filter(p => (!c || p.cat === cat) && (!d || p.codes.includes(codeId)));
  const uniq = k => [...new Set(base.flatMap(p => p[k]))];
  view.innerHTML = `<section class="sec"><div class="wrap"><div class="head"><h1>${c ? c.name : d ? d.name : filt.q ? "Search results" : "Everything in the shop"}</h1></div>${d ? `<p style="margin:-8px 0 22px;max-width:62ch">${d.means}</p>` : ""}
<div class="shop"><form class="filters" id="filters"><fieldset><legend>Colour</legend>${uniq("colour").sort().map(x => `<label><input type="checkbox" name="colour" value="${x}" id="c-${x}" ${filt.colour.includes(x) ? "checked" : ""}>${x}</label>`).join("")}</fieldset>${d ? "" : `<fieldset><legend>Dress code</legend>${CODES.filter(x => base.some(p => p.codes.includes(x.id))).map(x => `<label><input type="checkbox" name="code" value="${x.id}" id="d-${x.id}" ${filt.code.includes(x.id) ? "checked" : ""}>${x.name}</label>`).join("")}</fieldset>`}<fieldset><legend>Price</legend>${[[0, "Any price"], [30, "Up to €30"], [75, "Up to €75"], [120, "Up to €120"]].map(([v, t]) => `<label><input type="radio" name="max" value="${v}" id="m-${v}" ${filt.max === v ? "checked" : ""}>${t}</label>`).join("")}</fieldset></form>
<div><div class="tools"><span id="count" role="status"></span><button class="btn alt" id="filterBtn" aria-expanded="false">Filters</button><label><span class="sr">Sort by</span><select id="sort"><option value="new">Our order</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select></label></div><div id="results"></div></div></div></div></section>`;
  $("#sort").value = filt.sort;
  const run = () => {
    const words = filt.q.toLowerCase().split(/\s+/).filter(Boolean);
    let r = base.filter(p => (!filt.colour.length || filt.colour.includes(p.colour)) && (!filt.code.length || filt.code.some(x => p.codes.includes(x))) && (!filt.max || (p.price != null && p.price <= filt.max)) && words.every(w => hay(p).includes(w)));
    if (filt.sort !== "new") r.sort((a, b) => { if (a.price == null) return 1; if (b.price == null) return -1; return filt.sort === "low" ? a.price - b.price : b.price - a.price; });
    $("#count").textContent = `${r.length} item${r.length === 1 ? "" : "s"}${filt.q ? ` for “${filt.q}”` : ""}`;
    $("#results").innerHTML = r.length ? `<div class="grid">${r.map(card).join("")}</div>` : `<div class="empty"><p>Nothing matches that yet.</p><button class="btn" id="clear">Clear filters</button></div>`;
  };
  $("#filters").onchange = e => { const f = new FormData($("#filters")); filt.colour = f.getAll("colour"); filt.code = f.getAll("code"); filt.max = +f.get("max"); run(); };
  $("#sort").onchange = e => { filt.sort = e.target.value; run(); };
  $("#filterBtn").onclick = e => e.target.setAttribute("aria-expanded", $("#filters").classList.toggle("open"));
  run();
}
const hay = p => [p.name, p.line, p.cat, CATEGORIES.find(c => c.id === p.cat).name, p.colour, ...p.facts.flat(), ...(p.options || []), ...p.codes.map(c => CODES.find(x => x.id === c).name)].join(" ").toLowerCase();
function item(slug) {
  const p = PRODUCTS.find(x => x.slug === slug); if (!p) return missing();
  const c = CATEGORIES.find(x => x.id === p.cat); if (p.options && !p.options.includes(sel.opt)) sel.opt = p.options[0];
  const more = PRODUCTS.filter(x => x !== p && x.codes.some(y => p.codes.includes(y))).sort((a, b) => (a.cat === p.cat) - (b.cat === p.cat)).slice(0, 4);
  view.innerHTML = `<section class="sec"><div class="wrap"><p class="crumb"><a href="#shop">Shop</a> / <a href="#shop-${c.id}">${c.name}</a></p><div class="prod"><div><div class="shot">${picture(p, p.name)}</div>${p.source ? `<p class="small source" style="margin-top:8px">Image source: <a href="${esc(p.source.url)}" target="_blank" rel="noopener noreferrer">${esc(p.source.label)}</a></p>` : ""}</div>
<div class="info"><h1>${esc(p.name)}</h1><p class="price">${priceText(p.price)}</p><p>${esc(p.line)}</p>
${p.options ? `<div><b>Pattern</b><div class="opts" style="margin-top:8px">${p.options.map(o => `<button data-opt="${o}" aria-pressed="${o === sel.opt}">${o}</button>`).join("")}</div></div>` : ""}
<div class="buy"><div class="qty"><button data-q="-1" aria-label="One fewer">−</button><span id="qn">${sel.qty}</span><button data-q="1" aria-label="One more">+</button></div><button class="btn br" id="addMain">Add to bag</button></div>
<button class="btn alt" data-save="${p.sku}" aria-pressed="${saved.includes(p.sku)}">Save for later</button>
<dl>${p.facts.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}<dt>Item number</dt><dd>${p.sku}</dd><dt>Manufacturer</dt><dd>${esc(p.maker || "To be added before launch")}</dd><dt>EU contact</dt><dd>${esc(p.responsible || "To be added before launch")}</dd></dl>
<div><b>Right for</b><div class="chips" style="margin:8px 0 0">${p.codes.map(x => `<a href="#for-${x}">${CODES.find(y => y.id === x).name}</a>`).join("")}</div></div></div></div></div></section>
<section class="sec" style="background:var(--mist)"><div class="wrap"><div class="head"><h2>Goes well with</h2></div><div class="grid">${more.map(card).join("")}</div></div></section>`;
  $("#addMain").onclick = () => { add(p.sku, sel.qty, sel.opt); openBag(true); };
}
const savedPage = () => { const s = saved.map(bySku); view.innerHTML = `<section class="sec"><div class="wrap"><div class="head"><h1>Saved items</h1></div>${s.length ? `<div class="grid">${s.map(card).join("")}</div>` : `<div class="empty"><p>Tap the heart on anything you want to come back to.</p><a class="btn" href="#shop">Shop all</a></div>`}</div></section>`; };
const codesPage = () => { view.innerHTML = `<section class="sec"><div class="wrap"><div class="head"><h1>Dress codes in plain words</h1></div><p style="max-width:62ch;margin-bottom:26px">Customs differ between countries and hosts. If the card leaves room for doubt, ask the host’s protocol office.</p><div class="codes">${CODES.map(c => `<div class="code"><div><h2>${c.name}</h2><p style="margin:10px 0 16px">${c.means}</p><a class="btn alt" href="#for-${c.id}">Shop this look</a></div>${wearList(c)}</div>`).join("")}</div></div></section>`; };

const FIELDS = [["email", "Email", "email"], ["name", "Full name", "name"], ["org", "Organization or mission", "organization", 1], ["street", "Street and number", "address-line1"], ["zip", "Postcode", "postal-code"], ["city", "City", "address-level2"], ["country", "Country", "country-name"]];
const field = ([id, t, ac, optional]) => `<label class="field" for="f-${id}">${t}${optional ? " <small>Optional</small>" : ""}<input id="f-${id}" name="${id}" type="${id === "email" ? "email" : "text"}" autocomplete="${ac}" value="${esc(form[id] || "")}" ${optional ? "" : "required"}><span class="err" hidden></span></label>`;
function checkout() {
  if (!bag.length) { view.innerHTML = `<section class="sec"><div class="wrap empty"><h1>Your bag is empty</h1><a class="btn" href="#shop">Shop all</a></div></section>`; return; }
  if (hasPendingPrice()) { view.innerHTML = `<section class="sec"><div class="wrap empty"><h1>Prices to be confirmed</h1><p>One or more preview items in your bag do not have a verified price yet. They can be purchased after the catalogue is updated.</p><a class="btn" href="#shop">Continue browsing</a></div></section>`; return; }
  const F = FIELDS.map(field), m = form.ship || "standard";
  view.innerHTML = `<section class="sec"><div class="wrap"><div class="head"><h1>Checkout</h1></div><div class="pay"><form id="pay" novalidate>${F.slice(0, 4).join("")}<div class="two">${F[4]}${F[5]}</div>${F[6]}
<h2 style="font-size:22px;margin-top:10px">Delivery</h2>${[["standard", "Standard"], ["express", "Express"]].map(([v, t]) => `<label class="radio" for="s-${v}"><input type="radio" name="ship" id="s-${v}" value="${v}" ${m === v ? "checked" : ""}>${t}<b>${ship(v) ? eur(ship(v)) : "Free"}</b></label>`).join("")}
<h2 style="font-size:22px;margin-top:10px">Payment</h2><p class="box">Card, PayPal and bank payment appear here once a payment provider is connected. This preview never asks for card details.</p><button class="btn br">Place trial order</button><p class="small">Nothing is charged, sent or stored.</p></form>
<div class="box"><h2 style="font-size:22px;margin-bottom:10px">Your order</h2><div class="sum">${bag.map(l => `<p><span>${l.n} × ${esc(bySku(l.sku).name)}${l.opt ? `, ${esc(l.opt)}` : ""}</span><span>${bySku(l.sku).price == null ? "Price to be confirmed" : eur(l.n * bySku(l.sku).price)}</span></p>`).join("")}<hr style="border:0;border-top:1px solid var(--line)"><div id="tot">${totals(m)}</div></div></div></div></div></section>`;
  const fm = $("#pay");
  fm.oninput = e => { const w = e.target.closest('.field'); if (w) { w.classList.remove('bad'); $('.err', w).hidden = true; e.target.removeAttribute('aria-invalid'); } form[e.target.name] = e.target.value; if (e.target.name === "ship") $("#tot").innerHTML = totals(form.ship); };
  fm.onsubmit = e => {
    e.preventDefault(); let first;
    $$("input[required]", fm).forEach(i => { const ok = i.value.trim() && i.checkValidity(), w = i.closest(".field"), er = $(".err", w); w.classList.toggle("bad", !ok); er.hidden = ok; er.textContent = i.id === "f-email" && i.value ? "Check the email address" : "Please fill this in"; i.setAttribute("aria-invalid", !ok); if (!ok) first ||= i; });
    if (first) return first.focus();
    const t = eur(subtotal() + ship(form.ship)); bag = []; form = {}; sync();
    view.innerHTML = `<section class="sec"><div class="wrap empty"><h1>Trial order complete</h1><p>The total was ${t}. This is where a customer would see their order number and receive an email.</p><a class="btn" href="#home">Back to the shop</a></div></section>`; scrollTo(0, 0);
  };
}
function withdraw() {
  view.innerHTML = `<section class="sec"><div class="wrap prose"><h1>Withdraw from a contract</h1><p>You have 14 days after delivery to change your mind. You don’t need to give a reason.</p><form id="wd" style="display:grid;gap:14px"><label class="field" for="w-order">Order number<input id="w-order" name="order" required></label><label class="field" for="w-name">Full name<input id="w-name" name="name" autocomplete="name" required></label><label class="field" for="w-email">Email for the confirmation<input id="w-email" name="email" type="email" autocomplete="email" required></label><button class="btn">Continue</button></form></div></section>`;
  $("#wd").onsubmit = e => { e.preventDefault(); const o = e.target.order.value; view.innerHTML = `<section class="sec"><div class="wrap prose"><h1>Confirm withdrawal</h1><p>You are withdrawing from order ${esc(o)}.</p><button class="btn" id="wc" style="justify-self:start">Confirm withdrawal</button></div></section>`; $("#wc").onclick = () => { view.innerHTML = `<section class="sec"><div class="wrap prose"><h1>This is where it is confirmed</h1><p>In the live shop, the customer gets an email with the date and time at once. In this preview nothing was sent.</p><a class="btn" href="#home" style="justify-self:start">Back to the shop</a></div></section>`; }; };
}
const TEXT = {
  delivery: ["Delivery & returns", `<p>Sample terms, to be replaced with your own.</p><h2>Delivery</h2><p>Standard ${eur(SAMPLE_DELIVERY.standard)}, free from ${eur(SAMPLE_DELIVERY.freeFrom)}. Express ${eur(SAMPLE_DELIVERY.express)}.</p><h2>Returns</h2><p>Customers in the EU can withdraw within 14 days of delivery. <a href="#withdraw">Start a withdrawal</a>.</p>`],
  imprint: ["Imprint", "<p>To be completed before launch: business name, legal form, address, email, phone, company register and VAT number, and trade authority.</p>"],
  privacy: ["Privacy", "<p>To be completed before launch, together with the payment, email and hosting providers you choose.</p><h2>In this preview</h2><p>Your bag and saved items stay in your own browser. What you type at checkout is not sent or stored.</p>"],
  terms: ["Terms", "<p>To be completed before launch. Have them checked by a lawyer or your chamber of commerce.</p>"]
};
const missing = () => { view.innerHTML = `<section class="sec"><div class="wrap empty"><h1>We can’t find that page</h1><a class="btn" href="#shop">Shop all</a></div></section>`; };

let prev = null;
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || "home"; if (h === "main") return;
  hero.hidden = h !== "home"; $("#cats").classList.remove("open"); $("#menuBtn").setAttribute("aria-expanded", false);
  if (h !== prev) { sel = { qty: 1, opt: "" }; if (h !== "search") $("#q").value = ""; if (h !== "search") filt = { ...filt, q: "", colour: [], code: [], max: 0 }; }
  if (h === "home") home(); else if (h === "shop" || h === "search") shop(); else if (h.startsWith("shop-")) CATEGORIES.some(c => c.id === h.slice(5)) ? shop(h.slice(5)) : missing(); else if (h.startsWith("for-")) CODES.some(c => c.id === h.slice(4)) ? shop(null, h.slice(4)) : missing();
  else if (h.startsWith("item-")) item(h.slice(5)); else if (h === "saved") savedPage(); else if (h === "dress-codes") codesPage(); else if (h === "checkout") checkout(); else if (h === "withdraw") withdraw();
  else if (TEXT[h]) view.innerHTML = `<section class="sec"><div class="wrap prose"><h1>${TEXT[h][0]}</h1>${TEXT[h][1]}</div></section>`; else missing();
  $$("#cats a").forEach(a => a.getAttribute("href") === "#" + h ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (prev !== null && h !== prev) scrollTo(0, 0); prev = h;
}

document.addEventListener("click", e => {
  const t = e.target.closest("[data-add],[data-save],[data-try],[data-code],[data-close],[data-n],[data-rm],[data-opt],[data-q],#clear"); if (!t) return; const d = t.dataset;
  if (d.add) add(d.add);
  else if (d.save) { saved = saved.includes(d.save) ? saved.filter(x => x !== d.save) : [...saved, d.save]; sync(); toast(saved.includes(d.save) ? "Saved" : "Removed from saved"); if (prev === "saved") savedPage(); }
  else if (d.try) { tryOn = d.try; drawHero(); $(`[data-try="${tryOn}"]`).focus(); }
  else if (d.code) { code = d.code; $("#invite").innerHTML = inviteHtml(); $(`[data-code="${code}"]`).focus(); }
  else if ("close" in d) openBag(false);
  else if (d.n) { const l = bag[d.n]; l.n = Math.min(20, l.n + +d.d); if (l.n < 1) bag.splice(d.n, 1); sync(); if (prev === "checkout") checkout(); }
  else if (d.rm) { bag.splice(d.rm, 1); sync(); if (prev === "checkout") checkout(); }
  else if (d.opt) { sel.opt = d.opt; route(); $(`[data-opt="${d.opt}"]`).focus(); }
  else if (d.q) { sel.qty = Math.max(1, Math.min(20, sel.qty + +d.q)); $("#qn").textContent = sel.qty; }
  else { filt = { q: "", colour: [], code: [], max: 0, sort: filt.sort }; $("#q").value = ""; route(); }
});
$("#bagBtn").onclick = () => openBag(true); $("#shade").onclick = () => openBag(false);
$("#menuBtn").onclick = e => e.currentTarget.setAttribute("aria-expanded", $("#cats").classList.toggle("open"));
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("#bag").hidden) openBag(false); $("#hints").hidden = true; }
  if (e.key === "Tab" && !$("#bag").hidden) { const f = $$("a,button", $("#bag")), a = document.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
});
$("#q").oninput = e => {
  const w = e.target.value.trim().toLowerCase().split(/\s+/).filter(Boolean), b = $("#hints"); if (!w.length) return b.hidden = true;
  const r = PRODUCTS.filter(p => w.every(x => hay(p).includes(x))).slice(0, 5); b.hidden = false;
  b.innerHTML = r.length ? r.map(p => `<a href="#item-${p.slug}"><span class="pic">${picture(p)}</span><span>${esc(p.name)}</span><span>${priceText(p.price)}</span></a>`).join("") : "<p>No match. Try “watch”, “grey” or “black tie”.</p>";
};
$("#hints").onclick = () => { $("#hints").hidden = true; $("#q").value = ""; };
document.addEventListener("pointerdown", e => { if (!e.target.closest("#find")) $("#hints").hidden = true; });
$("#find").onsubmit = e => { e.preventDefault(); $("#hints").hidden = true; filt = { q: $("#q").value.trim(), colour: [], code: [], max: 0, sort: filt.sort }; if (location.hash === "#search") route(); else location.hash = "search"; };
addEventListener("hashchange", route);
const start = s => { if (s?.form) form = s.form; if (s?.tryOn && bySku(s.tryOn)) tryOn = s.tryOn; drawHero(); sync(); route(); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ form, tryOn }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
