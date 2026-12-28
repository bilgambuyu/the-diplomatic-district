// Help & support, questions and answers, and cancelling an order.
function helpPages(S, pages) {
  const { $, esc, eur, view, toast, go } = S, A = Accounts, mail = SHOP_CONFIG.supportEmail || "", D = SAMPLE_DELIVERY, paying = A.live && SHOP_CONFIG.paymentsEnabled;
  const page = h => { view.innerHTML = `<section class="sec"><div class="wrap prose">${h}</div></section>`; };

  const faq = () => page(`<h1>Frequently asked questions</h1>${[
    ["Ordering", [
      ["Do I need an account to order?", `Yes. It keeps your orders, address and tracking in one place. <a href="#register">Create an account</a>.`],
      ["How do I know my order went through?", `You see your order number straight away, and the order appears under <a href="#orders">Your orders</a>.`],
      ["Can I change an order?", `Not directly. Until we confirm it, you can <a href="#cancel-order">cancel it</a> and order again.`],
      ["Can I order without an account?", `An account is required to place an order. You can still <a href="#track">track an order</a> with its number and the email used at checkout.`]]],
    ["Payment", [
      ["How do I pay?", paying ? "By card on Stripe’s secure payment page. The shop does not see or store your full card number." : "Payment is currently unavailable. Please try again later."]]],
    ["Delivery", [
      ["What does delivery cost?", `Delivery across Austria normally takes 7–10 days. Standard delivery is ${eur(D.standard)}, free in Vienna and free from ${eur(D.freeFrom)} elsewhere. Express is ${eur(D.express)}.`],
      ["Where is my order?", `Open it under <a href="#orders">Your orders</a>, or <a href="#track">track it</a> with your order number and email. Tracking details appear there once we’ve added them.`],
      ["Where do you deliver?", "We deliver across Austria. Standard delivery in Vienna is free. A tracked parcel service is selected for the destination."]]],
    ["Cancelling and returns", [
      ["Can I cancel my order?", `Yes, online, until we confirm it. <a href="#cancel-order">Cancel an order</a>.`],
      ["What if I change my mind later?", `In the EU, you can withdraw until 14 days after delivery, without giving a reason. <a href="#withdraw">Withdraw from a contract</a>.`],
      ["When do I get my money back?", "We refund the returned goods and the cheapest standard delivery option. We may wait until the items, or proof that you sent them, have reached us."],
      ["Who pays return postage?", "You pay the direct return cost unless the goods are faulty or incorrect, or we have agreed otherwise."],
      ["Can I swap for another size?", "Withdraw from the order, then order the size you need."]]],
    ["Sizes", [
      ["How do I find my size?", `Open a suit, shirt or pair of shoes and choose “Find my size”. It uses general EU sizes, so a piece can fit slightly differently.`],
      ["What should I wear to an event?", `Our <a href="dress-codes/">dress code guide</a> explains each one.`]]],
    ["Your account", [
      ["I forgot my password", `<a href="#forgot">Ask for a new one</a> with the email you registered.`],
      ["How do I change my details or delete my account?", `Both are under <a href="#my-details">My details</a>.`],
      ["Who can write reviews?", "Only customers who received the item from us."]]]
  ].map(([t, q]) => `<h2>${t}</h2><div class="faq">${q.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join("")}</div>`).join("")}<p>Didn’t find your answer? <a href="help/">Go to help and support</a>.</p>`);

  const help = () => page(`<h1>Help and support</h1><p>Choose a topic or contact the team. For order questions, include your order number.</p><ul class="hlist">${[
    ["track", "Track an order", "See where it is now"], ["cancel-order", "Cancel an order", "Before we confirm it"], ["withdraw", "Withdraw from a contract", "Up to 14 days after delivery"],
    ["delivery", "Delivery and returns", "Prices and how returns work"], ["dress-codes", "Dress codes", "What to wear to each event"], [A.user ? "my-details" : "sign-in", A.user ? "Your details" : "Sign in or register", A.user ? "Address, phone, password" : "Manage orders and your account"], [A.user ? "faq" : "faq", "FAQ", "Ordering, payment, sizes"]
  ].map(([h, t, s]) => `<li><a href="${L(h)}"><b>${t}</b><span>${s}</span></a></li>`).join("")}</ul>
<h2>Contact us</h2><p>Write to <a href="mailto:${esc(mail)}">${esc(mail)}</a> or call <a href="tel:+4368864697117">+43 688 6469 7117</a>. If it’s about an order, please include your order number.</p><p class="small">Never send your password or full payment-card details by email.</p>`);

  // Lists the customer's own orders, each with the option that still applies to it.
  const cancel = () => {
    const after = `<h2>Already confirmed?</h2><p>Then you can withdraw instead, until 14 days after delivery and without giving a reason. <a href="#withdraw">Withdraw from a contract</a>.</p><h2>What happens after cancellation?</h2><p>If you have paid, we refund the payment using the original payment method. If the order has not been paid, no payment is taken. If you need help, contact <a href="mailto:support@thediplomaticdistrict.com">support@thediplomaticdistrict.com</a>.</p>`, top = `<h1>Cancel an order</h1><p>You can cancel online while the order status is “received”. Cancellation is no longer available online after we confirm the order.</p>`;
    if (!A.user) { page(`${top}<div class="box"><p>Sign in to see your orders and cancel.</p><button class="btn" id="cin">Sign in</button></div>${after}`); $("#cin").onclick = () => { pages.ask("cancel-order"); go("sign-in"); }; return; }
    page(`${top}<div id="ab"><p role="status">Loading…</p></div>${after}`);
    pages.fill(A.orders, (l, el) => {
      const open = l.filter(o => o.status === "received" && !o.withdrawn_at), late = l.filter(pages.canWithdraw), line = (o, b) => `<li><div><a href="#order-${esc(o.number)}"><b class="mail">${esc(o.number)}</b></a><span>${o.items.map(i => esc(i.name)).join(", ")}</span><span>${eur(o.total_cents / 100)}</span></div>${b}</li>`;
      el.innerHTML = `${open.length ? `<ul class="clist">${open.map(o => line(o, `<button class="btn alt" data-cx="${esc(o.number)}" aria-label="Cancel order ${esc(o.number)}">Cancel order</button>`)).join("")}</ul>` : `<p class="box">You have no orders that can be cancelled.</p>`}${late.length ? `<h2>Orders you can withdraw from</h2><ul class="clist">${late.map(o => line(o, `<a class="btn alt" href="#withdraw" data-wx="${esc(o.number)}" aria-label="Withdraw from order ${esc(o.number)}">Withdraw</a>`)).join("")}</ul>` : ""}`;
      el.onclick = async e => {
        const w = e.target.closest("[data-wx]"), b = e.target.closest("[data-cx]");
        if (w) { const o = l.find(x => x.number === w.dataset.wx); S.withdrawFor = { order: o.number, email: o.email, name: o.full_name }; }
        if (!b || b.disabled) return;
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Yes, cancel it"; b.removeAttribute("aria-label"); return; }
        const o = l.find(x => x.number === b.dataset.cx); b.disabled = true;
        try { await A.cancel(o.number); toast(o.paid ? "Order cancelled. We’ll refund your payment." : "Order cancelled"); } catch (x) { toast(pages.say(x)); }
        if (Routes.read(location) === "cancel-order") { cancel(); S.focusTitle(); }
      };
    });
  };
  return { help, faq, "cancel-order": cancel };
}
