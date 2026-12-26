// Motion for the shop. Every function does nothing when the shopper's device asks for less motion,
// and the shop works the same without it. Only position, scale, fade and clipping move, so it stays smooth on phones.
const Motion = (() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)"), off = () => calm.matches || !Element.prototype.animate;
  const OUT = "cubic-bezier(.16,1,.3,1)", DROP = "cubic-bezier(.65,0,.15,1)";
  const seen = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 60 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const one = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
  const ready = img => img.complete ? Promise.resolve() : Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 900))]);
  const pop = (e, to = 1.3) => { if (e && !off()) e.animate([{ transform: "scale(1)" }, { transform: `scale(${to})`, offset: 0.35 }, { transform: "scale(.94)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" }); };
  const rise = (list, gap = 45, x = 0, y = 26) => { if (!off()) list.forEach((e, i) => e.animate([{ opacity: 0, transform: `translate(${x}px,${y}px)` }, { opacity: 1, transform: "none" }], { duration: 560, delay: Math.min(i, 11) * gap, easing: OUT, fill: "backwards" })); };
  let watch, turn = 0, tapped = null;
  const slug = () => (decodeURIComponent(location.hash).match(/^#item-(.+)$/) || [])[1] || null;
  let shown = slug();
  // The opening screen leaves as soon as the first photo is ready: the line completes, then the panel lifts like a tie.
  // A first visit sees it for at least 0.9 seconds, a reload only as long as loading takes, nobody longer than 4 seconds after this file runs.
  const load = document.querySelector("#load"), again = load?.classList.contains("again");
  let lift, over = false; const lifted = new Promise(r => lift = r);
  const done = async () => {
    if (over) return; over = true;
    if (load && off()) load.remove();
    else if (load) {
      const b = load.querySelector("b"), from = getComputedStyle(b).transform;
      if (!again) await b.animate([{ transform: from }, { transform: "scaleX(1)" }], { duration: 240, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
      load.classList.add("gone"); setTimeout(() => load.remove(), 950); await new Promise(r => setTimeout(r, 200));
    }
    lift(); setTimeout(() => document.documentElement.classList.remove("first"), 1800);
  };
  setTimeout(done, 4000);
  document.addEventListener("click", e => { tapped = e.target.closest?.(".card"); }, true);

  return {
    pop, rise,
    done() { const img = !document.querySelector(".hero")?.hidden && document.querySelector("#bust img"); if (off()) return done(); Promise.all([img && ready(img), new Promise(r => setTimeout(r, again ? 0 : Math.max(0, 660 - (performance.now() - (window.openedAt || 0)))))]).then(done); },
    // The chosen tie unrolls over the last one, from the knot down.
    hero(box, html) {
      const old = box.firstElementChild, mine = ++turn; if (off()) { box.innerHTML = html; return; }
      const t = document.createElement("template"); t.innerHTML = html; const fresh = t.content.firstElementChild, img = one("img", fresh);
      fresh.style.clipPath = "inset(0 0 100% 0)"; if (old) { old.inert = true; old.setAttribute("aria-hidden", "true"); } box.append(fresh);
      Promise.all([ready(img), old || lifted]).then(() => {
        fresh.style.clipPath = ""; if (mine !== turn) return;
        const a = fresh.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: old ? 620 : 820, easing: DROP });
        img.animate([{ transform: "translateY(-7%) scale(1.09)" }, { transform: "none" }], { duration: old ? 900 : 1150, easing: OUT });
        a.finished.catch(() => {}).then(() => { while (box.firstElementChild !== fresh && box.contains(fresh)) box.firstElementChild.remove(); });
      });
    },
    // A product photo grows into its page, and shrinks back into the list on the way back.
    page(draw) {
      const to = slug(), was = shown; shown = to; if (off() || !document.startViewTransition) return draw();
      const cardOf = s => all(".card").find(c => seen(one(".pic", c)) && one(`a[href="#item-${CSS.escape(s)}"]`, c));
      const shot = one(".shot img"), mark = (e, on) => { if (e) e.style.viewTransitionName = on ? "photo" : ""; };
      let from = null;
      if (to) { const c = tapped?.isConnected && one(`a[href="#item-${CSS.escape(to)}"]`, tapped) ? tapped : cardOf(to); from = c && one(".pic", c); if (!seen(from)) from = null; }
      else if (was && seen(shot)) from = shot;
      mark(from, true); let next = null;
      const vt = document.startViewTransition(() => {
        mark(from, false); draw();
        const big = one(".shot img");
        if (big && !big.complete) { big.style.background = `url("${big.getAttribute("src")}") center/cover`; big.addEventListener("load", () => big.style.background = "", { once: true }); }
        if (from) { next = to ? big : cardOf(was) && one(".pic", cardOf(was)); if (!seen(next)) next = null; mark(next, true); }
      });
      vt.ready.catch(() => {}); vt.finished.catch(() => {}).then(() => mark(next, false));
    },
    // Rows of products slide in from the side they scroll to, once, when they come into view.
    scan(root) {
      watch?.disconnect(); if (off() || !window.IntersectionObserver) return;
      watch = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; watch.unobserve(e.target); e.target.classList.remove("wait"); rise([...e.target.children].slice(0, 6), 60, 70, 0); }), { rootMargin: "0px 0px -8% 0px" });
      all(".rail", root).forEach(r => { if (r.getBoundingClientRect().top > innerHeight) { r.classList.add("wait"); watch.observe(r); } });
    },
    // The photo travels to the bag, and the bag answers when it lands.
    toBag(sku) {
      const bag = one("#bagBtn"), top = one(".top"); if (off()) return top.classList.remove("away");
      const img = [...all(".card").filter(c => one(`[data-add="${sku}"]`, c)).map(c => one(".pic img", c)), one("#bust img")].filter(seen)[0]; if (!img) return pop(bag, 1.2);
      const a = img.getBoundingClientRect(), b = bag.getBoundingClientRect(), hid = top.classList.contains("away"), by = b.top - (hid ? top.getBoundingClientRect().top : 0) + b.height / 2;
      top.classList.remove("away"); const s = Math.min(a.width, a.height, 220), g = img.cloneNode(); g.removeAttribute("srcset"); g.alt = ""; g.src = img.currentSrc || img.src; g.className = "fly"; g.setAttribute("aria-hidden", "true");
      const x = a.left + a.width / 2, y = Math.max(a.top, 0) + Math.min(a.height, innerHeight - Math.max(a.top, 0)) / 2, dx = b.left + b.width / 2 - x, dy = by - y; g.style.cssText = `width:${s}px;height:${s}px;left:${x - s / 2}px;top:${y - s / 2}px`; document.body.append(g);
      g.animate([{ transform: "none", borderRadius: "12px", opacity: 1, easing: "cubic-bezier(.3,0,.6,1)" }, { transform: `translate(${dx * 0.35}px,${dy * 0.62 - 30}px) scale(.55)`, borderRadius: "50%", opacity: 1, offset: 0.55, easing: "cubic-bezier(.4,0,.7,1)" }, { transform: `translate(${dx}px,${dy}px) scale(.09)`, borderRadius: "50%", opacity: 0.7 }], { duration: 680 }).finished.catch(() => {}).then(() => { g.remove(); pop(bag, 1.25); });
    },
    // Filtering and sorting: products that stay slide to their new place, new ones fade in.
    shuffle(box, draw) {
      if (off()) return draw(); const at = new Map(all(".card", box).filter(seen).map(c => [one("[data-save]", c).dataset.save, c.getBoundingClientRect()])); draw(); if (!at.size) return;
      all(".card", box).filter(seen).forEach(c => { const o = at.get(one("[data-save]", c).dataset.save), n = c.getBoundingClientRect(); if (!o) c.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: OUT }); else if (o.left !== n.left || o.top !== n.top) c.animate([{ transform: `translate(${o.left - n.left}px,${o.top - n.top}px)` }, { transform: "none" }], { duration: 460, easing: OUT }); });
    },
    meter(bar, was) { if (bar && was != null && !off()) bar.animate([{ width: was }, { width: bar.style.width }], { duration: 520, easing: OUT }); },
    line(e) { if (e && !off()) e.animate([{ backgroundColor: "#e9b24a66" }, { backgroundColor: "#e9b24a00" }], { duration: 1300, delay: 260, easing: "ease-out", fill: "backwards" }); },
    // Panels leave the way they came, then really close.
    shut(d) {
      if (off() || !d.open || d.dataset.going) { if (!d.dataset.going) d.close(); return; }
      const bottom = d.className === "sheet" && matchMedia("(max-width:700px)").matches, side = d.matches(".drawer,.side"); d.dataset.going = 1;
      const a = d.animate([{ transform: "none", opacity: 1 }, side ? { transform: "translateX(100%)", opacity: 1 } : bottom ? { transform: "translateY(100%)", opacity: 1 } : { transform: "scale(.97)", opacity: 0 }], { duration: side || bottom ? 230 : 150, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
      const end = () => { if (!d.dataset.going) return; delete d.dataset.going; if (d.open) d.close(); a.cancel(); }; d.addEventListener("close", end, { once: true }); a.finished.then(end, end);
    }
  };
})();
