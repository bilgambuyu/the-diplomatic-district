// Help on product pages: "Find my size" and "Wear it with". Item numbers come from js/products.js.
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

function productHelp(S) {
  const { $, $$, bySku } = S;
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
    const suits = PRODUCTS.filter(x => x.cat === "suits");
    const suit = p.cat === "suits" ? p : suits.find(s => PAIRS[s.colour]?.includes(p.sku) && s.codes.some(c => p.codes.includes(c))) || bySku("TDD-735"), [tie, shoes, watch] = PAIRS[suit.colour] || PAIRS.Navy;
    return [suit.sku, tie, shoes, watch, "TDD-603"].map(bySku).filter(x => x && x !== p && x.cat !== p.cat).slice(0, 4);
  };
  return { goesWith, openGuide, hasGuide: cat => !!SIZE_GUIDE[cat] };
}
