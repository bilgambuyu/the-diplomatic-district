// Accounts and orders behind one interface: the real service when js/config.js is filled in,
// otherwise a preview that keeps everything in this browser.
const Accounts = (() => {
  const live = !!(SHOP_CONFIG.supabaseUrl && SHOP_CONFIG.supabaseKey);
  const fail = code => Object.assign(new Error(code), { code });
  const api = { live, user: null, profile: null, changed: () => {} };
  const FLOW = ["received", "confirmed", "packed", "shipped", "delivered"];

  if (live) {
    let db;
    const code = e => {
      const m = `${e?.code || ""} ${e?.message || ""}`;
      for (const [r, c] of [[/invalid.*(credential|login)/i, "credentials"], [/not.?confirmed/i, "unconfirmed"], [/rate|too many|429/i, "slow"], [/weak|at least|password should/i, "weak"], [/same.?password|different from the old/i, "same"], [/too_late/, "too_late"], [/not_found/, "not_found"], [/not_bought/, "not_bought"], [/unavailable/, "unavailable"], [/sign_in|jwt|session/i, "sign_in"]]) if (r.test(m)) return fail(c);
      return fail("failed");
    };
    const rpc = async (name, args) => { const { data, error } = await db.rpc(name, args); if (error) throw code(error); return data; };
    const auth = async p => { const { data, error } = await p; if (error) throw code(error); return data; };
    const here = q => location.origin + location.pathname + (q || "");
    const enter = async s => {
      const same = api.user?.id === s?.user?.id; api.user = s?.user ? { id: s.user.id, email: s.user.email } : null;
      if (!api.user) api.profile = null; else if (!same || !api.profile) { try { await rpc("claim_orders"); api.profile = await rpc("my_profile"); } catch { api.profile = api.profile || {}; } }
    };
    Object.assign(api, {
      async init() {
        // Loaded only when accounts are switched on, so the preview stays light.
        await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "js/vendor/supabase.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
        db = window.supabase.createClient(SHOP_CONFIG.supabaseUrl, SHOP_CONFIG.supabaseKey, { auth: { flowType: "pkce" } });
        const q = new URLSearchParams(location.search), reset = q.has("reset"), back = q.has("code");
        const { data } = await db.auth.getSession(); await enter(data.session);
        // Calls to the service are made outside this callback, as the library requires.
        db.auth.onAuthStateChange((ev, s) => setTimeout(async () => { if (["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(ev)) { const was = api.user?.id; await enter(s); if (was !== api.user?.id) api.changed(); } }));
        if (q.has("reset") || back || q.has("error")) history.replaceState(null, "", location.pathname + location.hash);
        return reset ? (api.user ? "new-password" : "link-expired") : back || q.has("error") ? (api.user ? "welcome" : "link-expired") : null;
      },
      async signUp({ email, password, full_name }) { const d = await auth(db.auth.signUp({ email, password, options: { data: { full_name }, emailRedirectTo: here() } })); if (d.session) await enter(d.session); return { confirm: !d.session }; },
      async signIn(email, password) { const d = await auth(db.auth.signInWithPassword({ email, password })); await enter(d.session); },
      async signOut() { await db.auth.signOut({ scope: "local" }); await enter(null); },
      resend: email => auth(db.auth.resend({ type: "signup", email, options: { emailRedirectTo: here() } })),
      forgot: email => auth(db.auth.resetPasswordForEmail(email, { redirectTo: here("?reset=1") })),
      setPassword: password => auth(db.auth.updateUser({ password })),
      async saveProfile(p) { await rpc("save_profile", { p }); api.profile = { ...api.profile, ...p }; },
      async saveSaved(s) { api.profile.saved = s; await rpc("save_saved", { p_skus: s }); },
      orders: () => rpc("my_orders"),
      place: (key, items, contact, ship) => rpc("place_order", { p_key: key, p_items: items, p_contact: contact, p_ship: ship }),
      cancel: number => rpc("cancel_order", { p_number: number }),
      async track(number, email) { const o = await rpc("track_order", { p_number: number, p_email: email }); if (!o) throw fail("not_found"); return o; },
      withdraw: (number, email) => rpc("request_withdrawal", { p_number: number, p_email: email }),
      stats: () => rpc("product_stats"),
      reviews: sku => rpc("product_reviews", { p_sku: sku }),
      saveReview: (sku, rating, body) => rpc("save_review", { p_sku: sku, p_rating: rating, p_body: body }),
      dropReview: sku => rpc("delete_review", { p_sku: sku }),
      async remove() { await rpc("delete_my_account"); await db.auth.signOut({ scope: "local" }).catch(() => {}); await enter(null); }
    });
    return api;
  }

  /* preview: no password is ever kept */
  const KEY = "tdd-preview", blank = () => ({ people: {}, orders: [], who: null });
  let mem = blank();
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || mem; } catch { return mem; } };
  const write = d => { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
  const mail = e => String(e).trim().toLowerCase();
  const enter = email => { const d = read(); d.who = email; if (email) d.orders.forEach(o => { if (!o.owner && o.email === email) o.owner = email; }); write(d); api.user = email ? { id: email, email } : null; api.profile = email ? d.people[email] : null; };
  const change = (number, fn) => { const d = read(), o = d.orders.find(x => x.number === number); if (!o) throw fail("not_found"); fn(o); write(d); return o; };
  const step = (o, s) => { o.status = s; o.events.push({ status: s, at: new Date().toISOString() }); if (s === "delivered") o.delivered_at = new Date().toISOString(); };
  const canReview = (d, sku) => !!api.user && d.orders.some(o => o.owner === api.user.id && o.status === "delivered" && o.items.some(i => i.sku === sku));
  return Object.assign(api, {
    async init() { const d = read(); if (d.who && d.people[d.who]) enter(d.who); return null; },
    async signUp({ email, full_name }) { email = mail(email); const d = read(); if (d.people[email]) throw fail("exists"); d.people[email] = { full_name, phone: "", photo: "", street: "", zip: "", city: "", country: "Austria", saved: [] }; write(d); enter(email); return { confirm: false }; },
    async signIn(email) { email = mail(email); if (!read().people[email]) throw fail("no_preview"); enter(email); },
    async signOut() { enter(null); },
    async resend() {}, async forgot() {}, async setPassword() {},
    async saveProfile(p) { const d = read(); Object.assign(d.people[api.user.id], p); write(d); api.profile = d.people[api.user.id]; },
    async saveSaved(s) { const d = read(); d.people[api.user.id].saved = s; write(d); api.profile.saved = s; },
    async orders() { return read().orders.filter(o => o.owner === api.user?.id).reverse(); },
    async place(key, items, contact, ship) {
      if (!api.user) throw fail("sign_in");
      const d = read(), had = d.orders.find(o => o.key === key); if (had) return had;
      const abc = "23456789ABCDEFGHJKMNPQRSTUVWXYZ", r = [...crypto.getRandomValues(new Uint8Array(10))].map(x => abc[x % 31]).join("");
      const lines = items.map(i => { const p = PRODUCTS.find(x => x.sku === i.sku); return { sku: p.sku, name: p.name, size: i.size, qty: i.qty, price_cents: Math.round(p.price * 100) }; });
      const sum = lines.reduce((s, l) => s + l.qty * l.price_cents, 0), S = SAMPLE_DELIVERY, sc = Math.round(100 * (ship === "express" ? S.express : sum >= S.freeFrom * 100 ? 0 : S.standard));
      const o = { ...contact, email: mail(contact.email), key, owner: api.user?.id || null, number: `DD-${r.slice(0, 5)}-${r.slice(5)}`, created_at: new Date().toISOString(), paid: false, ship_method: ship, items: lines, items_cents: sum, ship_cents: sc, total_cents: sum + sc, carrier: "", tracking_number: "", tracking_url: "", events: [] };
      step(o, "received"); d.orders.push(o); write(d); return o;
    },
    async cancel(n) { change(n, o => { if (o.status !== "received") throw fail("too_late"); step(o, "cancelled"); }); },
    async track(n, email) { const o = read().orders.find(x => x.number === n.trim().toUpperCase() && x.email === mail(email)); if (!o) throw fail("not_found"); return o; },
    async withdraw(n, email) { await api.track(n, email); return change(n.trim().toUpperCase(), o => { if (o.status === "cancelled") throw fail("not_found"); o.withdrawn_at ||= new Date().toISOString(); }).withdrawn_at; },
    // Counts only what was really ordered and written in this browser.
    async stats() {
      const d = read(), r = {}, at = s => r[s] ||= { n: 0, avg: 0, ordered: 0 }, who = {};
      d.orders.forEach(o => { if (!o.withdrawn_at && FLOW.indexOf(o.status) > 0) o.items.forEach(i => (who[i.sku] ||= new Set()).add(o.email)); });
      for (const s in who) at(s).ordered = who[s].size;
      for (const v of d.reviews || []) { const x = at(v.sku); x.avg = (x.avg * x.n + v.rating) / ++x.n; }
      return r;
    },
    async reviews(sku) {
      const d = read(), me = api.user?.id, name = e => { const w = (d.people[e]?.full_name || "Customer").trim().split(/\s+/); return w[0] + (w[1] ? ` ${[...w.at(-1)][0]}.` : ""); };
      return { can: canReview(d, sku), list: (d.reviews || []).filter(v => v.sku === sku).map(v => ({ ...v, name: name(v.who), mine: v.who === me })).reverse() };
    },
    async saveReview(sku, rating, body) { const d = read(), me = api.user?.id; if (!canReview(d, sku)) throw fail("not_bought"); d.reviews = (d.reviews || []).filter(v => v.sku !== sku || v.who !== me); d.reviews.push({ sku, who: me, rating, body, at: new Date().toISOString() }); write(d); },
    async dropReview(sku) { const d = read(); d.reviews = (d.reviews || []).filter(v => v.sku !== sku || v.who !== api.user?.id); write(d); },
    async remove() { const d = read(); d.reviews = (d.reviews || []).filter(v => v.who !== api.user.id); delete d.people[api.user.id]; d.orders.forEach(o => { if (o.owner === api.user.id) o.owner = null; }); write(d); enter(null); },
    async next(n) { change(n, o => { const i = FLOW.indexOf(o.status); if (i > -1 && i < 4) step(o, FLOW[i + 1]); if (o.status === "shipped") { o.carrier = "Sample carrier"; o.tracking_number = "SAMPLE-1234"; } }); }
  });
})();
