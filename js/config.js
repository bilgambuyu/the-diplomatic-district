// Connects the shop to its customer accounts and orders. See supabase/SETUP.md.
// Both values are safe to publish. Never put the secret or "service_role" key here.
// While they are empty, the shop runs in preview mode: accounts and orders stay in one browser.
const SHOP_CONFIG = {
  supabaseUrl: "https://bmexlmqrjgwdapwpoqvf.supabase.co",
  supabaseKey: "sb_publishable_ES9eswt3mmqCljQR-jpWCQ_gP-OXTYO",
  // Card payment through Stripe Checkout. The secret key and the webhook secret
  // live only in Supabase Edge Function secrets, never here.
  paymentsEnabled: true,
  // Shown on the Help and support page. Use the shop's own address, not a private one.
  supportEmail: "support@thediplomaticdistrict.com",
  // Paste the full address of each page, for example "https://www.instagram.com/your-name".
  // Until then the icon shows, and tapping it says the page is coming soon.
  social: { instagram: "", facebook: "", x: "", linkedin: "" }
};
