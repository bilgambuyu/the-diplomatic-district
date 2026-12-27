# Turn on real customer accounts

Until this is done the shop runs in preview mode: accounts and orders stay in one browser and nobody else sees them.

You need a free account at https://supabase.com. It takes about 20 minutes.

1. **Create a project.** Choose an EU region (Frankfurt, for example), because you will hold customers' names and addresses. Keep the database password private.
2. **Create the tables.** Open SQL Editor, paste all of `supabase/schema.sql`, press Run. Then do the same with `supabase/admin.sql`, and last with `supabase/products.sql`. Keep this order.
3. **Set the web address.** Under Authentication, URL Configuration, put the shop's address in Site URL and add the same address to Redirect URLs.
4. **Keep email confirmation on.** Under Authentication, in the Email sign-in settings, leave "Confirm email" on. Customers must confirm it before they can sign in and order. Set the minimum password length to 10.
5. **Connect an email sender.** Supabase's built-in sender is only for trying things out. Before opening, add your own SMTP sender in the Authentication email settings.
6. **Connect the shop.** Copy the project URL and the *publishable* (or *anon*) key into `js/config.js`. That key is meant to be public. **Never** use the secret or `service_role` key: it opens every customer's data.
7. **Try it.** Register, confirm the email, place an order, find it under Your orders, then sign out and track it.

## Turn on "Continue with Google"

The button appears in the shop by itself once this is done. Until then it stays hidden.

1. **Open Google Auth Platform** at https://console.cloud.google.com/auth and create a project for the shop.
2. **Branding:** app name "The Diplomatic District", the support email, the home page and the privacy page. Under authorised domains, add `thediplomaticdistrict.com` and `bmexlmqrjgwdapwpoqvf.supabase.co`.
3. **Audience:** External. Then publish the app, otherwise only test users can sign in.
4. **Data access:** `openid`, `userinfo.email` and `userinfo.profile`. Nothing else is needed.
5. **Clients:** create one of type Web application.
   - Authorised JavaScript origins: `https://thediplomaticdistrict.com`, and the `www` address if it is used.
   - Authorised redirect URI: `https://bmexlmqrjgwdapwpoqvf.supabase.co/auth/v1/callback`
6. **Supabase:** Authentication, Sign In / Providers, Google. Switch it on, paste the client ID and client secret, save. The secret goes nowhere else, never into this repository.
7. **Supabase:** Authentication, URL Configuration. Site URL and Redirect URLs must hold the shop's address.

Someone who already registered with the same confirmed email gets the same account, with the same orders. That includes dashboard accounts, so protect their Google accounts with 2-step verification.

## Turn on the emails

Customers who register with an email address first get "Confirm your email" from Supabase. Everyone, Google customers included, then gets one welcome email the first time they are signed in.

1. **Email service.** Create an account at https://resend.com, add the domain `thediplomaticdistrict.com`, and copy the DNS records it shows to wherever the domain is managed. Add them; do not remove or change the existing ones. Wait for "Verified".
2. **Key.** In Resend, create an API key with sending access only. Treat it like a password.
3. **Confirmation email.** In Supabase, Authentication, SMTP settings, switch on custom SMTP: host `smtp.resend.com`, port `465`, user `resend`, password = the API key, sender `support@thediplomaticdistrict.com`, name `The Diplomatic District`. Without this, Supabase writes only to members of the project's own team.
4. **Its design.** Authentication, Email templates, Confirm sign up: subject `Confirm your email for The Diplomatic District`, body = all of `supabase/emails/confirm-signup.html`.
5. **Database.** Run `supabase/welcome.sql` in SQL Editor. Existing customers are marked as welcomed, so they get nothing.
6. **Welcome email.** Edge Functions, deploy a new function named exactly `welcome-email` with the contents of `supabase/functions/welcome-email/index.ts`. Switch off "Verify JWT": the function checks the customer itself.
7. **Secret.** Edge Functions, Secrets: add `RESEND_API_KEY`.

If an email cannot be sent, the shop tries again at the customer's next visit. The reason is in the function's logs.

## Emails about orders, to support@

Run `supabase/orders-email.sql` in SQL Editor once `welcome-email` is deployed. support@ then gets "New order" when an order is placed and "Order paid" when Stripe confirms the payment. Send goods only after the second one. An email that cannot be sent is tried again every 10 minutes for 14 days.

## Open the dashboard

1. Register in the shop with your own email and confirm it.
2. In SQL Editor, run this with your email in it:

       insert into public.admins select id from auth.users where email = 'you@example.org';

3. Reload the shop. "Shop dashboard" now appears in your account.

Use a long password that you use nowhere else: this account can see every customer. To remove someone's access, delete their row in Table Editor, `admins`. It stops working at once.

## Running the shop

- **Orders:** confirm, pack, send and deliver from the dashboard. The customer sees each step and its date.
- **Products:** once the shop is live, change products, prices, sizes and photos in the dashboard. The dashboard's version counts, not `js/products.js`.
- **Reviews:** customers can review an item once it is delivered. Hide insults or private information, never honest criticism. Never type in reviews or figures yourself: fake reviews are banned in the EU.
- **Withdrawals:** the dashboard shows the date by which each refund is due. Refund the money with your bank or payment provider, then mark it as settled.

## Not included yet

Order emails to customers. Do not take real orders before payment, legal pages, prices and sizes are final.
