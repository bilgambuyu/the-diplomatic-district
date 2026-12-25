# Turn on real customer accounts

Until this is done the shop runs in preview mode: accounts and orders stay in one browser and nobody else sees them.

You need a free account at https://supabase.com. It takes about 20 minutes.

1. **Create a project.** Choose an EU region (Frankfurt, for example), because you will hold customers' names and addresses. Keep the database password private.
2. **Create the tables.** Open SQL Editor, paste all of `supabase/schema.sql`, press Run. Then do the same with `supabase/products.sql`.
3. **Set the web address.** Under Authentication, URL Configuration, put the shop's address in Site URL and add the same address to Redirect URLs.
4. **Keep email confirmation on.** Under Authentication, in the Email sign-in settings, leave "Confirm email" on. Customers must confirm it before they can sign in and order. Set the minimum password length to 10.
5. **Connect an email sender.** Supabase's built-in sender is only for trying things out. Before opening, add your own SMTP sender in the Authentication email settings.
6. **Connect the shop.** Copy the project URL and the *publishable* (or *anon*) key into `js/config.js`. That key is meant to be public. **Never** use the secret or `service_role` key: it opens every customer's data.
7. **Try it.** Register, confirm the email, place an order, find it under Your orders, then sign out and track it.

## Handling orders

Open Table Editor, `orders`. Change `status` to `confirmed`, `packed`, `shipped`, `delivered` or `cancelled`; the customer sees the new step and its date. Fill in `carrier`, `tracking_number` and `tracking_url` (must start with https) when you ship. Withdrawals customers send arrive in the same database.

## Reviews

Customers can review an item once its order is `delivered`. Everything shows straight away, good or bad. To take down abuse, set `hidden` to true in Table Editor, `reviews`. "Ordered" figures count different customers with a confirmed order. Never type in reviews or figures yourself: fake reviews are banned in the EU.

## Changing prices or products

Edit `js/products.js`, run `node tools/products-sql.mjs`, then run the new `supabase/products.sql` in the SQL Editor. The database's price is the one that counts.

## Not included yet

Online payment, order emails, and an admin screen. Do not take real orders before payment, legal pages, prices and sizes are final.
