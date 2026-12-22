# KadaPulse

**Local deals. Live savings.**

## 1. Project introduction

KadaPulse is a regional offers platform for supermarkets and hypermarkets. Stores publish daily deals, weekly offers and special day offers. Shoppers see what is live near them without an account. Stores can also turn their real offers into print-ready posters.

It has three parts:

| Portal | Who | Where |
| --- | --- | --- |
| Public site | Shoppers, no login | `/`, `/offers`, `/offers/[id]`, `/stores`, `/stores/[slug]` |
| Supermarket portal | Store teams | `/supermarket/...` |
| Admin portal | Platform team | `/admin/...` |

## 2. Features

**Shoppers**
- Live offers by area, with search and filters for type, category, store and date. Filters live in the URL.
- Location is requested only after pressing "Use my location". Otherwise there is a state, district, region and area selector, and a configurable default area. The choice is remembered on the device.
- An area without offers suggests the wider district instead of showing an empty page.
- Expired, upcoming, draft and suspended-store offers never appear.

**Supermarkets**
- Dashboard, offer create, edit, publish, unpublish and delete, with image upload.
- Poster generator: Daily Fresh, Weekly Blast and Festival Special, exported as PNG, JPEG or PDF at 2480 x 3508 pixels (A4 at 300 dpi) and kept in a poster library.
- Store profile: logo, contact details, description.

**Admins**
- Register stores, edit them, suspend and reactivate them, and manage their logins.
- Manage states, districts, regions and areas. Locations in use can't be deleted.
- Set the default area and the "expiring soon" window.

## 3. Technology stack

Next.js 16 (App Router), React 19, strict TypeScript, Tailwind CSS 4, shadcn-style components on Radix UI, Lucide, React Hook Form, Zod, Supabase (Postgres, Auth, Storage, row level security), html-to-image, jsPDF, Vitest, React Testing Library, Playwright. Designed for Vercel. There is no separate backend server.

## 4. Architecture

```
Browser ──> Next.js on Vercel ──> Supabase
              proxy.ts              Auth      sessions in cookies
              server components     Postgres  row level security
              server actions        Storage   object policies
```

| Path | Contents |
| --- | --- |
| `src/app` | Routes. `(public)` holds the shopper site. |
| `src/proxy.ts` | Refreshes the session and redirects signed-out visitors. A convenience, not the security boundary. |
| `src/lib/auth.ts` | `requireAdmin()` and `requireTenant()`, called by every private page and action |
| `src/actions` | Server actions. All input is parsed with Zod. |
| `src/lib/supabase` | One client per purpose: `server` (as the user), `browser`, `public` (anonymous), `service` (secret key) |
| `src/components/posters` | Templates, builder and export |
| `supabase/migrations` | Schema, security, public views, storage |
| `scripts/seed.ts` | Demo data |

Decisions worth knowing:
- **Public pages are rendered on each request**, so a suspension or price change shows on the next page load. This costs some speed compared with caching.
- **Offer dates are whole days in India time.** An offer runs from 00:00 on its first day to 23:59:59 on its last.
- **Expiry needs no scheduled job.** Queries compare dates with the current time.
- **Posters are drawn in the browser** from the same component as the preview. Prices are checked against the database again just before export.
- **Posters only accept published offers that haven't expired.** Upcoming offers are allowed, so posters can be printed ahead of time.

## 5. Database schema

`states` > `districts` > `regions` > `areas` > `stores` > `offers`

| Table | Purpose |
| --- | --- |
| `states`, `districts`, `regions`, `areas` | Location tree. Areas carry coordinates. |
| `stores` | Tenants: slug, type, area, contact details, `status`, `subscription_status` |
| `profiles` | One per login: `role` (`admin` or `tenant`) and `store_id` |
| `offers` | Prices, dates, type, category, publication status. `discount_percent` is calculated by Postgres. |
| `posters` | Template, format, wording and file path of each export |
| `poster_offers` | Offers shown on each poster |
| `app_settings` | One row: default area and "expiring soon" days |

Views `public_offers` and `public_stores` are all that anonymous visitors can read about stores and offers.

Constraints reject an offer price above the original price, an end before the start, and an image path outside the store's folder. Image columns are named `image_path`, `logo_path` and `file_path` because they hold storage paths, not URLs.

## 6. Authentication model

- Email and password through Supabase Auth, with sessions in cookies.
- **There is no public sign-up.** Admins create store logins.
- A new login always starts as a tenant without a store. Role information sent at sign-up is ignored, and nobody can change `role` or `store_id` through the API.
- Signing in leads to the matching portal. Opening the other portal redirects back.
- "Forgot your password?" emails a reset link.

## 7. Tenant isolation explanation

Isolation is enforced by Postgres, so it holds even if someone calls the Supabase API directly with their own session.

1. **The store comes from the login.** Policies compare `store_id` with `private.my_store_id()`, which reads the caller's profile. A `store_id` sent by the browser is never trusted.
2. **Suspension is part of every tenant write policy.** `private.my_active_store_id()` returns nothing for a suspended store, so writes fail at once, even in open sessions. Tenants can still read their own data. The store and its offers leave the public site at the same time.
3. **Tenants can't change controlled fields.** A trigger rejects changes to their store's name, address slug, type, area, subscription or status.
4. **Files follow the same rule.** Each store can write only to its own folder. Posters are private.
5. **Posters go through one function**, `create_poster`, which checks that every offer belongs to the caller's store.

The helper functions are `security definer` in a schema that the API doesn't expose, which avoids recursive policies. The two public views deliberately run with their owner's rights: they expose chosen columns of live offers and active stores, while the tables stay closed to visitors.

**The secret key is used in two places only:** the server code that lets an admin manage store logins, and the seed script. It is never sent to the browser. If it's missing, only login management stops working.

## 8. Environment variables

Copy `.env.example` to `.env.local`. Never commit `.env.local`.

| Variable | Needed for | Secret |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Everything | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Everything | No |
| `SUPABASE_SECRET_KEY` | Store logins, seed, tests | **Yes, server only** |
| `NEXT_PUBLIC_SITE_URL` | Page metadata | No |
| `SEED_ADMIN_PASSWORD`, `SEED_TENANT1_PASSWORD`, `SEED_TENANT2_PASSWORD` | Seed and browser tests | **Yes** |

## 9. Local installation

You need Node.js 22 or later and Docker.

```bash
npm install
cp .env.example .env.local
npm run db:start        # prints the local URL and keys; copy them to .env.local
npm run db:reset        # applies the migrations
npm run seed
npm run dev             # http://localhost:3000
```

To use a hosted Supabase project, follow section 10 instead of the two `db:` commands.

## 10. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Copy the project URL, publishable key and secret key into `.env.local`.
3. Apply the migrations (section 11). They also create the storage buckets and policies.
4. In the Auth settings:
   - Turn **off** new user sign-ups. `supabase/config.jsonc` does this for local use only.
   - Set the minimum password length to 8.
   - Set the Site URL to your site, and add `https://<your-domain>/**` and `http://localhost:3000/**` to the redirect URLs.
5. Before real use, set up your own SMTP server. The built-in email service is meant for testing.

## 11. Migration instructions

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

| File | Contents |
| --- | --- |
| `20261222071729_schema.sql` | Tables, constraints, indexes |
| `20261222071802_security.sql` | Access rules, guarded functions |
| `20261222071822_public_catalogue.sql` | Public views, nearest area |
| `20261222071825_storage.sql` | Buckets and file policies |

The hosted `kadapulse` project (Mumbai) already has all four, so `db push` reports nothing to do there until a new migration is added.

Supabase's security advisor reports the two public views and the functions `assign_store_user` and `create_poster`. All four are intentional: section 7 explains why, and each function checks the caller first.

Locally, `npm run db:reset` **erases the local database** and applies them again. After a schema change, run `npm run db:types`.

## 12. Seed instructions

```bash
npm run seed
```

This loads 12 areas in Kerala, 7 fictional stores (one suspended), 41 offers in every state, images and 3 logins. Offer dates are relative to today, so run it again shortly before a demo. Running it again refreshes the demo rows and doesn't duplicate them, but it does reset demo edits and passwords.

## 13. Demo account instructions

| Email | Role | Password |
| --- | --- | --- |
| `admin@kadapulse.demo` | Admin | `SEED_ADMIN_PASSWORD` |
| `tenant1@kadapulse.demo` | GreenMart Supermarket | `SEED_TENANT1_PASSWORD` |
| `tenant2@kadapulse.demo` | FreshBasket Hypermarket | `SEED_TENANT2_PASSWORD` |

Passwords come from your environment and are not in this repository. If one is blank, the seed generates it and prints it once. The browser tests need all three set in `.env.local`.

A quick tour: publish an offer as tenant1 and find it on `/offers`. Create a poster. Then suspend GreenMart as admin and reload the public site.

## 14. Testing instructions

```bash
npm run typecheck
npm run lint
npm run test:unit           # validation, dates, components
npm run test:integration    # access rules; needs a migrated Supabase
npm run build
npm run test:e2e            # needs the seed and the build
```

First time only: `npx playwright install chromium`.

Integration tests sign in as real users and try to break isolation: reading and changing another store's offers, forging `store_id`, raising their own role, writing while suspended, and using other stores' files. Browser tests cover the three portals and open the exported PNG, JPEG and PDF files.

**Integration and browser tests create and change data.** Use a local or test project, never production. Set `E2E_BASE_URL` to run the browser tests against a deployed test site.

## 15. Vercel deployment

This project has not been deployed yet. To deploy it:

1. Complete sections 10 and 11 for a hosted Supabase project, and section 12 if you want demo data.
2. Push the code to a Git repository and import it in Vercel. The default Next.js settings work.
3. Add the first four variables from section 8 to the Production environment. Set `NEXT_PUBLIC_SITE_URL` to the final address, and mark `SUPABASE_SECRET_KEY` as sensitive. **Don't add the `SEED_` variables.**
4. Deploy. Variables starting with `NEXT_PUBLIC_` are fixed at build time, so redeploy after changing one.
5. Add the final address to the Supabase Site URL and redirect URLs.
6. Check the live site: open it signed out, sign in with each role, publish an offer, export a poster, suspend and reactivate a store, and request a password reset.

Choose a Vercel region close to your Supabase region.

## 16. Known limitations and trade-offs

- **Not fully verified on hosted services.** The hosted Supabase database was compared with the tested local one and matches. The app itself was only run against local Supabase. Vercel, hosted sign-in and uploads, and email delivery still need the check in section 15. The reset link itself is tested; sending it is not.
- **Demo product images are 3D illustrations**, not photos. Replace them through the app or in `supabase/seed-assets`. They come from Microsoft Fluent Emoji (MIT licence).
- **Location picks the nearest area by its centre point.** It doesn't use a map service or exact boundaries.
- **Subscription status is a label for admins.** It doesn't take payments or restrict anything. Suspension does.
- **Posters are made in the store's own browser.** This is tested in Chromium. Test Safari and Firefox before relying on them.
- **PDF posters contain an image**, so their text can't be selected.
- **Rate limits are Supabase Auth's own.** Consider adding a CAPTCHA before a public launch.
- **Stores can't be deleted, only suspended**, so their history is kept.
- **The interface is in English only**, and prices are in rupees.
