# Funny Chobi

**Tagline:** *Funny drawings. Original pictures. Endless smiles.*

A mobile-first, monochrome funny illustration gallery built with **Next.js App Router**, **Cloudflare Pages + Pages Functions**, **Cloudflare D1**, and **Cloudinary**. Designed so every published drawing has a clean, permanent, crawler-friendly URL (`/post/:slug`) ready for sharing in Facebook Page comments.

---

## Project Structure

- `app/` — Next.js App Router pages, SSR SEO metadata (`generateMetadata`), dynamic `sitemap.xml` and `robots.txt`, and `/admin` dashboard
- `app/api/` — Next.js API routes for Node.js runtime / local preview (powered by built-in SQLite matching the D1 schema)
- `functions/` — Cloudflare Pages Functions (`functions/api/[[route]].ts`, `functions/post/[slug].ts`, `functions/sitemap.xml.ts`, `functions/robots.txt.ts`) for production Cloudflare Pages + D1 deployment
- `migrations/` — Cloudflare D1 SQL schema migrations (`0001_initial.sql`)
- `components/` — Public gallery components and mobile-responsive `/admin` UI
- `lib/` — Web Crypto PBKDF2 password hashing, CSRF & cookie helpers, Cloudinary upload signing, validation, and database helpers
- `wrangler.jsonc` — Cloudflare Pages & D1 binding configuration

---

## Environment Variables & Secrets

Define these variables in your Cloudflare Pages dashboard (**Settings → Environment variables** or via `wrangler pages secret put`) and locally in `.env.local` (never commit secrets):

| Variable | Visibility | Purpose |
| :--- | :--- | :--- |
| `SITE_URL` | Plaintext Var | Canonical public URL (initially `https://funny-chobi.pages.dev`, later your custom domain e.g. `https://funnychobi.com`) |
| `ADMIN_SETUP_SECRET` | **Secret** | One-time secret required on `/admin` to claim the owner account on a fresh D1 database |
| `SESSION_SECRET` | **Secret** | Optional additional server secret for session hardening |
| `CLOUDINARY_CLOUD_NAME` | Plaintext / Secret | Your Cloudinary Cloud Name |
| `CLOUDINARY_API_KEY` | **Secret** | Your Cloudinary API Key |
| `CLOUDINARY_API_SECRET` | **Secret** | Your Cloudinary API Secret (used strictly server-side to sign uploads and delete images; never exposed to the browser) |

---

## 1. Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the public gallery and `http://localhost:3000/admin` for the private dashboard.
In local preview without Cloudflare D1 or Cloudinary credentials, the app automatically initializes `.data/funny-chobi.sqlite` using `migrations/0001_initial.sql` and accepts authenticated local image uploads into `public/uploads/`.

---

## 2. Cloudflare D1 Database Setup & Migrations

1. Authenticate with Wrangler:
   ```bash
   npx wrangler login
   ```
2. Create your D1 database:
   ```bash
   npx wrangler d1 create funny-chobi-db
   ```
3. Copy the returned `database_id` into `wrangler.jsonc` under `d1_databases[0].database_id`.
4. Apply the SQL schema migration to your remote D1 database:
   ```bash
   npx wrangler d1 migrations apply funny-chobi-db --remote
   ```

---

## 3. Deploying to Cloudflare Pages

1. Install the Cloudflare Next-on-Pages adapter if deploying SSR routes via `@cloudflare/next-on-pages`, or build your Pages output:
   ```bash
   npx @cloudflare/next-on-pages
   ```
2. Deploy to Cloudflare Pages with `functions/` and D1 bound:
   ```bash
   npx wrangler pages deploy .vercel/output/static --project-name=funny-chobi
   ```
   *(Or connect your Git repository in the Cloudflare Pages dashboard, set the build command to `npx @cloudflare/next-on-pages`, build output directory to `.vercel/output/static`, and bind your `DB` D1 database under **Settings → Functions → D1 database bindings**.)*
3. Configure your secrets in Cloudflare Pages (**Settings → Environment variables → Production**):
   - `SITE_URL` = `https://funny-chobi.pages.dev` (your assigned Pages subdomain)
   - `ADMIN_SETUP_SECRET` = strong random passphrase
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
4. Trigger a redeploy so environment bindings take effect.

---

## 4. One-Time Admin Initialization

There is **no public admin registration**. On a brand-new database:

1. Navigate to `https://your-site.pages.dev/admin`.
2. Because no admin account exists yet, the **Initialize Owner Account** screen appears.
3. Enter your `ADMIN_SETUP_SECRET`, your name, your email address, and a strong password (minimum 10 characters).
4. Submit the form. The server atomically creates the owner record with Web Crypto PBKDF2 (`100,000` iterations, `SHA-256`) and permanently locks `/api/admin/setup`.
5. Future visits to `/admin` display only the rate-limited Sign In form.

---

## 5. Connecting a Custom Domain Later

1. In Cloudflare Pages, open your **funny-chobi** project → **Custom domains** → **Set up a custom domain**.
2. Enter your domain (e.g., `funnychobi.com` or `www.funnychobi.com`) and follow the DNS CNAME instructions.
3. Once active, update the `SITE_URL` environment variable in Cloudflare Pages (and `wrangler.jsonc`) from `https://funny-chobi.pages.dev` to `https://funnychobi.com` and redeploy.
4. Canonical links, `sitemap.xml`, `robots.txt`, and `og:url` metadata will immediately switch to your custom domain.
