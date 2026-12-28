// The shop dashboard. Downloaded only when an admin opens it. Hiding it is not what protects it:
// the database checks the admin list on every call (supabase/admin.sql).
function adminPages(S) {
  const { $, $$, esc, view, toast, go, X } = S, A = Accounts, api = A.admin;
  const eur = c => S.eur((c || 0) / 100), n1 = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const date = (t, o = { day: "numeric", month: "short", year: "numeric" }) => new Intl.DateTimeFormat("en-GB", o).format(new Date(t)), when = t => date(t, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const say = e => S.say(e), thumb = f => String(f || "").replace(/\.webp$/, "-s.webp"), pic = (f, w = 56) => `<span class="apic">${f ? `<img src="${esc(thumb(f))}" alt="" width="${w}" height="${w}" loading="lazy">` : ""}</span>`;
  const FLOW = ["received", "confirmed", "packed", "shipped", "delivered"], NAME = { received: "New", confirmed: "Confirmed", packed: "Packed", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled" };
  const NEXT = { received: "Confirm order", confirmed: "Mark as packed", packed: "Mark as sent", shipped: "Mark as delivered" };
  const TABS = [["admin", "Overview"], ["admin-orders", "Orders"], ["admin-products", "Products"], ["admin-customers", "Customers"], ["admin-returns", "Withdrawals"], ["admin-reviews", "Reviews"]];
  let D = null, here = "", days = 30; const look = { orders: { s: "", q: "", n: 40 }, products: { q: "", cat: "", n: 40 }, customers: { q: "", n: 40 } };
  const badge = o => `<span class="bdg ${o.withdrawn_at && !o.withdrawal_done_at ? "hot" : o.status}">${o.withdrawn_at ? (o.withdrawal_done_at ? "Withdrawn, settled" : "Withdrawn") : NAME[o.status]}</span>`;
  const counts = o => o.status !== "cancelled" && !o.withdrawn_at, waiting = () => D.orders.filter(o => o.withdrawn_at && !o.withdrawal_done_at);
  const prod = sku => D.products.find(p => p.sku === sku), row = (href, cells, cls = "") => `<li><a class="arow ${cls}" href="${href}">${cells}</a></li>`;
  const orderRow = o => row(`#admin-order-${esc(o.number)}`, `<span class="grow"><b>${esc(o.full_name)}</b><small>${esc(o.number)}, ${when(o.created_at)}</small></span>${badge(o)}<b class="num">${eur(o.total_cents)}</b>`);
  const none = t => `<p class="anone">${t}</p>`, more = (k, total) => total > look[k].n ? `<button class="btn alt" data-amore="${k}">Show more</button>` : "";

  /* frame: the heading appears at once, the content when the data is there */
  async function frame(tab, title, draw, back) {
    view.innerHTML = `<section class="sec aroot"><div class="wrap"><nav class="anav" aria-label="Dashboard">${TABS.map(([h, t]) => `<a href="#${h}" ${h === tab ? `aria-current="page"` : ""}>${t}<i data-n="${h}"></i></a>`).join("")}<a href="./" class="shoplink">Go to the shop</a></nav><div class="abody">${back ? `<a class="aback" href="#${back[0]}">Back to ${back[1]}</a>` : ""}<h1>${title}</h1>${A.live ? "" : `<p class="atrial">Trial mode: this shows only what was ordered in this browser. Real orders appear once Supabase is connected.</p>`}<div id="ab"><p role="status">Loading…</p></div></div></div></section>`;
    document.title = `${title.replace(/<[^>]+>/g, "")}, dashboard`; const at = here; $(".anav [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
    try { const fresh = await api.data(); if (at !== here) return; D = fresh; } catch (e) { if (at === here) $("#ab").innerHTML = `<p class="err box" role="alert">${say(e)}</p><button class="btn" data-aretry>Try again</button>`; return; }
    const dot = { "admin-orders": D.orders.filter(o => o.status === "received" && !o.withdrawn_at).length, "admin-returns": waiting().length }; $$("[data-n]").forEach(i => { const n = dot[i.dataset.n]; i.innerHTML = n ? `${n}<span class="sr"> waiting</span>` : ""; });
    draw($("#ab"));
  }
  // Runs a change, says how it went, then redraws from the saved data.
  const act = async (b, fn, done) => { if (b.disabled) return; b.disabled = true; try { await fn(); toast(done); const y = scrollY; await run(here); scrollTo(0, y); $("#ab h2, #ab a, h1", view)?.blur?.(); } catch (e) { b.disabled = false; toast(say(e)); } };
  // Steps that are hard to take back ask for a second tap.
  const twice = (b, text) => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.dataset.was = b.textContent; b.textContent = text; setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.sure; b.textContent = b.dataset.was; } }, 5000); return false; };

  /* overview */
  function chart(list) {
    const wide = days > 30, step = wide ? 7 : 1, count = Math.ceil(days / step), end = new Date(); end.setHours(24, 0, 0, 0);
    const at = i => { const d = new Date(end); d.setDate(d.getDate() - (count - i) * step); return d; }, bars = Array.from({ length: count }, (_, i) => ({ from: at(i), to: at(i + 1), v: 0, n: 0 }));
    list.forEach(o => { const t = new Date(o.created_at), b = bars.find(x => t >= x.from && t < x.to); if (b) { b.v += o.total_cents; b.n++; } });
    const top = Math.max(...bars.map(b => b.v)), unit = 10 ** Math.floor(Math.log10(Math.max(top, 1000))), max = Math.max(1000, Math.ceil(top / unit * 2) / 2 * unit), d = { day: "numeric", month: "short" }, name = b => wide ? `${date(b.from, d)} to ${date(new Date(b.to - 1), d)}` : date(b.from, d);
    return `<figure class="chart"><figcaption><h2>Order value ${wide ? "per week" : "per day"}</h2><p id="tip" role="status">${top ? "Point at a bar, or use the arrow keys, to see its value." : "No orders in this period."}</p></figcaption>
<div class="plot" tabindex="0" role="group" aria-label="Order value ${wide ? "per week" : "per day"}"><span class="axis" style="bottom:100%">${S.eur(max / 100).replace(/\.00$/, "")}</span><span class="axis" style="bottom:50%">${S.eur(max / 200).replace(/\.00$/, "")}</span>${bars.map((b, i) => `<div class="col" data-tip="${name(b)}: ${eur(b.v)}, ${n1(b.n, "order")}"><i style="height:${b.v / max * 100}%"></i></div>`).join("")}</div>
<div class="xs"><span>${date(bars[0].from, d)}</span><span>${date(bars[count >> 1].from, d)}</span><span>${wide ? "This week" : "Today"}</span></div>
<details><summary>See the numbers as a table</summary><table class="atab"><thead><tr><th scope="col">${wide ? "Week" : "Day"}</th><th scope="col">Orders</th><th scope="col">Value</th></tr></thead><tbody>${bars.filter(b => b.n).reverse().map(b => `<tr><th scope="row">${name(b)}</th><td>${b.n}</td><td>${eur(b.v)}</td></tr>`).join("") || `<tr><td colspan="3">No orders in this period.</td></tr>`}</tbody></table></details></figure>`;
  }
  const overview = () => frame("admin", "Overview", el => {
    const since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - days + 1); const inTime = D.orders.filter(o => new Date(o.created_at) >= since), good = inTime.filter(counts), sum = good.reduce((s, o) => s + o.total_cents, 0);
    const open = s => D.orders.filter(o => o.status === s && !o.withdrawn_at).length, todo = [[open("received"), "to confirm", "received"], [open("confirmed"), "to pack", "confirmed"], [open("packed"), "to send", "packed"]].filter(x => x[0]), w = waiting().length, sold = {};
    good.forEach(o => o.items.forEach(i => { const s = sold[i.sku] ||= { sku: i.sku, name: i.name, n: 0, v: 0 }; s.n += i.qty; s.v += i.qty * i.price_cents; })); const best = Object.values(sold).sort((a, b) => b.n - a.n || b.v - a.v).slice(0, 5);
    const sample = D.orders.some(o => o.sample);
    el.innerHTML = `<h2>To do</h2><div class="todo">${todo.map(([n, t, s]) => `<a href="#admin-orders" data-pick="${s}"><b>${n}</b> ${t}</a>`).join("")}${w ? `<a class="hot" href="#admin-returns"><b>${w}</b> withdrawal${w === 1 ? "" : "s"} to settle</a>` : ""}${todo.length || w ? "" : none("Nothing is waiting for you.")}</div>
<div class="aline"><h2>How it’s going</h2><label class="sr" for="aday">Period</label><select id="aday">${[[7, "Last 7 days"], [30, "Last 30 days"], [91, "Last 13 weeks"]].map(([v, t]) => `<option value="${v}" ${v === days ? "selected" : ""}>${t}</option>`).join("")}</select></div>
<dl class="stats"><div><dt>Order value</dt><dd>${eur(sum)}</dd></div><div><dt>Orders</dt><dd>${good.length}</dd></div><div><dt>Average order</dt><dd>${good.length ? eur(sum / good.length) : "None yet"}</dd></div><div><dt>Customers</dt><dd>${new Set(good.map(o => o.email)).size}</dd></div></dl>
<p class="small">Cancelled and withdrawn orders are left out. Online payment isn’t connected, so this is what was ordered, not money received.</p>${chart(good)}
<div class="acols"><div><h2>Best sellers</h2>${best.length ? `<ul class="alist">${best.map(b => row(prod(b.sku) ? `#admin-product-${esc(b.sku)}` : "#admin-products", `${pic(prod(b.sku)?.photos?.[0])}<span class="grow"><b>${esc(b.name)}</b><small>${eur(b.v)}</small></span><b class="num">${b.n} sold</b>`)).join("")}</ul>` : none("Your best sellers appear after the first orders.")}</div>
<div><div class="aline"><h2>Latest orders</h2>${D.orders.length ? `<a href="#admin-orders">All orders</a>` : ""}</div>${D.orders.length ? `<ul class="alist">${D.orders.slice(0, 5).map(orderRow).join("")}</ul>` : none("No orders yet.")}</div></div>
${A.live ? "" : `<div class="box"><p>${sample ? "You’re looking at sample orders. They’re in this browser only, and shoppers’ pages don’t count them." : "Want to see how this looks with orders in it?"}</p><button class="btn alt" data-samples="${sample ? "" : 1}">${sample ? "Remove the sample orders" : "Add 14 sample orders"}</button></div>`}`;
    $("#aday").onchange = e => { days = +e.target.value; run(here).then(() => $("#aday")?.focus()); };
    const cols = $$(".col", el), tip = $("#tip"), show = i => { cols.forEach((c, k) => c.classList.toggle("on", k === i)); if (cols[i]) tip.textContent = cols[i].dataset.tip; }; let cur = cols.length;
    cols.forEach((c, i) => { c.onpointerenter = c.onclick = () => show(cur = i); });
    $(".plot").onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); show(cur = Math.max(0, Math.min(cols.length - 1, cur + k))); } };
  });

  /* orders */
  const hits = (q, ...v) => q.toLowerCase().split(/\s+/).every(w => v.join(" ").toLowerCase().includes(w));
  const search = (k, label) => `<label class="asearch"><span class="sr">${label}</span><input type="search" data-aq="${k}" value="${esc(look[k].q)}" placeholder="${label}" autocomplete="off"></label>`;
  const wire = (k, draw) => { const i = $(`[data-aq="${k}"]`); i.oninput = () => { look[k].q = i.value.trim(); look[k].n = 40; draw(); }; };
  const orders = () => frame("admin-orders", "Orders", el => {
    const L = look.orders; el.innerHTML = `<div class="atools">${search("orders", "Search name, email or order number")}</div><div class="chips" role="group" aria-label="Status">${[["", "All"], ...Object.entries(NAME)].map(([v, t]) => `<button data-st="${v}" aria-pressed="${v === L.s}">${t}</button>`).join("")}</div><div id="al"></div>`;
    const draw = () => { const r = D.orders.filter(o => (!L.s || o.status === L.s) && hits(L.q, o.number, o.full_name, o.email, o.city)); $("#al").innerHTML = r.length ? `<p class="small" role="status">${n1(r.length, "order")}</p><ul class="alist">${r.slice(0, L.n).map(orderRow).join("")}</ul>${more("orders", r.length)}` : none(D.orders.length ? "No orders match." : "No orders yet. They’ll appear here as soon as someone buys."); };
    orders.draw = draw; wire("orders", draw); $$("[data-st]", el).forEach(b => b.onclick = () => { L.s = b.dataset.st; L.n = 40; $$("[data-st]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }); draw();
  });
  const order = number => frame("admin-orders", `Order <span class="mail">${esc(number)}</span>`, el => {
    const o = D.orders.find(x => x.number === number); if (!o) { el.innerHTML = none("This order doesn’t exist."); return; }
    const i = FLOW.indexOf(o.status), prev = i > 0 ? FLOW[i - 1] : o.status === "cancelled" ? "received" : "", stop = o.withdrawn_at && !o.withdrawal_done_at, due = stop && new Date(+new Date(o.withdrawn_at) + 14 * 864e5), addr = [o.full_name, o.street, `${o.zip} ${o.city}`, o.country];
    el.innerHTML = `<p class="ohead">${badge(o)} <span>Ordered ${when(o.created_at)}</span>${o.sample ? " <span>Sample order</span>" : ""}</p>
${stop ? `<div class="box warn"><h2>The customer has withdrawn from this order</h2><p>Received ${when(o.withdrawn_at)}. In the EU, the refund is due by ${date(due)}. You may wait until the goods, or proof they were sent back, have arrived.</p><button class="btn" data-settle="1">Mark as settled</button></div>` : o.withdrawal_done_at ? `<p class="box">Withdrawal settled on ${date(o.withdrawal_done_at)}. <button class="link" data-settle="">Reopen</button></p>` : ""}
<div class="acols"><div>${NEXT[o.status] && !o.withdrawn_at ? `<div class="box"><h2>Next step</h2>${o.status === "packed" ? `<p>Add the tracking details first if you have them. The customer sees them straight away.</p>` : ""}<button class="btn br" data-to="${FLOW[i + 1]}">${NEXT[o.status]}</button></div>` : ""}
<form id="trk"><h2>Tracking</h2><div class="field"><label for="t-c">Carrier</label><input id="t-c" name="carrier" maxlength="80" value="${esc(o.carrier)}"></div><div class="field"><label for="t-n">Tracking number</label><input id="t-n" name="tracking_number" maxlength="80" value="${esc(o.tracking_number)}"></div><div class="field"><label for="t-u">Tracking link</label><input id="t-u" name="tracking_url" type="url" inputmode="url" pattern="https://.+" maxlength="500" placeholder="https://" value="${esc(o.tracking_url)}"><span class="err" hidden>The link must start with https://</span></div><button class="btn alt">Save tracking</button></form>
<h2>History</h2><ul class="hist">${o.events.map(e => `<li><b>${NAME[e.status] || esc(e.status)}</b><span>${when(e.at)}</span></li>`).join("")}</ul>
<p class="alinks">${prev ? `<button class="link" data-back="${prev}">${o.status === "cancelled" ? "Reopen this order" : `Go back to “${NAME[prev]}”`}</button>` : ""}${["received", "confirmed", "packed", "shipped"].includes(o.status) ? `<button class="link" data-cancelo>Cancel this order</button>` : ""}</p></div>
<div><h2>Items</h2><ul class="alist">${o.items.map(l => `<li><div class="arow">${pic(prod(l.sku)?.photos?.[0])}<span class="grow"><b>${esc(l.name)}</b><small>${esc(l.sku)}${l.size ? `, size ${esc(l.size)}` : ""}, quantity ${l.qty}</small></span><b class="num">${eur(l.qty * l.price_cents)}</b></div></li>`).join("")}</ul>
<div class="sum"><p><span>Items</span><span>${eur(o.items_cents)}</span></p><p><span>${o.ship_method === "express" ? "Express" : "Standard"} delivery</span><span>${o.ship_cents ? eur(o.ship_cents) : "Free"}</span></p><p class="tot"><span>Total</span><span>${eur(o.total_cents)}</span></p></div>
<label class="tick"><input type="checkbox" id="paid" ${o.paid ? "checked" : ""}>Paid</label>
<h2>Deliver to</h2><address>${addr.map(esc).join("<br>")}</address><button class="link" id="copy">Copy address</button>
<h2>Contact</h2><p><a href="mailto:${esc(o.email)}">${esc(o.email)}</a>${o.phone ? `<br><a href="tel:${esc(o.phone.replace(/[^+\d]/g, ""))}">${esc(o.phone)}</a>` : ""}</p><p><a href="#admin-customer-${encodeURIComponent(o.email)}">All orders from this customer</a></p></div></div>`;
    const set = (b, p, t) => act(b, () => api.order(number, p), t), on = (s, f) => $$(s, el).forEach(b => b.onclick = () => f(b));
    on("[data-to]", b => { const f = Object.fromEntries(new FormData($("#trk"))); if (b.dataset.to === "shipped" && !$("#trk").onsubmit()) return; set(b, { status: b.dataset.to, ...(b.dataset.to === "shipped" ? f : {}) }, `Order is now “${NAME[b.dataset.to]}”`); });
    on("[data-back]", b => set(b, { status: b.dataset.back }, `Order is back to “${NAME[b.dataset.back]}”`)); on("[data-cancelo]", b => { if (twice(b, "Yes, cancel this order")) set(b, { status: "cancelled" }, "Order cancelled"); });
    on("[data-settle]", b => set(b, { withdrawal_done: !!b.dataset.settle }, b.dataset.settle ? "Withdrawal settled" : "Withdrawal reopened"));
    $("#paid").onchange = e => set(e.target, { paid: e.target.checked }, e.target.checked ? "Marked as paid" : "Marked as not paid");
    $("#trk").onsubmit = e => { e?.preventDefault(); const u = $("#t-u"), ok = u.checkValidity(); $("#trk .err").hidden = ok; if (!ok) { u.focus(); return false; } if (e) set($("#trk button"), Object.fromEntries(new FormData($("#trk"))), "Tracking saved"); return true; };
    $("#copy").onclick = () => navigator.clipboard.writeText(addr.join("\n")).then(() => toast("Address copied"), () => toast("Copying isn’t allowed here. Select the address instead."));
  }, ["admin-orders", "orders"]);

  /* products */
  const products = () => frame("admin-products", "Products", el => {
    const L = look.products, dl = D.delivery; el.innerHTML = `<div class="atools">${search("products", "Search name or item number")}<label><span class="sr">Category</span><select id="acat"><option value="">All categories</option>${CATEGORIES.map(c => `<option value="${c.id}" ${L.cat === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}<option value="hidden" ${L.cat === "hidden" ? "selected" : ""}>Hidden from the shop</option></select></label><a class="btn br" href="#admin-product-new">Add a product</a></div><div id="al"></div>
<form id="adl"><h2>Delivery prices</h2><div class="three">${[["standard", "Standard"], ["express", "Express"], ["freeFrom", "Free from"]].map(([k, t]) => `<div class="field"><label for="d-${k}">${t} (€)</label><input id="d-${k}" name="${k}" type="number" inputmode="decimal" min="0" max="9999" step="0.01" required value="${(dl[k] / 100).toFixed(2)}"></div>`).join("")}</div><button class="btn alt">Save delivery prices</button></form>`;
    const draw = () => { const r = D.products.filter(p => (L.cat === "hidden" ? !p.active : !L.cat || p.cat === L.cat) && hits(L.q, p.name, p.sku, p.colour)); $("#al").innerHTML = r.length ? `<p class="small" role="status">${n1(r.length, "product")}</p><ul class="alist">${r.slice(0, L.n).map(p => row(`#admin-product-${esc(p.sku)}`, `${pic(p.photos?.[0])}<span class="grow"><b>${esc(p.name)}</b><small>${esc(p.sku)}${p.sizes?.length ? `, sizes ${esc(p.sizes[0])} to ${esc(p.sizes.at(-1))}` : ""}</small></span>${p.active ? "" : `<span class="bdg cancelled">Hidden</span>`}<b class="num">${eur(p.price_cents)}</b>`)).join("")}</ul>${more("products", r.length)}` : none("No products match."); };
    products.draw = draw; wire("products", draw); $("#acat").onchange = e => { L.cat = e.target.value; L.n = 40; draw(); }; draw();
    $("#adl").onsubmit = e => { e.preventDefault(); const f = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, Math.round(v * 100)])); act($("#adl button"), async () => { await api.delivery(f); await S.refreshShop(); }, "Delivery prices saved"); };
  });
  // Photos are shrunk to the shop's two sizes here. Redrawing also removes hidden data such as where a photo was taken.
  async function resize(file) {
    const u = URL.createObjectURL(file), im = new Image();
    try {
      im.src = u; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w, h), out = async px => { const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = px; x.fillStyle = "#fff"; x.fillRect(0, 0, px, px); x.imageSmoothingQuality = "high"; x.drawImage(im, (w - s) / 2, (h - s) / 2, s, s, 0, 0, px, px); const b = await new Promise(r => c.toBlob(r, "image/webp", 0.82)); return b?.type === "image/webp" ? b : new Promise(r => c.toBlob(r, "image/jpeg", 0.85)); };
      return [await out(1000), await out(480)];
    } catch { throw { code: "photo" }; } finally { URL.revokeObjectURL(u); }
  }
  const product = sku => frame("admin-products", sku === "new" ? "New product" : "Edit product", el => {
    const old = prod(sku); if (!old && sku !== "new") { el.innerHTML = none("This product doesn’t exist."); return; }
    const id = old?.sku || `TDD-${Math.max(800, ...D.products.map(p => +p.sku.slice(4))) + 1}`, p = old || { cat: "suits", colour: "Navy", codes: [], facts: [["Material", ""]], photos: [], sizes: [], active: true, line: "", name: "" };
    let photos = [...p.photos], facts = p.facts.map(f => [...f]), sizes = [...(p.sizes || [])], busy = 0; const colours = [...new Set(["Black", "Navy", "White", ...D.products.map(x => x.colour)])].filter(Boolean).sort();
    const opts = (l, v) => l.map(([a, b]) => `<option value="${esc(a)}" ${a === v ? "selected" : ""}>${esc(b)}</option>`).join(""), f = (k, t, v, x = "") => `<div class="field"><label for="p-${k}">${t}</label><input id="p-${k}" name="${k}" value="${esc(v ?? "")}" ${x}><span class="err" hidden>Please check this</span></div>`;
    el.innerHTML = `<p class="small">Item number ${id}. Shoppers see everything here, so don’t name your supplier.</p><form id="pf" novalidate><div class="acols"><div>${f("name", "Name", p.name, `required maxlength="120"`)}${f("price", "Price (€)", old ? (p.price_cents / 100).toFixed(2) : "", `type="number" inputmode="decimal" min="0.01" max="99999" step="0.01" required`)}
<div class="two"><div class="field"><label for="p-cat">Category</label><select id="p-cat" name="cat">${opts(CATEGORIES.map(c => [c.id, c.name]), p.cat)}</select></div><div class="field"><label for="p-colour">Colour</label><select id="p-colour" name="colour">${opts(colours.map(c => [c, c]), p.colour)}</select></div></div>
<div class="field"><label for="p-line">Short description</label><textarea id="p-line" name="line" rows="3" maxlength="300">${esc(p.line)}</textarea></div>
<fieldset id="szs"><legend>Sizes you have</legend><div id="sz" class="ticks"></div></fieldset><fieldset><legend>Right for</legend><div class="ticks">${CODES.map(c => `<label class="tick"><input type="checkbox" name="codes" value="${c.id}" ${p.codes.includes(c.id) ? "checked" : ""}>${esc(c.name)}</label>`).join("")}</div></fieldset></div>
<div><fieldset><legend>Photos</legend><p class="small">The first one is the main photo. Photos are cropped to a square.</p><div id="phs" class="phs"></div><button type="button" class="btn alt" id="addph">Add photos</button><input type="file" id="phf" accept="image/jpeg,image/png,image/webp" multiple hidden><p class="err" id="phe" role="alert" hidden></p></fieldset>
<fieldset><legend>Details</legend><div id="fcs"></div><button type="button" class="link" id="addf">Add a detail</button></fieldset>${f("maker", "Manufacturer", p.maker, `maxlength="200"`)}${f("responsible", "EU contact", p.responsible, `maxlength="200"`)}<p class="small">Both are needed before you sell in the EU.</p>
<label class="tick"><input type="checkbox" name="active" ${p.active ? "checked" : ""}>Show in the shop</label></div></div><p class="err box" id="pe" role="alert" hidden></p><div class="asave"><button class="btn br">${old ? "Save changes" : "Add product"}</button>${old && p.active ? `<a href="${L(`item-${esc(p.slug)}`)}">See it in the shop</a>` : ""}</div></form>`;
    const fm = $("#pf"), drawPh = () => { $("#phs").innerHTML = photos.map((x, i) => `<div>${pic(x, 96)}<span>${i ? `<button type="button" class="link" data-main="${i}">Make main</button>` : "Main photo"}</span><button type="button" class="ico" data-del="${i}" aria-label="Remove photo ${i + 1}">${X}</button></div>`).join("") || none("No photos yet."); };
    const drawF = () => { $("#fcs").innerHTML = facts.map(([a, b], i) => `<div class="fact"><input aria-label="Detail ${i + 1}, name" data-f="${i}" data-k="0" maxlength="40" placeholder="Material" value="${esc(a)}"><input aria-label="Detail ${i + 1}, text" data-f="${i}" data-k="1" maxlength="200" placeholder="Wool" value="${esc(b)}"><button type="button" class="ico" data-df="${i}" aria-label="Remove detail ${i + 1}">${X}</button></div>`).join(""); };
    const drawS = () => { const set = { suits: SUIT_SIZES, shoes: SHOE_SIZES, shirts: SHIRT_SIZES }[$("#p-cat").value], all = set ? [...new Set([...set, ...(old?.cat === $("#p-cat").value ? sizes : [])])] : []; $("#szs").hidden = !all.length; if (!old && set && !sizes.some(s => set.includes(s))) sizes = [...set]; $("#sz").innerHTML = all.map(s => `<label class="tick"><input type="checkbox" name="sizes" value="${esc(s)}" ${sizes.includes(s) ? "checked" : ""}>${esc(s)}</label>`).join(""); };
    drawPh(); drawF(); drawS(); $("#p-cat").onchange = drawS;
    fm.addEventListener("input", e => { const d = e.target.dataset; if (d.f) facts[d.f][d.k] = e.target.value; });
    fm.addEventListener("click", e => { const d = e.target.closest("button")?.dataset; if (!d) return; if (d.main) { photos.unshift(...photos.splice(+d.main, 1)); drawPh(); } else if (d.del) { photos.splice(+d.del, 1); drawPh(); $("#addph").focus(); } else if (d.df) { facts.splice(+d.df, 1); drawF(); $("#addf").focus(); } });
    $("#addf").onclick = () => { facts.push(["", ""]); drawF(); $(`[data-f="${facts.length - 1}"]`).focus(); };
    $("#addph").onclick = () => $("#phf").click();
    $("#phf").onchange = async e => { const list = [...e.target.files].slice(0, 20 - photos.length), b = $("#addph"), er = $("#phe"); e.target.value = ""; er.hidden = true; b.disabled = true; b.textContent = "Uploading…"; busy++; try { for (const x of list) { photos.push(await api.photo(id, ...await resize(x))); if (!b.isConnected) return; drawPh(); } } catch (x) { er.textContent = say(x); er.hidden = false; } finally { busy--; b.disabled = false; b.textContent = "Add photos"; } };
    fm.onsubmit = async e => {
      e.preventDefault(); const er = $("#pe"), btn = $(".asave button"); er.hidden = true; if (btn.disabled) return; const bad = $$(".field input", fm).filter(i => { const ok = i.checkValidity() && (!i.required || i.value.trim()); i.closest(".field").classList.toggle("bad", !ok); const m = $(".err", i.closest(".field")); if (m) m.hidden = ok; return !ok; }); if (bad.length) return bad[0].focus();
      const d = new FormData(fm), show = d.has("active"), stop = t => { er.textContent = t; er.hidden = false; }; if (busy) return stop("Wait until the photos have finished uploading."); if (!photos.length) return stop("Add at least one photo."); const sz = $("#szs").hidden ? [] : d.getAll("sizes"); if (!$("#szs").hidden && !sz.length) return stop("Tick at least one size. If it’s sold out, untick “Show in the shop” instead.");
      let slug = old?.slug; if (!slug) { const base = d.get("name").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item"; slug = base; for (let i = 2; D.products.some(x => x.slug === slug); i++) slug = `${base}-${i}`; }
      const { sample, price, ...keep } = p, out = { ...keep, sku: id, slug, name: d.get("name").trim(), price_cents: Math.round(d.get("price") * 100), cat: d.get("cat"), colour: d.get("colour"), line: d.get("line").trim(), codes: d.getAll("codes"), sizes: sz, facts: facts.map(x => x.map(y => y.trim())).filter(x => x[0] && x[1]), photos, active: show, maker: d.get("maker").trim(), responsible: d.get("responsible").trim() };
      btn.disabled = true; try { await api.product(out); await S.refreshShop(); toast(old ? "Changes saved" : "Product added"); go("admin-products"); } catch (x) { btn.disabled = false; stop(say(x)); }
    };
  }, ["admin-products", "products"]);

  /* customers */
  const people = () => { const m = new Map(D.people.map(p => [p.email, { ...p, account: true, orders: [] }])); D.orders.forEach(o => { if (!m.has(o.email)) m.set(o.email, { email: o.email, full_name: o.full_name, phone: o.phone, city: o.city, country: o.country, orders: [] }); const p = m.get(o.email); p.orders.push(o); p.phone ||= o.phone; p.city ||= o.city; }); return [...m.values()].map(p => ({ ...p, value: p.orders.filter(counts).reduce((s, o) => s + o.total_cents, 0) })).sort((a, b) => b.value - a.value || a.full_name.localeCompare(b.full_name)); };
  const customers = () => frame("admin-customers", "Customers", el => {
    const L = look.customers, all = people(); el.innerHTML = `<div class="atools">${search("customers", "Search name, email or city")}</div><div id="al"></div>`;
    const draw = () => { const r = all.filter(p => hits(L.q, p.full_name, p.email, p.city)); $("#al").innerHTML = r.length ? `<p class="small" role="status">${n1(r.length, "customer")}</p><ul class="alist">${r.slice(0, L.n).map(p => row(`#admin-customer-${encodeURIComponent(p.email)}`, `<span class="grow"><b>${esc(p.full_name || p.email)}</b><small>${esc(p.email)}${p.city ? `, ${esc(p.city)}` : ""}</small></span><span class="hide">${n1(p.orders.length, "order")}</span><b class="num">${eur(p.value)}</b>`)).join("")}</ul>${more("customers", r.length)}` : none(all.length ? "No customers match." : "No customers yet."); };
    customers.draw = draw; wire("customers", draw); draw();
  });
  const customer = email => frame("admin-customers", "Customer", el => {
    const p = people().find(x => x.email === email); if (!p) { el.innerHTML = none("This customer doesn’t exist."); return; }
    el.innerHTML = `<h2 class="cname">${esc(p.full_name || p.email)}</h2><p><a href="mailto:${esc(p.email)}">${esc(p.email)}</a>${p.phone ? `<br><a href="tel:${esc(p.phone.replace(/[^+\d]/g, ""))}">${esc(p.phone)}</a>` : ""}${p.city ? `<br>${esc(p.city)}, ${esc(p.country || "")}` : ""}</p><p class="small">${p.account ? "Has an account." : "No account."} Use these details only for their orders, not for advertising, unless they agreed to it.</p><dl class="stats two"><div><dt>Orders</dt><dd>${p.orders.length}</dd></div><div><dt>Order value</dt><dd>${eur(p.value)}</dd></div></dl><h2>Orders</h2>${p.orders.length ? `<ul class="alist">${p.orders.map(orderRow).join("")}</ul>` : none("No orders yet.")}`;
  }, ["admin-customers", "customers"]);

  /* withdrawals and cancellations */
  const returns = () => frame("admin-returns", "Withdrawals", el => {
    const w = waiting().sort((a, b) => a.withdrawn_at > b.withdrawn_at ? 1 : -1), done = D.orders.filter(o => o.withdrawal_done_at), off = D.orders.filter(o => o.status === "cancelled" && !o.withdrawn_at), list = (l, t) => l.length ? `<ul class="alist">${l.map(orderRow).join("")}</ul>` : none(t);
    el.innerHTML = `<h2>To settle</h2><p class="small">Refund within 14 days of the withdrawal. You may wait until the goods, or proof they were sent back, have arrived.</p>${w.length ? `<ul class="alist">${w.map(o => { const left = Math.ceil((+new Date(o.withdrawn_at) + 14 * 864e5 - Date.now()) / 864e5); return row(`#admin-order-${esc(o.number)}`, `<span class="grow"><b>${esc(o.full_name)}</b><small>${esc(o.number)}, withdrew ${date(o.withdrawn_at)}</small></span><span class="bdg ${left < 4 ? "hot" : "received"}">${left < 0 ? "Overdue" : `${n1(left, "day")} left`}</span><b class="num">${eur(o.total_cents)}</b>`); }).join("")}</ul>` : none("No withdrawals are waiting.")}<h2>Settled</h2>${list(done, "None yet.")}<h2>Cancelled orders</h2>${list(off, "None yet.")}`;
  });
  const reviews = () => frame("admin-reviews", "Reviews", el => {
    el.innerHTML = `<p class="small">Reviews come only from customers whose order was delivered. Hide insults or private information, never honest criticism.</p>${D.reviews.length ? D.reviews.map(r => `<article class="rv ${r.hidden ? "off" : ""}"><header>${S.stars(r.rating)}<b>${esc(r.name || "Customer")}</b><span class="small">${date(r.at)}</span></header><p><a href="#admin-product-${esc(r.sku)}">${esc(prod(r.sku)?.name || r.sku)}</a></p>${r.body ? `<p>${esc(r.body)}</p>` : ""}<p class="small">${r.hidden ? "Hidden from the shop. " : ""}<button class="link" data-rv="${r.id}" data-hide="${r.hidden ? "" : 1}">${r.hidden ? "Show again" : "Hide this review"}</button></p></article>`).join("") : none("No reviews yet. Customers can write one after delivery.")}`;
    $$("[data-rv]", el).forEach(b => b.onclick = () => { const hide = !!b.dataset.hide; if (!hide || twice(b, "Yes, hide it")) act(b, () => api.review(+b.dataset.rv, hide), hide ? "Review hidden" : "Review is visible again"); });
  });

  view.addEventListener("click", e => {
    const t = e.target.closest("[data-amore],[data-aretry],[data-pick],[data-samples]"); if (!t || !document.body.classList.contains("adm")) return; const d = t.dataset;
    if (d.amore) { const k = d.amore, was = look[k].n; look[k].n += 40; ({ orders, products, customers })[k].draw(); $$("#al .arow")[was]?.focus(); }
    else if ("aretry" in d) run(here); else if (d.pick) { look.orders = { s: d.pick, q: "", n: 40 }; } else if ("samples" in d) act(t, () => api.samples(!!d.samples), d.samples ? "Sample orders added" : "Sample orders removed");
  });
  const run = h => { here = h; const [, k, id] = h.match(/^admin-(order|product|customer)-(.+)$/) || []; return k === "order" ? order(id) : k === "product" ? product(id) : k === "customer" ? customer(id) : ({ admin: overview, "admin-orders": orders, "admin-products": products, "admin-customers": customers, "admin-returns": returns, "admin-reviews": reviews })[h]?.() || overview(); };
  return run;
}
