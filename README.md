# Herbal skincare store

Next.js + Supabase + Paystack + Resend + Brevo. Design: "Option A – Classic Herbal".

## Run it locally

```bash
npm install
cp .env.example .env.local     # then fill in the values
npm run dev                    # http://localhost:3000
```

## Setup order (do these once)

1. **Supabase**: create a project. Open SQL Editor, paste `supabase/migrations/0001_schema.sql`, Run.
   Then Storage > New bucket > `product-images` (public) and run the commented storage policies at the bottom of the file.
2. **Copy keys** from Supabase > Project Settings > API into `.env.local`.
3. **Make yourself the admin**: sign up on the site once, then in the SQL Editor run
   `insert into admins (user_id, role) select id, 'owner' from auth.users where email = 'client@email.com';`
4. **Paystack**: copy the TEST public and secret keys into `.env.local`.
5. **Resend / Brevo**: add the keys once the client's domain is verified.

## Build roadmap

- [x] Step 0: project scaffold, theme, layout, Supabase clients
- [x] Step 1: database schema with Row Level Security
- [ ] Step 2: admin login, products, categories, stock (inventory page)
- [ ] Step 3: storefront: shop, search, filters, product page, cart
- [ ] Step 4: checkout + Paystack (server-initialised, webhook-verified)
- [ ] Step 5: order emails via Resend (confirmed, shipped, delivered)
- [ ] Step 6: abandoned-cart reminder job
- [ ] Step 7: newsletter signup synced to Brevo
- [ ] Step 8: testing in Paystack test mode, then launch

## Rules this project follows

- Money is stored in **kobo** (1 naira = 100 kobo). Convert only when displaying.
- Orders are created and marked paid **only on the server**, after the Paystack webhook signature is verified. Never trust the browser redirect.
- `SUPABASE_SERVICE_ROLE_KEY` is server-only. Never import `createServiceClient` into a client component.
- Stock changes go through the `adjust_stock()` database function so every change is logged.
- Real keys live in `.env.local` / hosting dashboard, never in git.
