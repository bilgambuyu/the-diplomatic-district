// Receives Stripe events. An order is marked paid only here, after Stripe's
// signature is verified and the amount matches the saved order total.
import { createClient } from "jsr:@supabase/supabase-js@2";

const enc = new TextEncoder();

async function verifySignature(payload: string, header: string | null, secret: string) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => {
    const i = p.indexOf("=");
    return i > -1 ? [p.slice(0, i).trim(), p.slice(i + 1).trim()] : ["", ""];
  }));
  const t = parts["t"], v1 = parts["v1"];
  if (!t || !v1) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(t));
  if (!Number.isFinite(age) || age > 300) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`${t}.${payload}`));
  const expected = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (expected.length !== v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ v1.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method_not_allowed", { status: 405 });
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  if (!secret || !serviceKey || !supabaseUrl) return new Response("webhook_not_configured", { status: 503 });

  const payload = await req.text();
  const ok = await verifySignature(payload, req.headers.get("stripe-signature"), secret);
  if (!ok) return new Response("invalid_signature", { status: 400 });

  let event: any;
  try { event = JSON.parse(payload); } catch { return new Response("invalid_json", { status: 400 }); }

  const admin = createClient(supabaseUrl, serviceKey);
  const obj = event?.data?.object || {};
  const sessionId = String(obj.id || "");

  try {
    if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") && sessionId) {
      if (obj.payment_status !== "paid") {
        // Not paid yet (for example a delayed payment method). Leave the order pending.
        return new Response("pending", { status: 200 });
      }
      const { error } = await admin.rpc("mark_order_paid", {
        p_session: sessionId,
        p_payment_intent: String(obj.payment_intent || ""),
        p_amount_cents: Number(obj.amount_total),
        p_currency: String(obj.currency || ""),
      });
      if (error) {
        // Amount problems must be visible, not silently acknowledged.
        if (String(error.message || "").includes("amount_mismatch")) {
          return new Response("amount_mismatch", { status: 400 });
        }
        throw error;
      }
    } else if (event.type === "checkout.session.expired" && sessionId) {
      await admin.rpc("mark_order_payment", { p_session: sessionId, p_status: "expired" });
    } else if (event.type === "checkout.session.async_payment_failed" && sessionId) {
      await admin.rpc("mark_order_payment", { p_session: sessionId, p_status: "failed" });
    }
  } catch (e) {
    return new Response(`handler_error: ${(e as Error).message}`, { status: 500 });
  }
  return new Response("ok", { status: 200 });
});
