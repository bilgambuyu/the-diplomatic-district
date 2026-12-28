// Sign-in, registration, orders, tracking and account pages. store.js passes in its helpers as S.
const accountPages = S => {
  const { $, $$, esc, view, picture, bySku, go, toast, focusTitle } = S, A = Accounts;
  const cents = n => S.eur(n / 100), day = (d, t) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", ...(t && { hour: "2-digit", minute: "2-digit" }) }).format(new Date(d));
  const NAMES = { received: "Order received", confirmed: "Confirmed", packed: "Packed", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled" }, FLOW = ["received", "confirmed", "packed", "shipped", "delivered"];
  const SAY = {
    credentials: "That email and password don’t match. Try again or reset your password.", exists: "There is already an account with this email. Sign in instead.", no_preview: "No preview account uses this email yet. Create one first.",
    unconfirmed: "Please confirm your email first. We can send the link again.", slow: "Too many tries. Wait a few minutes and try again.", weak: "Choose a stronger password with at least 10 characters.", same: "Choose a password you haven’t used here before.",
    not_found: "We can’t find an order with that number and email. Check both and try again.", too_late: "This can’t be changed online any more. Please contact us.", unavailable: "Something in your bag is no longer available. Check your bag and try again.", sign_in: "Please sign in again.", not_admin: "Only the shop team can do this.", invalid: "Something in the form isn’t right. Check it and try again.", full: "This browser’s trial storage is full. Remove a photo and try again.", stars: "Choose how many stars first.", not_bought: "You can review this once your order has been delivered.", photo: "We couldn’t open that picture. Try a JPG or PNG photo.", failed: "That didn’t work. Check your connection and try again."
  };
  const say = e => SAY[e?.code] || SAY.failed;
  const page = (h, c = "") => { view.innerHTML = `<section class="sec"><div class="wrap ${c}">${h}</div></section>`; };
  const field = (id, label, type, ac, val = "", opt) => `<div class="field"><label for="a-${id}">${label}${opt ? " <small>(optional)</small>" : ""}</label>${type === "password" ? `<div class="pw"><input id="a-${id}" name="${id}" type="password" autocomplete="${ac}" ${ac === "new-password" ? `minlength="10" aria-describedby="h-${id} e-${id}"` : `aria-describedby="e-${id}"`} required><button type="button" data-peek aria-label="Show password" aria-pressed="false">Show</button></div>${ac === "new-password" ? `<small id="h-${id}">At least 10 characters</small>` : ""}` : `<input id="a-${id}" name="${id}" type="${type}" ${type === "email" ? `inputmode="email" autocapitalize="none" spellcheck="false"` : ""} ${type === "tel" ? `inputmode="tel" pattern="[+\\d\\s\\(\\)\\/.\\-]{6,25}"` : ""} autocomplete="${ac}" value="${esc(val || "")}" maxlength="160" aria-describedby="e-${id}" ${opt ? "" : "required"}>`}<span class="err" id="e-${id}" hidden></span></div>`;
  const mode = A.live ? "" : `<p class="box small">Preview mode: this account exists only in this browser, and no password is saved. Please don’t type a real one.</p>`;
  // One submit path for every form: checks fields, blocks double taps, shows errors in place.
  function form(sel, fn) {
    const f = $(sel), btn = $("button.btn", f), top = document.createElement("p"); top.className = "err box"; top.setAttribute("role", "alert"); top.hidden = true; f.prepend(top); f.noValidate = true;
    const check = i => { const v = i.value.trim(), ok = i.checkValidity() && (!i.required || v), e = $(".err", i.closest(".field")); i.closest(".field").classList.toggle("bad", !ok); e.hidden = ok; e.textContent = !v ? "Please fill this in" : i.type === "email" ? "Check the email address" : i.type === "tel" ? "Check the phone number, for example +43 660 1234567" : i.minLength > 0 ? "Use at least 10 characters" : "Please check this"; i.setAttribute("aria-invalid", !ok); return ok; };
    f.oninput = e => { if (e.target.closest(".bad")) check(e.target); };
    f.onsubmit = async e => {
      e.preventDefault(); if (btn.disabled) return; const bad = $$(".field input", f).filter(i => !check(i)); if (bad.length) return bad[0].focus();
      const text = btn.textContent; btn.disabled = true; btn.textContent = "One moment…"; top.hidden = true;
      try { await fn(Object.fromEntries(new FormData(f)), top); } catch (x) { top.innerHTML = esc(say(x)); if (x?.code === "unconfirmed") top.innerHTML += ` <button type="button" class="link" data-resend>Send it again</button>`; top.hidden = false; top.scrollIntoView({ block: "center" }); }
      finally { btn.disabled = false; btn.textContent = text; }
    };
    return f;
  }
  let next = "account";
  // Google refuses to sign people in inside other apps' built-in browsers, so those get a hint instead.
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|LinkedInApp|TikTok|musical_ly|Snapchat|; wv\)/i.test(navigator.userAgent);
  const G = `<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
  async function google() {
    const f = $("#af"); if (!A.live || !f || !(await A.googleReady()) || !f.isConnected) return;
    const d = document.createElement("div"); d.className = "gsign";
    d.innerHTML = `${inApp ? `<p class="small">To use your Google account, open this page in Safari or Chrome.</p>` : `<button type="button" class="gbtn">${G}<span>Continue with Google</span></button><p class="err" role="alert" hidden></p><p class="small">Google shares your name, email address and profile picture with us, never your password. See <a href="privacy/">Privacy</a>.</p>`}<p class="or"><span>or use your email</span></p>`;
    f.before(d); const b = $(".gbtn", d), e = $(".err", d); if (!b) return;
    b.onclick = async () => { b.disabled = true; e.hidden = true; try { await A.signInGoogle(next); } catch (x) { b.disabled = false; e.textContent = say(x); e.hidden = false; } };
  }
  // Coming back with the browser's Back button must not leave the button switched off.
  addEventListener("pageshow", e => { const b = e.persisted && $(".gbtn"); if (b) b.disabled = false; });
  const arrive = () => { S.signedIn(); const n = next; next = "account"; go(n); };

  const signIn = () => {
    page(`<h1>Sign in</h1>${next === "checkout" ? `<p>Sign in or create an account to place your order. Your bag is kept.</p>` : ""}${mode}<form id="af">${field("email", "Email", "email", "username")}${field("password", "Password", "password", "current-password")}<button class="btn">Sign in</button><p><a href="#forgot">Forgot your password?</a></p></form><div class="alt"><h2 class="sub">New here?</h2><p>An account keeps your orders, address and saved items together.</p><a class="btn alt" href="#register">Create an account</a><p><a href="#track">Track an order without an account</a></p></div>`, "narrow");
    form("#af", async d => { await A.signIn(d.email.trim(), d.password); arrive(); }); google();
  };
  const register = () => {
    page(`<h1>Create an account</h1>${mode}<form id="af">${field("full_name", "Full name", "text", "name", S.form.name)}${field("email", "Email", "email", "email", S.form.email)}${field("password", "Password", "password", "new-password")}<button class="btn">Create account</button><p class="small">We use these details to run your account and orders. See <a href="privacy/">Privacy</a>.</p></form><p class="alt">Already have an account? <a href="#sign-in">Sign in</a></p>`, "narrow");
    form("#af", async d => { const r = await A.signUp({ email: d.email.trim(), password: d.password, full_name: d.full_name.trim() }); if (r.confirm) { page(`<h1>Check your email</h1><p>If ${esc(d.email)} can be registered, we’ve sent a link to it. Open it on this device to finish. It may take a few minutes, so check your spam folder too.</p><p>Already registered? <a href="#sign-in">Sign in</a> or <a href="#forgot">reset your password</a>.</p>`, "narrow prose"); focusTitle(); } else arrive(); }); google();
  };
  const forgot = () => {
    page(`<h1>Reset your password</h1>${A.live ? `<p>We’ll email you a link to choose a new one.</p>` : mode}<form id="af">${field("email", "Email", "email", "username")}<button class="btn">Send the link</button></form><p class="alt"><a href="#sign-in">Back to sign in</a></p>`, "narrow");
    form("#af", async d => { await A.forgot(d.email.trim()); page(A.live ? `<h1>Check your email</h1><p>If there’s an account for ${esc(d.email)}, a link is on its way. Open it on this device.</p>` : `<h1>This is where the email goes out</h1><p>In the live shop, the customer gets a link to choose a new password. In this preview nothing was sent.</p><a class="btn" href="#sign-in">Back to sign in</a>`, "narrow prose"); focusTitle(); });
  };
  const newPassword = () => {
    if (!A.user) return expired(); page(`<h1>Choose a new password</h1>${mode}<form id="af">${field("password", "New password", "password", "new-password")}<button class="btn">Save password</button></form>`, "narrow");
    form("#af", async d => { await A.setPassword(d.password); toast("Password saved"); go("account"); });
  };
  const expired = () => page(`<h1>That link didn’t work</h1><p>It may have expired or been used already. It also has to be opened in the browser where you asked for it.</p><a class="btn" href="#forgot">Send a new link</a><p><a href="#sign-in">Sign in</a></p>`, "narrow prose");

  const badge = o => `<span class="state ${o.status}">${o.withdrawn_at ? "Withdrawal received" : NAMES[o.status]}</span>`;
  const count = o => o.items.reduce((s, i) => s + i.qty, 0);
  const thumb = i => { const p = bySku(i.sku); return p ? picture(p, "", "72px") : ""; };
  const orderRow = o => `<a class="orow" href="#order-${esc(o.number)}"><span class="pics">${o.items.slice(0, 3).map(i => `<span class="pic">${thumb(i)}</span>`).join("")}</span><span><b>${esc(o.number)}</b><small>${day(o.created_at)}, ${count(o)} item${count(o) === 1 ? "" : "s"}</small></span>${badge(o)}<b class="amt">${cents(o.total_cents)}</b></a>`;
  const nav = on => `<nav class="jump" aria-label="Account">${[["account", "Overview"], ["orders", "Orders"], ["my-details", "My details"], ["saved", "Saved items"], ...(A.isAdmin ? [["admin", "Shop dashboard"]] : [])].map(([h, t]) => `<a href="#${h}" ${h === on ? `aria-current="page"` : ""}>${t}</a>`).join("")}</nav>`;
  const head = (t, on) => `<div class="hi"><h1>${t}</h1><button class="btn alt" data-signout>Log out</button></div>${nav(on)}`;
  const face = p => p.photo ? `<img src="${esc(p.photo)}" alt="Your profile photo" width="96" height="96">` : `<span aria-hidden="true">${esc((p.full_name || "?").trim().split(/\s+/).filter((_, i, a) => !i || i === a.length - 1).map(w => [...w][0]).join("").toUpperCase())}</span>`;
  // Pages that wait for data show their frame first and ignore a late answer if the shopper has moved on.
  async function fill(get, draw, box = "#ab") { const el = $(box); try { const d = await get(); if (el.isConnected) draw(d, el); } catch (e) { if (!el.isConnected) return; if (e?.code === "sign_in") { await A.signOut(); return go("sign-in"); } el.innerHTML = `<div class="box"><p>${esc(say(e))}</p><button class="btn" data-again>Try again</button></div>`; $("[data-again]", el).onclick = () => { el.innerHTML = wait; fill(get, draw, box); }; } }
  const wait = `<p class="small" role="status">Loading…</p>`;
  const noOrders = `<div class="empty"><p>You haven’t ordered anything yet.</p><a class="btn" href="shop/">Start shopping</a></div>`;

  const account = () => {
    const p = A.profile || {}; page(`${head(`Hello${p.full_name ? `, ${esc(p.full_name.split(" ")[0])}` : ""}`, "account")}${mode}<div class="over"><div><h2 class="sub">Latest order</h2><div id="ab">${wait}</div></div><div class="box"><h2 class="sub">Delivery address</h2>${p.street ? `<p>${[p.full_name, p.street, `${p.zip} ${p.city}`, p.country, p.phone].filter(Boolean).map(esc).join("<br>")}</p>` : `<p>Save an address to check out faster.</p>`}<a href="#my-details">${p.street ? "Change" : "Add address"}</a></div></div>`);
    fill(A.orders, (l, el) => { el.innerHTML = l.length ? `${orderRow(l[0])}<p class="more"><a href="#order-${esc(l[0].number)}">Track this order</a>${l.length > 1 ? `<a href="#orders">All ${l.length} orders</a>` : ""}</p>` : noOrders; });
  };
  const orders = () => { page(`${head("Your orders", "orders")}<div id="ab">${wait}</div>`); fill(A.orders, (l, el) => { el.innerHTML = l.length ? `<div class="olist">${l.map(orderRow).join("")}</div>` : noOrders; }); };

  const steps = o => {
    const at = s => o.events.findLast(e => e.status === s)?.at, i = FLOW.indexOf(o.status);
    if (o.status === "cancelled") return `<ol class="steps"><li class="done"><b>${NAMES.received}</b><span>${day(at("received"), 1)}</span></li><li class="done now"><b>Cancelled</b><span>${day(at("cancelled"), 1)}</span></li></ol>`;
    return `<ol class="steps">${FLOW.map((s, k) => `<li class="${k <= i ? "done" : ""} ${k === i ? "now" : ""}" ${k === i ? `aria-current="step"` : ""}><b>${NAMES[s]}</b><span>${k <= i && at(s) ? day(at(s), 1) : k > i ? "To come" : ""}</span></li>`).join("")}</ol>`;
  };
  const canWithdraw = o => !o.withdrawn_at && ["shipped", "delivered", "packed", "confirmed"].includes(o.status) && (!o.delivered_at || Date.now() - new Date(o.delivered_at) < 15 * 864e5);
  const orderHtml = (o, mine) => `<div class="onum"><p>${badge(o)}</p><p>Placed on ${day(o.created_at)}</p></div>
<div class="prod order2"><div><h2 class="sub">Tracking</h2>${o.withdrawn_at ? `<p class="box">Your withdrawal was received on ${day(o.withdrawn_at, 1)}.</p>` : ""}${steps(o)}
${o.tracking_number ? `<p class="box">${esc(o.carrier || "Carrier")}: <b>${esc(o.tracking_number)}</b>${/^https:\/\//.test(o.tracking_url) ? `<br><a href="${esc(o.tracking_url)}" target="_blank" rel="noopener noreferrer">Follow the parcel</a>` : ""}</p>` : ""}
${!A.live && FLOW.indexOf(o.status) > -1 && o.status !== "delivered" ? `<p class="box small">Preview only: see what the customer sees next. <button class="link" data-next>Move to the next step</button></p>` : ""}</div>
<div><h2 class="sub">Items</h2>${o.items.map(i => { const p = bySku(i.sku), t = `<h3>${esc(i.name)}</h3>`; return `<div class="line"><div class="pic">${thumb(i)}</div><div>${p ? `<a href="${L(`item-${p.slug}`)}">${t}</a>` : t}<p class="small">${i.size ? `Size ${esc(i.size)}, ` : ""}quantity ${i.qty}</p>${mine && p && o.status === "delivered" ? `<a class="small" href="${L(`item-${p.slug}`)}" data-rev aria-label="Review ${esc(i.name)}">Write a review</a>` : ""}</div><b>${cents(i.qty * i.price_cents)}</b></div>`; }).join("")}
<div class="sum"><p><span>Items</span><span>${cents(o.items_cents)}</span></p><p><span>${o.ship_method === "express" ? "Express" : "Standard"} delivery</span><span>${o.ship_cents ? cents(o.ship_cents) : "Free"}</span></p><p class="tot"><span>Total</span><span>${cents(o.total_cents)}</span></p></div><p class="small">${o.paid ? "Paid" : "No payment has been taken."}</p>
${mine ? `<h2 class="sub">Delivery to</h2><p>${[o.full_name, o.street, `${o.zip} ${o.city}`, o.country, o.phone].filter(Boolean).map(esc).join("<br>")}</p><div class="acts"><button class="btn" data-again>Buy again</button>${o.status === "received" ? `<button class="btn alt" data-cancel>Cancel order</button>` : ""}${canWithdraw(o) ? `<a class="btn alt" href="#withdraw" data-wd>Withdraw from contract</a>` : ""}</div><p class="small"><a href="help/">Need help with this order?</a></p>` : ""}</div></div>`;
  function wire(o, el, again) {
    const on = (s, f) => { const b = $(s, el); if (b) b.onclick = f; };
    on("[data-next]", async () => { await A.next(o.number); again(); });
    on("[data-wd]", () => { S.withdrawFor = { order: o.number, email: o.email, name: o.full_name }; });
    $$("[data-rev]", el).forEach(a => a.onclick = () => { toReviews = true; });
    on("[data-again]", () => { const n = o.items.filter(i => { const p = bySku(i.sku); return p && p.price != null && (!p.sizes || p.sizes.includes(i.size)); }); n.forEach(i => S.add(i.sku, i.qty, i.size, true)); n.length ? S.openBag() : toast("These items are no longer available"); });
    on("[data-cancel]", e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Yes, cancel this order"; return; } b.disabled = true; A.cancel(o.number).then(() => { toast("Order cancelled"); again(); }, x => { toast(say(x)); again(); }); });
  }
  const order = n => { page(`<nav class="crumb" aria-label="Breadcrumb"><a href="#orders">Your orders</a></nav><h1>Order ${esc(n)}</h1><div id="ab">${wait}</div>`); fill(A.orders, (l, el) => { const o = l.find(x => x.number === n); if (!o) { el.innerHTML = `<div class="empty"><p>This order isn’t in your account.</p><a class="btn" href="#track">Track it with your email</a></div>`; return; } el.innerHTML = orderHtml(o, true); wire(o, el, () => order(n)); }); };
  const track = () => {
    const d = S.trackFor || {}; S.trackFor = null;
    page(`<h1>Track an order</h1><p>Use your order number and the email address used at checkout. Your order number starts with DD and is on your order confirmation.</p><p>We show whether the order was received, confirmed, packed, sent or delivered. When the parcel has been sent, we also show the carrier and tracking number when available.</p><form id="af">${field("order", "Order number", "text", "off", d.order)}${field("email", "Email used for the order", "email", "email", d.email)}<button class="btn">Track order</button></form>${A.user ? "" : `<p class="alt">Have an account? <a href="#sign-in">Sign in</a> to see all your orders.</p>`}<p class="small">Never send your password or full payment-card details by email. If you cannot find the order number or the status has not changed after delivery, contact <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a>.</p>`, "narrow");
    const run = async v => { const o = await A.track(v.order, v.email); page(`<nav class="crumb" aria-label="Breadcrumb"><a href="#track">Track another order</a></nav><h1>Order ${esc(o.number)}</h1><div id="ab">${orderHtml(o, false)}</div>`); wire(o, $("#ab"), () => run(v)); focusTitle(); scrollTo(0, 0); };
    form("#af", run);
  };

  // Crops to a small square in the browser. Redrawing also drops hidden data such as where the photo was taken.
  async function shrink(f) {
    const url = URL.createObjectURL(f), im = new Image();
    try {
      im.src = url; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w, h), c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 320;
      x.fillStyle = "#fff"; x.fillRect(0, 0, 320, 320); x.imageSmoothingQuality = "high"; x.drawImage(im, (w - s) / 2, (h - s) * 0.3, s, s, 0, 0, 320, 320);
      return c.toDataURL("image/jpeg", 0.85);
    } catch { throw { code: "photo" }; } finally { URL.revokeObjectURL(url); }
  }
  const details = () => {
    const p = A.profile || {}; page(`${head("My details", "my-details")}<div class="over"><div><h2 class="sub">Profile photo</h2><div class="photo"><div class="face" id="face">${face(p)}</div><div><button class="btn alt" id="pick">${p.photo ? "Change photo" : "Upload photo"}</button><button class="link" id="unpick" ${p.photo ? "" : "hidden"}>Remove photo</button><p class="small">Only you and the shop can see it.</p><p class="err" id="phErr" role="alert" hidden></p></div><input type="file" id="file" accept="image/jpeg,image/png,image/webp" hidden></div>
<form id="af"><h2 class="sub">Personal details</h2>${field("full_name", "Full name", "text", "name", p.full_name)}${field("phone", "Phone number", "tel", "tel", p.phone, 1)}${field("street", "Street and number", "text", "address-line1", p.street, 1)}<div class="two">${field("zip", "Postcode", "text", "postal-code", p.zip, 1)}${field("city", "City", "text", "address-level2", p.city, 1)}</div>${field("country", "Country", "text", "country-name", p.country || "Austria", 1)}<button class="btn">Save changes</button></form></div>
<div><div class="box"><h2 class="sub">Sign-in</h2><p>Email: <b class="mail">${esc(A.user.email)}</b></p>${A.user.google ? `<p class="small">You can sign in with Google.${A.user.password ? "" : " To sign in with your email as well, set a password."}</p>` : ""}<form id="pf">${field("password", "New password", "password", "new-password")}<button class="btn alt">${A.user.google && !A.user.password ? "Set a password" : "Change password"}</button></form></div><div class="box danger"><h2 class="sub">Delete account</h2><p class="small">This removes your login, photo, phone number, address, saved items and reviews. Past orders are kept only as long as the law requires.</p><button class="btn alt" data-del>Delete my account</button></div></div></div>`);
    form("#af", async d => { for (const k in d) d[k] = d[k].trim(); await A.saveProfile(d); if (!A.profile.photo) $("#face").innerHTML = face(A.profile); toast("Your details are saved"); });
    const pick = $("#pick"), un = $("#unpick"), file = $("#file"), pe = $("#phErr");
    const setPhoto = async get => { pick.disabled = un.disabled = true; pe.hidden = true; try { const photo = await get(); await A.saveProfile({ photo }); S.drawUser(); $("#face").innerHTML = face(A.profile); pick.textContent = photo ? "Change photo" : "Upload photo"; un.hidden = !photo; toast(photo ? "Your photo is saved" : "Your photo is removed"); } catch (x) { pe.textContent = say(x); pe.hidden = false; } finally { pick.disabled = un.disabled = false; pick.focus(); } };
    pick.onclick = () => file.click(); un.onclick = () => setPhoto(async () => "");
    file.onchange = () => { const f = file.files[0]; file.value = ""; if (f) setPhoto(() => shrink(f)); };
    const pf = form("#pf", async d => { await A.setPassword(d.password); pf.reset(); toast(A.live ? "Password changed" : "In the live shop, your password is now changed"); });
    $("[data-del]").onclick = async e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Yes, delete it for good"; return; } b.disabled = true; try { await A.remove(); S.signedOut(); go("home"); toast("Your account has been deleted"); } catch (x) { b.disabled = false; toast(say(x)); } };
  };

  /* reviews: only from customers whose order was delivered */
  let toReviews = false;
  const reviews = p => fill(() => A.reviews(p.sku), (d, el) => {
    const me = d.list.find(r => r.mine), n = d.list.length, avg = n ? d.list.reduce((s, r) => s + r.rating, 0) / n : 0;
    const write = d.can ? `<form id="rf"><h3>${me ? "Change your review" : n ? "Write a review" : "Be the first to review this"}</h3><fieldset class="pick"><legend>Your rating</legend>${[5, 4, 3, 2, 1].map(i => `<input class="sr" type="radio" name="rating" id="r${i}" value="${i}" ${me?.rating === i ? "checked" : ""}><label for="r${i}"><span class="sr">${i} star${i === 1 ? "" : "s"}</span><span aria-hidden="true">★</span></label>`).join("")}</fieldset><div class="field"><label for="rb">Your review <small>(optional)</small></label><textarea id="rb" name="body" rows="4" maxlength="1000">${esc(me?.body || "")}</textarea></div><p class="small">Shown with your first name and the first letter of your last name.</p><button class="btn">${me ? "Save review" : "Post review"}</button></form>` : "";
    const note = `<p class="small">Every review comes from a customer who received this item from us.</p>`;
    el.innerHTML = n ? `<div class="rgrid"><div class="score"><div class="big"><b>${avg.toFixed(1)}</b><div>${S.stars(avg)}<span class="small">${n} review${n === 1 ? "" : "s"}</span></div></div><ul class="bars">${[5, 4, 3, 2, 1].map(i => { const c = d.list.filter(r => r.rating === i).length; return `<li><span>${i} star${i === 1 ? "" : "s"}</span><i style="--w:${100 * c / n}%"></i><span>${c}</span></li>`; }).join("")}</ul>${note}</div>
<div>${write}<div class="rvs">${d.list.map(r => `<article class="rv"><header>${S.stars(r.rating)}<b>${esc(r.name)}</b><span class="small">${day(r.at)}</span></header>${r.body ? `<p>${esc(r.body)}</p>` : ""}${r.mine ? `<p class="small"><button class="link" data-drop>Delete my review</button></p>` : ""}</article>`).join("")}</div></div></div>`
      : write || `<div class="none"><span class="stars" aria-hidden="true" style="--r:0">★★★★★</span><h3>No reviews yet</h3><p>Bought this item? Once it’s delivered, you can review it from your order.</p><a class="btn alt" href="#orders">Go to your orders</a></div>`;
    const again = () => { S.loadStats(); return reviews(p); };
    if (d.can) form("#rf", async v => { if (!v.rating) throw { code: "stars" }; await A.saveReview(p.sku, +v.rating, v.body.trim()); toast("Thank you for your review"); again(); });
    const b = $("[data-drop]", el); if (b) b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Yes, delete it"; return; } b.disabled = true; try { await A.dropReview(p.sku); toast("Your review is deleted"); again(); } catch (x) { b.disabled = false; toast(say(x)); } };
    if (toReviews) { toReviews = false; setTimeout(() => $("#reviews")?.scrollIntoView(), 550); }
  }, "#rv");

  document.addEventListener("click", async e => {
    const t = e.target.closest("[data-peek],[data-signout],[data-resend]"); if (!t) return;
    if ("peek" in t.dataset) { const i = t.previousElementSibling, on = i.type === "password"; i.type = on ? "text" : "password"; t.textContent = on ? "Hide" : "Show"; t.setAttribute("aria-pressed", on); t.setAttribute("aria-label", on ? "Hide password" : "Show password"); }
    else if ("signout" in t.dataset) { await A.signOut(); S.signedOut(); go("home"); toast("You’re logged out"); }
    else { try { await A.resend($("#a-email").value.trim()); toast("We’ve sent the link again"); } catch (x) { toast(say(x)); } }
  });

  const open = { "sign-in": signIn, register, forgot, "new-password": newPassword, "link-expired": expired, track }, mine = { account, orders, "my-details": details };
  return {
    say, SAY, reviews, fill, canWithdraw, ask: n => { next = n; },
    // Returns true when it has drawn the page.
    route(h) {
      const o = h.match(/^order-(DD-[2-9A-Z]{5}-[2-9A-Z]{5})$/)?.[1];
      if (A.user && ["sign-in", "register"].includes(h)) { setTimeout(() => go("account", true)); return true; }
      if (open[h]) { open[h](); return true; }
      if (mine[h] || o) { if (!A.user) { next = h; signIn(); } else o ? order(o) : mine[h](); return true; }
    }
  };
};
