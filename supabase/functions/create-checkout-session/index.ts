// Creates a Stripe Checkout Session for an order that place_order already saved.
// The browser sends only the order number. Prices and the total always come from
// the database, never from the browser. The Stripe secret key stays here.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function stripeForm(path: string, params: Record<string, string>, secret: string) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Stripe error ${res.status}`);
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const stripeSecret = Deno.env.get("STRIPE_SECRET_KEY") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  if (!stripeSecret || !serviceKey || !supabaseUrl) return json({ error: "payments_not_configured" }, 503);

  // The caller must be a signed-in customer, and the order must be theirs.
  const authHeader = req.headers.get("Authorization") || "";
  const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") || "", {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData } = await userClient.auth.getUser();
  const user = userData?.user;
  if (!user) return json({ error: "sign_in" }, 401);

  const body = await req.json().catch(() => ({}));
  const number = String(body?.order_number || "").trim().toUpperCase();
  const origin = String(body?.origin || "").trim();
  if (!/^DD-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(number)) return json({ error: "invalid" }, 400);
  if (!/^https?:\/\/[A-Za-z0-9.:-]+(\/[A-Za-z0-9._~/%:-]*)?$/.test(origin)) return json({ error: "invalid_origin" }, 400);

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: order, error } = await admin.rpc("checkout_order", { p_number: number });
  if (error || !order) return json({ error: "not_found" }, 404);
  if (order.user_id !== user.id) return json({ error: "not_found" }, 404);
  if (order.paid || order.payment_status === "paid") return json({ error: "already_paid" }, 409);
  if (order.status === "cancelled") return json({ error: "cancelled" }, 409);
  if (!Array.isArray(order.items) || !order.items.length || !(order.total_cents > 0)) {
    return json({ error: "invalid" }, 400);
  }

  // Reuse an open session for this order instead of making a second one.
  if (order.stripe_session_id) {
    try {
      const old = await (async () => {
        const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(order.stripe_session_id)}`, {
          headers: { Authorization: `Bearer ${stripeSecret}` },
        });
        return res.ok ? await res.json() : null;
      })();
      if (old?.status === "open" && old.amount_total === order.total_cents && old.url) {
        return json({ url: old.url, order_number: order.number });
      }
    } catch { /* fall through and create a fresh session */ }
  }

  const params: Record<string, string> = {
    mode: "payment",
    currency: "eur",
    customer_email: order.email,
    success_url: `${origin}/#payment-success-${order.number}`,
    cancel_url: `${origin}/#payment-cancelled-${order.number}`,
    "metadata[order_number]": order.number,
    "payment_intent_data[metadata][order_number]": order.number,
    "shipping_options[0][shipping_rate_data][type]": "fixed_amount",
    "shipping_options[0][shipping_rate_data][fixed_amount][amount]": String(Math.max(0, order.ship_cents)),
    "shipping_options[0][shipping_rate_data][fixed_amount][currency]": "eur",
    "shipping_options[0][shipping_rate_data][display_name]": order.ship_method === "express" ? "Express delivery" : "Standard delivery",
  };
  order.items.forEach((item: any, i: number) => {
    const label = [item.name, item.size ? `Size ${item.size}` : ""].filter(Boolean).join(" · ");
    params[`line_items[${i}][quantity]`] = String(item.qty);
    params[`line_items[${i}][price_data][currency]`] = "eur";
    params[`line_items[${i}][price_data][unit_amount]`] = String(item.price_cents);
    params[`line_items[${i}][price_data][product_data][name]`] = label.slice(0, 250);
  });

  let session: any;
  try {
    session = await stripeForm("checkout/sessions", params, stripeSecret);
  } catch (e) {
    return json({ error: "stripe_failed", detail: String((e as Error).message) }, 502);
  }
  if (!session?.id || !session?.url) return json({ error: "stripe_failed" }, 502);
  if (session.amount_total !== order.total_cents) return json({ error: "amount_mismatch" }, 502);

  const { error: saveError } = await admin.rpc("set_order_checkout", {
    p_number: order.number,
    p_session: session.id,
  });
  if (saveError) return json({ error: "save_failed" }, 500);

  return json({ url: session.url, order_number: order.number });
});
