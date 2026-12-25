// Drawn product pictures, used until real photos are added in products.js
let uid = 0;
const nid = () => "g" + (++uid);

function pattern(kind, c, scale = 1, rot = 0) {
  const id = nid(), t = `patternUnits="userSpaceOnUse" patternTransform="scale(${scale}) rotate(${rot})"`;
  const P = (w, h, b) => [id, `<pattern id="${id}" width="${w}" height="${h}" ${t}><rect width="${w}" height="${h}" fill="${c[0]}"/>${b}</pattern>`];
  if (kind === "jacq") return P(16, 16, `<path d="M8 1l7 7-7 7-7-7z" fill="${c[1]}"/><path d="M8 5l3 3-3 3-3-3z" fill="${c[0]}"/>`);
  if (kind === "stripedot") return P(40, 40, `<path d="M-10 30L30-10M10 50L50 10" stroke="${c[1]}" stroke-width="9"/><circle cx="7" cy="7" r="2.600" fill="${c[2]}"/><circle cx="27" cy="27" r="2.600" fill="${c[2]}"/>`);
  if (kind === "plaid") return P(48, 48, `<path d="M12 0v48M0 12h48" stroke="${c[1]}" stroke-width="13" opacity=".62"/><path d="M34 0v48M0 34h48" stroke="${c[2]}" stroke-width="2.200" opacity=".9"/><path d="M40 0v48M0 40h48" stroke="${c[1]}" stroke-width="2" opacity=".6"/>`);
  if (kind === "circles") return P(44, 44, `<circle cx="22" cy="22" r="17" fill="none" stroke="${c[1]}" stroke-width="3"/><circle cx="22" cy="22" r="9" fill="${c[2]}"/><circle cx="22" cy="22" r="4" fill="${c[1]}"/><circle r="5" fill="${c[1]}"/><circle cx="44" r="5" fill="${c[1]}"/><circle cy="44" r="5" fill="${c[1]}"/><circle cx="44" cy="44" r="5" fill="${c[1]}"/>`);
  if (kind === "paisley") return P(54, 54, [[14, 16, 0], [41, 43, 180]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 11C-11 9-11-7 1-9c10-2 12-9 9-12 6 6 7 30-10 32z" fill="${c[2]}"/><circle cx="0" cy="1" r="4" fill="${c[1]}"/></g>`).join("") + `<circle cx="41" cy="13" r="2.500" fill="${c[1]}"/><circle cx="14" cy="42" r="2.500" fill="${c[1]}"/>`);
  if (kind === "geometric") return P(36, 36, `<path d="M18 3l15 15-15 15L3 18z" fill="none" stroke="${c[2]}" stroke-width="3"/><path d="M18 11l7 7-7 7-7-7z" fill="${c[1]}"/>`);
  if (kind === "floral") return P(48, 48, [[14, 14], [38, 36]].map(([x, y]) => [0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - 6}" rx="3.600" ry="5.500" fill="${c[2]}" transform="rotate(${a} ${x} ${y})"/>`).join("") + `<circle cx="${x}" cy="${y}" r="3" fill="${c[1]}"/>`).join(""));
  return P(12, 12, `<path d="M0 12L12 0" stroke="${c[1]}" stroke-width="1.500" opacity=".55"/>`);
}
const frame = (bg, defs, body) => `<svg viewBox="0 0 400 400" aria-hidden="true"><defs>${defs}</defs><rect width="400" height="400" fill="${bg}"/>${body}</svg>`;
const fade = (a, b, x2 = 1, y2 = 0) => { const id = nid(); return [id, `<linearGradient id="${id}" x2="${x2}" y2="${y2}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`]; };

function drawTie(a, bg, close) {
  const [p, d] = pattern(a.pat, a.c, 1), [s, e] = fade("#000", "#0000"), f = `url(#${p})`;
  const sq = `<g transform="translate(${close ? 300 : 292} 292)"><path d="M-66 66L-58-22-26-64 0-30 30-70 52-26 70 66z" fill="#0003" transform="translate(9 11)"/><path d="M-66 66L-58-22-26-64 8 66z" fill="${f}"/><path d="M-22 66L-8-34 30-70 40 66z" fill="${f}"/><path d="M12 66L20-14 52-26 70 66z" fill="${f}"/><path d="M-26-64L8 66M30-70L-8-34-22 66M52-26L20-14 12 66" stroke="#0004" stroke-width="2.500" fill="none"/></g>`;
  const tie = `<g transform="translate(148 0) rotate(7 0 200)"><path d="M-30-10H34L22 60H-18zM-15 66H19L52 318 2 384-50 318z" fill="#0003" transform="translate(12 10)"/><path d="M-15 66H19L52 318 2 384-50 318z" fill="${f}"/><path d="M-15 66H-1L-14 372-50 318z" fill="url(#${s})" opacity=".2"/><path d="M-34-20H38L23 62H-19z" fill="${f}"/><path d="M-34-20H-6L-8 62H-19z" fill="url(#${s})" opacity=".26"/><path d="M-19 62H23" stroke="#0006" stroke-width="3"/><path d="M2 68V120" stroke="#0003" stroke-width="3"/></g>`;
  const fl = a.flower ? `<g transform="translate(300 118)"><path d="M0 10C6 40 2 66-6 84" stroke="#3f7a55" stroke-width="6" fill="none"/><path d="M2 44C22 34 32 42 36 54 20 60 8 56 2 44z" fill="#3f7a55"/>${[0, 60, 120, 180, 240, 300].map(r => `<ellipse cy="-21" rx="16" ry="23" fill="${a.c[2]}" stroke="${a.c[1]}" stroke-width="1.500" transform="rotate(${r})"/>`).join("")}<circle r="13" fill="${a.c[0]}"/></g>` : "";
  return frame(bg, d + e, close ? `<g transform="scale(2.100) translate(-55 -20)">${tie}</g>` : fl + sq + tie);
}
function drawScarf(a, bg, close, pat) {
  const [p, d] = pattern(pat || a.pat, a.c, 1.100, 12), f = `url(#${p})`, [s, e] = fade("#000", "#0000");
  const b = `<path d="M96 118C130 54 270 54 304 118C318 150 292 176 262 188L322 330 262 352 210 214 176 360 104 344 150 190C110 178 84 152 96 118z" fill="#0003" transform="translate(12 12)"/><path d="M150 180L104 344 176 360 222 196z" fill="${f}"/><path d="M196 190L262 352 322 330 256 176z" fill="${f}"/><path d="M150 180L104 344 128 349 178 188z" fill="url(#${s})" opacity=".3"/><path d="M96 118C130 54 270 54 304 118C318 156 280 196 200 198 120 196 82 156 96 118z" fill="${f}"/><path d="M132 122C160 92 240 92 268 122 250 150 150 150 132 122z" fill="#0007"/><path d="M96 118C82 156 120 196 200 198 280 196 318 156 304 118 296 160 240 172 200 172S104 160 96 118z" fill="#0002"/><path d="M170 176C186 168 222 168 236 180L232 222C214 232 192 232 176 222z" fill="${f}"/><path d="M170 176L176 222C192 232 214 232 232 222L236 180" stroke="#0005" stroke-width="3" fill="none"/>`;
  return frame(bg, d + e, close ? `<g transform="scale(2) translate(-105 -130)">${b}</g>` : b);
}
function drawSquares(bg, close) {
  const cs = ["#f6f4ee", "#e9b24a", "#b01e2f", "#a9dcc6", "#8a909c", "#f3b8b0", "#4d74c9", "#1f6f63"];
  let d = ""; const b = cs.map((c, i) => {
    const [p, q] = pattern(["solid", "jacq", "circles", "solid", "plaid", "jacq", "geometric", "stripedot"][i], [c, "#ffffff55", "#00000033"], .6); d += q;
    const a = -63 + i * 18;
    return `<g transform="translate(200 356) rotate(${a})"><path d="M0-6L-46-226 6-278 54-222z" fill="#0004" transform="translate(6 5)"/><path d="M0-6L-46-226 6-278 54-222z" fill="url(#${p})"/><path d="M0-6L6-278 54-222z" fill="#0000001c"/><path d="M0-6L6-278" stroke="#0003" stroke-width="2"/></g>`;
  }).join("");
  return frame(bg, d, close ? `<g transform="scale(1.800) translate(-90 -60)">${b}</g>` : `<g transform="translate(36 50) scale(.82)">${b}</g>`);
}
function drawGlasses(bg, close) {
  const [g, d] = fade("#ffffffb0", "#ffffff38", .6, 1), [m, n] = fade("#f7f8fa", "#7d8594", 0, 1);
  const lens = x => `<path d="M${x - 72} 172C${x - 66} 150 ${x + 60} 148 ${x + 70} 170 ${x + 78} 214 ${x + 46} 252 ${x} 252 ${x - 48} 252 ${x - 80} 214 ${x - 72} 172z" fill="url(#${g})" stroke="#ffffff" stroke-width="2.500"/><path d="M${x - 44} 172L${x - 58} 214M${x - 24} 170L${x - 48} 236" stroke="#fff" stroke-width="7" opacity=".6" stroke-linecap="round"/>`;
  const b = `<ellipse cx="200" cy="290" rx="168" ry="14" fill="#0002"/><path d="M34 180C22 140 40 96 76 86M366 180C378 140 360 96 324 86" stroke="#5e6676" stroke-width="7" fill="none" stroke-linecap="round"/>${lens(110)}${lens(290)}<path d="M176 178C186 160 214 160 224 178" stroke="url(#${m})" stroke-width="8" fill="none"/><path d="M178 194C184 206 182 216 178 224M222 194C216 206 218 216 222 224" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M26 178H46M354 178H374" stroke="#5e6676" stroke-width="10" stroke-linecap="round"/><circle cx="46" cy="178" r="4" fill="#5e6676"/><circle cx="354" cy="178" r="4" fill="#5e6676"/>`;
  return frame(bg, d + n, close ? `<g transform="scale(1.900) translate(-30 -92)">${b}</g>` : b);
}
function drawWatch(a, bg, close) {
  const gold = a.metal === "gold", hi = gold ? "#ffe9b0" : "#ffffff", lo = gold ? "#9a6a1c" : "#6d7585", mid = gold ? "#dcae52" : "#c3c9d3";
  const [m, d1] = fade(hi, lo, 1, 1), [s, d2] = fade(a.strapC || mid, "#0008"), [w, d3] = fade("#0005", "#0000", 0, 1);
  const light = ["#f6f4ee", "#d5d9e0"].includes(a.dial), ink = light ? "#1b2030" : "#f7f4ea", ac = gold ? "#e8bd62" : light ? "#1b2030" : "#fff";
  const half = f => a.strap === "steel"
    ? `<g transform="${f ? "scale(1 -1)" : ""}">${[0, 1, 2, 3, 4].map(i => { const y = -104 - i * 26, r = 47 - i * 2.500; return `<rect x="${-r}" y="${y - 24}" width="${2 * r}" height="24" rx="4" fill="${lo}"/><rect x="${-r}" y="${y - 24}" width="${r * .58}" height="22" rx="4" fill="${mid}"/><rect x="${-r * .38}" y="${y - 24}" width="${r * .76}" height="22" rx="3" fill="${hi}"/><rect x="${r * .42}" y="${y - 24}" width="${r * .58}" height="22" rx="4" fill="${mid}"/>`; }).join("")}</g>`
    : `<g transform="${f ? "scale(1 -1)" : ""}"><path d="M-46-112L-38-220H38L46-112z" fill="${a.strapC}"/><path d="M-46-112L-38-220H-20L-24-112z" fill="#ffffff1c"/><path d="M-37-118L-31-220M37-118L31-220" stroke="#ffffff70" stroke-width="2" stroke-dasharray="6 5"/></g>`;
  const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M0-88V${i % 3 ? -76 : -68}" stroke="${ac}" stroke-width="${i % 3 ? 3.500 : 6}" transform="rotate(${i * 30})"/>`).join("");
  const gear = (x, y, r, c) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="none" stroke="${c}" stroke-width="${r * .26}"/><circle r="${r * 1.160}" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="3.500 3.500"/><path d="M${-r} 0H${r}M0 ${-r}V${r}" stroke="${c}" stroke-width="3"/><circle r="4" fill="#c43b52"/></g>`;
  const sub = (x, y) => `<g transform="translate(${x} ${y})"><circle r="21" fill="#ffffff14" stroke="${ac}" stroke-width="1.500"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(r => `<path d="M0-18V-14" stroke="${ink}" stroke-width="1.500" transform="rotate(${r})"/>`).join("")}<path d="M0 3L${x > 0 ? 8 : -7}-12" stroke="${ink}" stroke-width="2"/></g>`;
  const inner = a.skeleton ? gear(-28, -22, 28, "#d9ab4f") + gear(28, 24, 32, "#b7bdc9") + gear(26, -40, 17, "#d9ab4f") + gear(-34, 38, 19, "#b7bdc9") : a.sub ? sub(-42, 0) + sub(42, 0) + sub(0, 42) : "";
  const date = a.date ? `<rect x="46" y="-10" width="25" height="20" rx="2" fill="#fff" stroke="${lo}"/><text x="58.500" y="6" font-family="Figtree,sans-serif" font-weight="700" font-size="15" text-anchor="middle" fill="#1b2030">25</text>` : "";
  const g = `<g transform="translate(200 200)"><g transform="translate(12 12)" opacity=".22"><rect x="-44" y="-220" width="88" height="440"/><circle r="118"/></g>${half(0)}${half(1)}<rect x="112" y="-13" width="20" height="26" rx="4" fill="url(#${m})"/><circle r="118" fill="url(#${m})"/><circle r="108" fill="${a.bezel ? "#0e2450" : lo}"/>${a.bezel ? Array.from({ length: 24 }, (_, i) => `<path d="M0-106V-99" stroke="#fff" stroke-width="${i % 6 ? 1.500 : 4}" transform="rotate(${i * 15})"/>`).join("") : ""}<circle r="96" fill="${a.dial}"/>${inner}${ticks}<circle r="96" fill="url(#${w})"/>${date}<path d="M0 12L-3-52 0-58 3-52z" fill="${ink}" stroke="${ac}" transform="rotate(-54)" stroke-width="3"/><path d="M0 14L-2-76 0-82 2-76z" fill="${ink}" stroke="${ac}" transform="rotate(58)" stroke-width="3"/><path d="M0 22V-80" stroke="#d6263b" stroke-width="2" transform="rotate(182)"/><circle r="6" fill="${ac}"/><path d="M-66-66A93 93 0 0 1 20-91L-14-60A62 62 0 0 0-62-14z" fill="#fff" opacity=".1"/></g>`;
  return frame(bg, d1 + d2 + d3, close ? `<g transform="scale(1.750) translate(-86 -86)">${g}</g>` : g);
}
function drawSoon(id, bg) {
  if (id === "suits") return bustSvg(null, bg);
  if (id === "bowties") return frame(bg, "", `<path d="M58 118C54 108 66 100 78 108L182 166V234L78 292C66 300 54 292 58 282 70 230 70 170 58 118zM342 118C346 108 334 100 322 108L218 166V234L322 292C334 300 346 292 342 282 330 230 330 170 342 118z" fill="#12204a"/><path d="M182 184L112 158M182 216L112 242M218 184L288 158M218 216L288 242" stroke="#0b1430" stroke-width="6" stroke-linecap="round"/><rect x="176" y="160" width="48" height="80" rx="12" fill="#1e3170"/>`);
  return frame(bg, "", `<ellipse cx="205" cy="306" rx="165" ry="12" fill="#0002"/><path d="M58 150C86 172 128 172 152 142 178 178 226 212 292 222 338 230 360 250 362 284H58C50 240 50 194 58 150z" fill="#3b2116"/><path d="M58 150C86 172 128 172 152 142L160 152C132 188 88 190 55 172z" fill="#5a3525"/><path d="M286 221C274 242 272 264 276 284H362C360 250 338 230 286 221z" fill="#2a160e"/><path d="M286 221C274 242 272 264 276 284" stroke="#8c5d43" stroke-width="3" stroke-dasharray="2 6" fill="none" stroke-linecap="round"/><path d="M170 164L148 196M190 178L170 210M212 191L194 222" stroke="#c79a78" stroke-width="5" stroke-linecap="round"/><path d="M52 284H364V296C364 300 360 302 356 302H132V292H112V304H58C52 304 50 300 50 296z" fill="#120a07"/>`);
}
// Suit used in the hero: takes a tie's art and shows it worn
function bustSvg(a, bg) {
  const t = a || { pat: "solid", c: ["#12204a", "#1e3170", "#8fa6dc"] };
  const [p, d] = pattern(t.pat, t.c, .85), f = `url(#${p})`, [k, e] = fade("#1e3170", "#0b1430", 0, 1), [sh, h] = fade("#0000", "#0006", 0, 1), [wv, wd] = pattern("solid", ["#16265a", "#22357a"], .6);
  const mir = s => s + `<g transform="translate(600 0) scale(-1 1)">${s}</g>`;
  return `<svg viewBox="30 130 540 480" ${a ? `role="img" aria-label="Navy suit worn with the selected tie and pocket square"` : `aria-hidden="true"`}><defs>${d}${e}${h}${wd}</defs>${bg ? `<rect x="30" y="130" width="540" height="480" fill="${bg}"/>` : ""}
  <path d="M44 640C46 440 58 318 128 276 176 248 220 236 248 196H352C380 236 424 248 472 276 542 318 554 440 556 640z" fill="url(#${wv})"/>
  <path d="M44 640C46 440 58 318 128 276 104 380 112 520 128 640zM556 640C554 440 542 318 472 276 496 380 488 520 472 640z" fill="#0b143077"/>
  <path d="M232 200L300 520 368 200 344 162H256z" fill="#fff"/><path d="M256 168C270 190 330 190 344 168 330 154 270 154 256 168z" fill="#c9d2e4"/>
  <path d="M284 262H316L344 478 300 540 256 478z" fill="${f}"/><path d="M284 262H298L282 514 256 478z" fill="#0002"/>
  ${mir(`<path d="M256 152L300 226 262 272 226 196z" fill="#fff"/><path d="M256 152L300 226 262 272" fill="none" stroke="#c3ccdf" stroke-width="3"/>`)}
  <path d="M274 218H326L317 268H283z" fill="${f}"/><path d="M274 218H288L291 268H283z" fill="#0003"/><path d="M283 268H317" stroke="#0006" stroke-width="3"/>
  ${mir(`<path d="M228 184L300 530 292 560 164 392 200 368 150 344 206 224z" fill="url(#${k})"/><path d="M228 184L300 530" stroke="#0b1430" stroke-width="3"/><path d="M206 224L150 344 200 368 164 392 292 560" fill="none" stroke="#3f55a3" stroke-width="2.500"/>`)}
  <path d="M300 530C304 570 306 600 306 640" stroke="#0b1430" stroke-width="4" fill="none"/><circle cx="318" cy="580" r="8" fill="#e9b24a"/><circle cx="318" cy="580" r="3" fill="#8b5f13"/>
  <path d="M432 404L440 366 456 384 472 354 488 380 502 366 506 398z" fill="${f}" stroke="#fff" stroke-opacity=".45" stroke-width="2"/><path d="M456 384L460 400M488 380L484 400" stroke="#0004" stroke-width="2.500"/><path d="M426 406L510 396 511 407 427 417z" fill="#0b1430"/>
  ${t.flower ? `<g transform="translate(388 322)">${[0, 72, 144, 216, 288].map(r => `<ellipse cy="-11" rx="8" ry="12" fill="${t.c[2]}" transform="rotate(${r})"/>`).join("")}<circle r="6" fill="${t.c[0]}"/></g>` : ""}</svg>`;
}
function picture(p, close, opt) {
  if (p.photos && p.photos.length) return `<img src="${p.photos[close ? 1 : 0] || p.photos[0]}" alt="">`;
  const a = p.art;
  if (a.kind === "tie") return drawTie(a, p.bg, close);
  if (a.kind === "scarf") return drawScarf(a, p.bg, close, opt && opt.toLowerCase());
  if (a.kind === "watch") return drawWatch(a, p.bg, close);
  if (a.kind === "squares") return drawSquares(p.bg, close);
  return drawGlasses(p.bg, close);
}
