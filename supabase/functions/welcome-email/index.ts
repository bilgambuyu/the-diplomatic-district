// Sends one welcome email to a customer whose email address is confirmed.
// The shop calls this after sign-in. The address comes from the signed-in account,
// never from the browser, so nobody can use it to write to other people.
// It also tells support@ about orders. The database asks with an order number only;
// each notice goes out once and only to support@. See supabase/orders-email.sql.
// Secret needed: RESEND_API_KEY. Optional: MAIL_FROM.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SHOP = "https://thediplomaticdistrict.com", SUPPORT = "support@thediplomaticdistrict.com";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Only a plain first name goes into the email: no links, no code.
const firstName = (full: string) => {
  const n = full.trim().split(/\s+/)[0] || "";
  return /^[\p{L}\p{M}'’-]{1,40}$/u.test(n) ? n.replace(/'/g, "’") : "";
};

const list: [string, string][] = [
  ["Follow your orders", "See each step, from confirmed to delivered."],
  ["Check out faster", "Save your delivery address once."],
  ["Keep your favourites", "Save items and find them on any device."],
];

export function letter(full: string) {
  const name = firstName(full), hi = name ? `Welcome, ${name}` : "Welcome";
  const font = "font-family:Figtree,Helvetica,Arial,sans-serif", head = "font-family:Poppins,Helvetica,Arial,sans-serif";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${hi}</title></head>
<body style="margin:0;padding:0;background:#eef1f8">
<div style="display:none;max-height:0;overflow:hidden">Your account is ready.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f8"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#12204A;padding:28px 32px"><img src="${SHOP}/img/email-logo.png" width="230" alt="The Diplomatic District" style="display:block;border:0;width:230px;max-width:100%;height:auto;color:#ffffff;${head};font-size:18px"></td></tr>
<tr><td style="padding:36px 32px 8px;${font};color:#12204A;font-size:17px;line-height:1.55">
<h1 style="margin:0 0 14px;${head};font-size:30px;line-height:1.2;color:#12204A">${hi}</h1>
<p style="margin:0 0 22px">Your account at The Diplomatic District is ready. Thank you for registering.</p>
<p style="margin:0 0 10px;font-weight:bold">With your account you can:</p>
${list.map(([t, d]) => `<p style="margin:0 0 14px;padding-left:14px;border-left:3px solid #E9B24A"><b>${t}</b><br><span style="color:#4a5470">${d}</span></p>`).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0"><tr><td style="background:#E9B24A;border-radius:8px"><a href="${SHOP}/#account" style="display:inline-block;padding:14px 26px;${font};font-size:17px;font-weight:bold;color:#0c1430;text-decoration:none">Open your account</a></td></tr></table>
<p style="margin:0 0 22px">Questions? Reply to this email and our team will help.</p>
<p style="margin:0 0 28px">The Diplomatic District</p>
</td></tr>
<tr><td style="padding:20px 32px 28px;border-top:1px solid #dfe3ee;${font};font-size:13px;line-height:1.5;color:#4a5470">You get this email because an account was created with this address. If that wasn’t you, write to <a href="mailto:${SUPPORT}" style="color:#12204A">${SUPPORT}</a> and we will remove it.<br><br>The Diplomatic District, Vienna, Austria<br><a href="${SHOP}/#imprint" style="color:#12204A">Imprint</a> &nbsp; <a href="${SHOP}/#privacy" style="color:#12204A">Privacy</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = `${hi}

Your account at The Diplomatic District is ready. Thank you for registering.

With your account you can:
${list.map(([t, d]) => `- ${t}: ${d}`).join("\n")}

Open your account: ${SHOP}/#account

Questions? Reply to this email and our team will help.

The Diplomatic District

You get this email because an account was created with this address. If that wasn't you, write to ${SUPPORT} and we will remove it.
Imprint: ${SHOP}/#imprint
Privacy: ${SHOP}/#privacy`;
  return { subject: `${hi}: your account is ready`, html, text };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const asked = await req.json().catch(() => null);
  if (asked?.order) return await orderNotice(String(asked.order));

  const key = Deno.env.get("RESEND_API_KEY") || "", url = Deno.env.get("SUPABASE_URL") || "", service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!key || !url || !service) return json({ error: "email_not_configured" }, 503);

  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") || "", { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
  const { data } = await asUser.auth.getUser();
  const user = data?.user;
  if (!user) return json({ error: "sign_in" }, 401);
  if (!user.email || !user.email_confirmed_at) return json({ error: "unconfirmed" }, 409);

  const admin = createClient(url, service);
  const { data: first, error } = await admin.rpc("claim_welcome", { p_user: user.id });
  if (error) return json({ error: "failed" }, 500);
  if (!first) return json({ sent: false });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `welcome-${user.id}` },
      body: JSON.stringify({ from: Deno.env.get("MAIL_FROM") || `The Diplomatic District <${SUPPORT}>`, to: [user.email], reply_to: SUPPORT, ...letter(String(first.full_name || "")) }),
    });
    if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`);
  } catch (e) {
    console.error("welcome email not sent:", (e as Error).message);
    await admin.rpc("release_welcome", { p_user: user.id });
    return json({ error: "not_sent" }, 502);
  }
  return json({ sent: true });
});

async function orderNotice(number: string) {
  const key = Deno.env.get("RESEND_API_KEY") || "", url = Deno.env.get("SUPABASE_URL") || "", service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!key || !url || !service) return json({ error: "email_not_configured" }, 503);
  if (!/^DD-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(number)) return json({ error: "invalid" }, 400);
  const admin = createClient(url, service);
  const { data: due, error } = await admin.rpc("claim_order_email", { p_number: number });
  if (error) return json({ error: "failed" }, 500);
  if (!due) return json({ sent: false });
  const mail = { from: `The Diplomatic District <${SUPPORT}>`, to: [SUPPORT], reply_to: due.order.email, ...orderLetter(due.kind, due.order) };
  const res = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `order-${due.kind}-${number}` }, body: JSON.stringify(mail) }).catch(() => null);
  if (res?.ok) return json({ sent: true });
  console.error("order email not sent:", res ? `${res.status} ${(await res.text()).slice(0, 300)}` : "no connection");
  await admin.rpc("release_order_email", { p_number: number, p_kind: due.kind });
  return json({ error: "not_sent" }, 502);
}

export function orderLetter(kind: string, o: any) {
  const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), eur = (c: number) => `€${(c / 100).toFixed(2)}`;
  const paid = kind === "paid", title = paid ? "Order paid" : "New order", link = `${SHOP}/#admin-order-${o.number}`;
  const state = paid ? "Paid by card. You can prepare it." : "Not paid yet. Wait for the “Order paid” email before you send anything.";
  const items = o.items.map((i: any) => `${i.qty} × ${i.name}${i.size ? `, size ${i.size}` : ""} (${i.sku}): ${eur(i.qty * i.price_cents)}`);
  const rows = [...items, `Delivery, ${o.ship_method}: ${eur(o.ship_cents)}`, `Total: ${eur(o.total_cents)}`];
  const who = [o.full_name, o.email, `${o.city}, ${o.country}`];
  const p = (t: string) => `<p style="margin:0 0 8px">${t}</p>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body style="margin:0;padding:24px;background:#eef1f8;font-family:Figtree,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#12204A"><div style="max-width:560px;margin:0 auto;padding:28px 32px;background:#ffffff;border-top:6px solid ${paid ? "#E9B24A" : "#12204A"};border-radius:12px"><h1 style="margin:0 0 6px;font-family:Poppins,Helvetica,Arial,sans-serif;font-size:26px">${title}</h1><p style="margin:0 0 20px">${esc(o.number)}<br><b>${state}</b></p>${rows.map((r) => p(esc(r))).join("")}<p style="margin:20px 0 8px"><b>Customer</b></p>${who.map((w) => p(esc(w))).join("")}<p style="margin:24px 0 0"><a href="${link}" style="display:inline-block;padding:14px 26px;background:#E9B24A;border-radius:8px;color:#0c1430;font-weight:bold;text-decoration:none">Open the order</a></p></div></body></html>`;
  const text = [title, o.number, state, "", ...rows, "", "Customer", ...who, "", `Open the order: ${link}`].join("\n");
  return { subject: `${title} ${o.number}, ${eur(o.total_cents)}`, html, text };
}
