// "What's the occasion?" and the size guide.
// Each piece lists our first choice, then the swaps. Use item numbers from js/products.js.
const OUTFITS = [
  { id: "reception", name: "An evening reception", note: "Dark suit, a tie with some shine", why: "You’ll stand, talk and shake hands for two hours. Go dark, and let the tie do the talking.",
    tip: "Invitations often call this “lounge suit”. A plain white shirt is the classic choice. We don’t have one yet, so untick the shirt if you own one.",
    pieces: [["Suit", "TDD-720", "TDD-727", "TDD-726"], ["Shirt", "TDD-603"], ["Tie", "TDD-630", "TDD-102", "TDD-101"], ["Shoes", "TDD-605", "TDD-621", "TDD-623"], ["Watch", "TDD-303", "TDD-301", "TDD-305"]] },
  { id: "national-day", name: "A National Day", note: "Clear dark blue for daylight", why: "Many are held in daylight, with a camera at the door. A clear dark blue looks good in both.",
    tip: "National dress is often welcome too. If you’re unsure, ask the host’s protocol office.",
    pieces: [["Suit", "TDD-713", "TDD-739", "TDD-728"], ["Shirt", "TDD-603"], ["Tie", "TDD-628", "TDD-103", "TDD-630"], ["Shoes", "TDD-605", "TDD-611", "TDD-621"], ["Watch", "TDD-301", "TDD-303", "TDD-302"]] },
  { id: "first-day", name: "Your first day", note: "Navy, calm and hard to get wrong", why: "Nobody knows you yet. Navy, a quiet tie and polished shoes let them remember your name instead.",
    tip: "Buying one suit to start with? Make it navy. It goes with most ties and with black or brown shoes.",
    pieces: [["Suit", "TDD-735", "TDD-737", "TDD-739"], ["Shirt", "TDD-603"], ["Tie", "TDD-102", "TDD-628", "TDD-630"], ["Shoes", "TDD-605", "TDD-602", "TDD-609"], ["Watch", "TDD-301", "TDD-303", "TDD-302"]] },
  { id: "meetings", name: "A long day of meetings", note: "Grey, and a shirt that stays put", why: "Nine hours, three rooms, one microphone. Grey stays quiet, and the shirt holder keeps you tidy when you stand up to speak.",
    tip: "Take the jacket off when you travel between buildings. It keeps its shape for the afternoon.",
    pieces: [["Suit", "TDD-725", "TDD-731", "TDD-724"], ["Shirt", "TDD-603"], ["Tie", "TDD-102", "TDD-104", "TDD-628"], ["Shoes", "TDD-611", "TDD-609", "TDD-605"], ["Under the shirt", "TDD-610", "TDD-614"]] },
  { id: "dinner", name: "A relaxed dinner", note: "Lighter suit, no tie", why: "At a colleague’s home, a dark suit can look like you’re still at work. Go lighter, and swap the tie for something softer.",
    tip: "Check the wording first. On some invitations “informal” still means a dark suit and tie.",
    pieces: [["Suit", "TDD-701", "TDD-733", "TDD-721"], ["Shirt", "TDD-603"], ["At the neck", "TDD-402", "TDD-401"], ["Shoes", "TDD-613", "TDD-601", "TDD-609"], ["Watch", "TDD-304", "TDD-302", "TDD-305"]] }
];
// General EU sizing. Replace with the maker's own measurements when you have them. Numbers are the largest measurement that fits.
const SIZE_GUIDE = {
  suits: { what: "Chest", col: "Chest (cm)", how: "Measure around the fullest part of your chest, under your arms, with the tape level.", from: 94, step: 1, rows: [["48", 97, "94–97"], ["50", 101, "98–101"], ["52", 105, "102–105"], ["54", 109, "106–109"], ["56", 113, "110–113"], ["58", 117, "114–117"]] },
  shoes: { what: "Foot length", col: "Foot length (cm)", how: "Stand on paper, mark your heel and longest toe, and measure between the marks. Use your longer foot.", from: 23.9, step: 0.1, rows: [["39", 24.5, "up to 24.5"], ["40", 25.2, "24.6–25.2"], ["41", 25.8, "25.3–25.8"], ["42", 26.5, "25.9–26.5"], ["43", 27.2, "26.6–27.2"], ["44", 27.8, "27.3–27.8"], ["45", 28.5, "27.9–28.5"], ["46", 29.2, "28.6–29.2"]] },
  shirts: { what: "Collar", col: "Collar (cm)", how: "Measure around your neck where a collar sits, with one finger under the tape.", from: 37, step: 0.5, rows: [["S", 38, "37–38"], ["M", 40, "39–40"], ["L", 42, "41–42"], ["XL", 44, "43–44"], ["XXL", 46, "45–46"]] }
};
// Which ties, shoes and watches go with a suit of each colour.
const PAIRS = {
  Navy: ["TDD-102", "TDD-605", "TDD-301"], Blue: ["TDD-628", "TDD-602", "TDD-302"], "Light blue": ["TDD-628", "TDD-601", "TDD-302"], Grey: ["TDD-630", "TDD-605", "TDD-303"], Black: ["TDD-102", "TDD-621", "TDD-303"],
  Brown: ["TDD-104", "TDD-624", "TDD-304"], Beige: ["TDD-104", "TDD-613", "TDD-302"], Burgundy: ["TDD-102", "TDD-609", "TDD-301"], Green: ["TDD-103", "TDD-602", "TDD-305"], Purple: ["TDD-102", "TDD-605", "TDD-303"]
};

function outfitPages(S) {
  const { $, $$, esc, eur, view, picture, bySku } = S, state = {};
  const find = id => OUTFITS.find(o => o.id === id), wide = "(max-width:700px) 92vw, 440px";
  const sizes = () => { try { return JSON.parse(localStorage.getItem("tdd-sizes")) || {}; } catch { return {}; } }, keepSize = (cat, s) => { try { localStorage.setItem("tdd-sizes", JSON.stringify({ ...sizes(), [cat]: s })); } catch {} };
  const tiles = () => `<div class="occ">${OUTFITS.map(o => `<a href="#outfit-${o.id}"><span class="pic">${picture(bySku(o.pieces[0][1]), "", "(max-width:700px) 92vw, 420px")}</span><b>${o.name}</b><small>${o.note}</small></a>`).join("")}</div>`;
  const index = () => { view.innerHTML = `<section class="sec"><div class="wrap"><h1>What’s the occasion?</h1><p class="lead">Pick one and get a complete outfit. Swap anything, leave out what you already own.</p>${tiles()}<p class="box occNote"><b>Going to a black tie event?</b> We don’t sell dinner jackets or bow ties yet. <a href="#dress-codes">See what black tie asks for</a></p></div></section>`; };

  /* size guide */
  const guide = cat => { const g = SIZE_GUIDE[cat]; return !g ? "" : `<div class="guide" data-guide="${cat}"><p class="small">${g.how}</p><div class="measure"><label>${g.what} in cm<input type="number" inputmode="decimal" min="10" max="200" step="${g.step}" data-cm></label><p role="status" data-fit></p></div><table><thead><tr><th scope="col">Size</th><th scope="col">${g.col}</th></tr></thead><tbody>${g.rows.map(r => `<tr data-row="${r[0]}"><th scope="row">${r[0]}</th><td>${r[2]}</td></tr>`).join("")}</tbody></table><p class="small">General sizing. The cut can differ from maker to maker.</p></div>`; };
  const wireGuide = (root, use) => $$("[data-guide]", root).forEach(b => {
    const cat = b.dataset.guide, g = SIZE_GUIDE[cat], out = $("[data-fit]", b);
    $("[data-cm]", b).oninput = e => {
      const v = parseFloat(e.target.value), r = g.rows.find(x => v <= x[1]), low = v < g.from, hit = r && !low ? r[0] : null; $$("tr[data-row]", b).forEach(t => t.classList.toggle("hit", t.dataset.row === hit));
      out.innerHTML = !(v > 0) || (low && v < g.from * 0.6) ? "" : hit ? `<button type="button" class="btn" data-use>Choose size ${hit}</button>` : `That’s ${low ? "below our smallest" : "above our largest"} size.`;
      const u = $("[data-use]", out); if (u) u.onclick = () => use(cat, hit);
    };
  });
  const openGuide = (p, use) => {
    const d = $("#sheet"); d.className = "sheet"; d.innerHTML = `<header><h2>Find your size</h2><button class="ico" data-shut aria-label="Close">${S.X}</button></header>${guide(p.cat)}`;
    wireGuide(d, (c, s) => { d.close(); use(s); }); d.showModal();
  };

  /* pieces that suit a product */
  const goesWith = p => {
    const suits = PRODUCTS.filter(x => x.cat === "suits"), hit = OUTFITS.find(o => o.pieces.some(x => x.includes(p.sku)));
    const suit = p.cat === "suits" ? p : suits.find(s => PAIRS[s.colour]?.includes(p.sku) && s.codes.some(c => p.codes.includes(c))) || bySku(hit?.pieces[0][1] || "TDD-735"), [tie, shoes, watch] = PAIRS[suit.colour] || PAIRS.Navy;
    return [suit.sku, tie, shoes, watch, "TDD-603"].map(bySku).filter(x => x && x !== p && x.cat !== p.cat).slice(0, 4);
  };

  /* one outfit */
  function page(id) {
    const o = find(id); if (!o) return false;
    const st = state[id] ||= { at: o.pieces.map(() => 0), on: o.pieces.map(() => true) }, piece = i => bySku(o.pieces[i][1 + st.at[i]]), chosen = () => o.pieces.map((_, i) => i).filter(i => st.on[i]).map(piece);
    view.innerHTML = `<section class="sec one"><div class="wrap"><nav class="jump" aria-label="Occasions">${OUTFITS.map(x => `<a href="#outfit-${x.id}" ${x === o ? `aria-current="page"` : ""}>${x.name}</a>`).join("")}</nav>
<div class="fit"><div class="board" id="board" aria-hidden="true">${o.pieces.map((_, i) => `<div data-b="${i}"></div>`).join("")}</div>
<div class="fitside"><h1>${o.name}</h1><p>${o.why}</p><ul class="pieces">${o.pieces.map((x, i) => `<li data-p="${i}"></li>`).join("")}</ul>
<div class="fitsum"><p><span id="fitN"></span><b id="fitT"></b></p><button class="btn br" data-fitadd>Add outfit to bag</button></div><p class="small">${o.tip}</p><p class="small">Suit photos may show a different tie from the one listed.</p></div></div></div></section>
<div class="stick" id="stick"><div><b>${o.name}</b><span id="fitT2"></span></div><button class="btn br" data-fitadd>Add to bag</button></div>`;
    const draw = (i, moved) => {
      const p = piece(i), n = o.pieces[i].length - 1, t = $(`[data-b="${i}"]`), li = $(`[data-p="${i}"]`), had = document.activeElement?.closest?.("[data-p]") === li && document.activeElement.dataset.swap !== undefined;
      t.innerHTML = picture(p, "", i ? "(max-width:700px) 45vw, 220px" : wide, true); t.classList.toggle("off", !st.on[i]); li.classList.toggle("off", !st.on[i]);
      li.innerHTML = `<label><input type="checkbox" id="fit-${i}" ${st.on[i] ? "checked" : ""}><span class="sr">Include the ${o.pieces[i][0].toLowerCase()}</span></label><a class="pic" href="#item-${p.slug}" tabindex="-1" aria-hidden="true">${picture(p, "", "64px")}</a><div><small>${o.pieces[i][0]}</small><a href="#item-${p.slug}">${esc(p.name)}</a><span>${eur(p.price)}</span></div>${n > 1 ? `<button class="btn alt" data-swap aria-label="Swap the ${o.pieces[i][0].toLowerCase()}, now ${esc(p.name)}">Swap</button>` : ""}`;
      $("input", li).onchange = e => { st.on[i] = e.target.checked; t.classList.toggle("off", !st.on[i]); li.classList.toggle("off", !st.on[i]); sum(); };
      const b = $("[data-swap]", li); if (b) { b.onclick = () => { st.at[i] = (st.at[i] + 1) % n; st.on[i] = true; draw(i, true); sum(); S.toast(piece(i).name); }; if (had) b.focus({ preventScroll: true }); }
      if (moved) Motion.unroll($("img", t));
    };
    const sum = () => { const c = chosen(), t = eur(c.reduce((s, p) => s + p.price, 0)), all = c.length === o.pieces.length; $("#fitN").textContent = all ? "Complete outfit" : c.length ? "The pieces you picked" : "Nothing picked yet"; $("#fitT").textContent = $("#fitT2").textContent = t; $$("[data-fitadd]").forEach(b => b.disabled = !c.length); };
    o.pieces.forEach((_, i) => draw(i)); sum();
    $$("[data-fitadd]").forEach(b => b.onclick = () => ask(chosen()));
    const main = $(".fitsum"), bar = $("#stick"); bar.inert = true; page.io?.disconnect(); page.io = new IntersectionObserver(([e]) => { const on = !e.isIntersecting; bar.classList.toggle("on", on); bar.inert = !on; }); page.io.observe(main);
    return true;
  }
  // Sizes are asked once, all together, and remembered on this device for next time.
  function ask(list) {
    const need = list.filter(p => p.sizes), put = pick => { list.forEach(p => S.add(p.sku, 1, p.sizes ? pick[p.cat] : "", true)); S.openBag(); Motion.lines(list.length); };
    if (!need.length) return put({});
    const known = sizes(), pick = {}, d = $("#sheet"); need.forEach(p => { if (p.sizes.includes(known[p.cat])) pick[p.cat] = known[p.cat]; });
    const label = { suits: "Suit", shirts: "Shirt", shoes: "Shoes" }, group = p => `<div class="ask" data-ask="${p.cat}"><p class="lab"><b>${label[p.cat]}</b> ${p.cat === "shirts" ? "" : `<span class="small">EU size</span>`}</p>${S.sizeBtns(p, "data-pick", pick[p.cat])}<p class="err" role="alert" hidden>Choose a size</p><details><summary>Find my size</summary>${guide(p.cat)}</details></div>`;
    d.className = "sheet tall"; d.innerHTML = `<header><h2>Your sizes</h2><button class="ico" data-shut aria-label="Close">${S.X}</button></header><div class="asks">${need.map(group).join("")}</div><button class="btn br" data-go>Add to bag</button><p class="small">Sizes are samples until stock is confirmed.</p>`;
    const set = (cat, s) => { pick[cat] = s; const g = $(`[data-ask="${cat}"]`, d); $$("[data-pick]", g).forEach(b => b.setAttribute("aria-pressed", b.dataset.pick === s)); $(".err", g).hidden = true; $("details", g).open = false; };
    $$("[data-pick]", d).forEach(b => b.onclick = () => set(b.closest("[data-ask]").dataset.ask, b.dataset.pick)); wireGuide(d, (cat, s) => { set(cat, s); $(`[data-ask="${cat}"] [data-pick="${s}"]`, d).focus(); });
    $("[data-go]", d).onclick = () => {
      const miss = need.filter(p => !pick[p.cat]); miss.forEach(p => $(`[data-ask="${p.cat}"] .err`, d).hidden = false);
      if (miss.length) { const g = $(`[data-ask="${miss[0].cat}"]`, d); g.scrollIntoView({ block: "nearest" }); return $("[data-pick]", g).focus({ preventScroll: true }); }
      Object.entries(pick).forEach(([c, s]) => keepSize(c, s)); d.close(); put(pick);
    };
    d.showModal();
  }
  return { tiles, goesWith, openGuide, hasGuide: cat => !!SIZE_GUIDE[cat], leave: () => page.io?.disconnect(), forget: () => { try { localStorage.removeItem("tdd-sizes"); } catch {} }, route: h => h === "outfits" ? (index(), true) : h.startsWith("outfit-") ? page(h.slice(7)) : false };
}
