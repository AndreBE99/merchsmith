# Merchsmith — agent context (umbrella repo)

Read this first. It is the entry point for any AI agent with no prior context. Package-specific rules live in
`merchsmith-backend/CLAUDE.md` and `merchsmith-frontend/CLAUDE.md`; this file covers the product, the environments,
the cross-package contract and the working rules. Last full review: **2026-12-15**.

## 1. What Merchsmith is

B2B promotional-merchandise platform. Four kinds of user, each with its own URL **space**:

| Space | Who | What they do |
|---|---|---|
| `/platform/*` | Merchsmith operators (platform admins) | Console: distributors, suppliers, organisations, users, plans/subscriptions, permissions, product database (feeds, field mapping), curated range, store layout, sustainability, platform settings, the **default store** (`/platform/store`), ghost mode / support access into any account |
| `/distributor/*` | Distributor admins and staff (the paying tenant) | Dashboard, leads, organisations (customers + suppliers), projects, orders, finance, users/team, brand assets, store back-office (range, settings, pages, footer, domain), catalogue/categories/imports, settings (markup, discounts, lead times, terms, integrations…) |
| `/customer/*` | The distributor's customers | Storefront, projects (quotes, proofs, approvals), basket, checkout, orders and documents, finance (pay invoices/statements), settings, brand assets |
| `/supplier/*` | Suppliers (global orgs, not tied to one distributor) | Portal: orders/POs, enquiries (stock, delivery, quote), price/sample quotes, stock checks, deliveries, products + feed, distributors, finance, billing, settings |

Cross-role tools without prefix: `/chats`, `/calendar`, `/calls`, `/emails`, `/notifications`, `/profile`, `/search`,
`/change-password`. Public: `/login`, `/forgot-password`, `/reset-password`, `/accept-invitation`, `/welcome-back`,
`/auth/*`, `/pay/[token]`, `/book/[slug]`, `/recommended-standard`, legal pages. `/` is **not** the app: in PRD it is the
marketing site (Netlify behind the load balancer); signed-in users are sent to `/{space}`.

Distributor and customer share pages through `(protected)/[space]/*`; code writes space-relative paths and
`AppLink` / `useAppRouter` / `spaceHref()` (`merchsmith-frontend/src/lib/routes.ts`) add the prefix at render time.
Old unprefixed URLs still redirect (middleware + `next.config`).

### Core domain flows

1. **Catalogue.** Supplier feeds (configurable adapter engine in `feed-sync/`, encrypted credentials, dry-run "Check feed",
   snapshots, validation that blocks bad syncs, optional Pub/Sub queue) → normalized products, variants, prices, stock,
   images, decoration. Platform curates the **curated range**; each distributor picks its **store range**, overrides,
   markup bands and discount rules (sitewide/category/customer/project/product). Distributors can add **own suppliers**
   and **manual products**. Tags are private per distributor.
2. **Store.** Per-distributor storefront (layout tree sections → departments → subcategories, homepage, page editor
   `store_page_*`, footer, announcement bars, reviews, search with insights). Custom store domains
   (e.g. `hub.mojopromotions.co.uk`, managed cert + cert map, `StoreDomainScheduler`) and `<slug>.merchsmith.com`.
3. **Projects.** Brief → line items → Design / Price / Sample / Stock builders, supplier price/sample quotes and stock
   checks, proofs and proof warnings, comments, collaborators, gallery, Evermerch pages, archives. Two independent
   order-by dates per line (customer sign-off and supplier order-by, derived unless overridden).
4. **Orders & finance.** Basket → checkout (card via Stripe Connect on the distributor's account, Bacs, account/terms)
   → order → POs to suppliers (incl. two-supplier routing and "via us") → proofs → delivery notes → invoices, credit
   notes, pro-formas, statements, payment links (`/pay/*`). Card fee invoices. Accounting sync to **Xero** (done) and
   QuickBooks (code complete, never run against Intuit).
5. **Communication.** Chats/messaging (with offline digest email), email compose + mailbox + templates + reply
   handling, notifications, calendar (Google/Microsoft/Calendly sync, public booking `/book/*`), calls (Aircall),
   activity timelines and subject notes.
6. **Platform.** Plans and distributor subscriptions (Stripe billing), onboarding (distributor, customer sign-up,
   team member), invitations and email-link access, MFA/2FA, password reset, support access, GDPR erasure, AI
   preferences/connections (all AI through backend `ai-provider/`).

## 2. Repos and layout

- Umbrella repo `AndreBE99/merchsmith` (this folder) with git submodules:
  - `merchsmith-backend/` → `Merchsmith/merchsmith-backend` (NestJS 10 + Prisma 5, Cloud SQL Postgres).
  - `merchsmith-frontend/` → `Merchsmith/merchsmith-frontend` (Next.js 16 App Router, React 19, MUI 9 + Tailwind 4).
  - Old `AndreBE99/*` package repos are remote `personal` with push disabled. Use `gh ... -R Merchsmith/<repo>`.
- They only talk over HTTP (`/api/*`). No shared code.
- `Merchsmith Platform Design/` — the **design reference** (HTML prototypes exported from Claude Design). It is the
  spec for UI and behaviour: `Merchsmith Developer Index.html` (index + dated changelog), `HANDOVER.md`, `tokens.css`,
  `Merchsmith Status Reference.html`. Open pages with the `open-reference-in-browser` skill (static server :8642).
- Root working docs (Spanish):
  - `README.md` — human overview, setup, day-to-day.
  - `PLAN-LAUNCH-PRD.md` — the only live production plan (phases A–G, status summary at the top).
  - `REFERENCE-UPDATES-TODO.md` — tasks derived from reference changes (`check-updates-from-reference` skill).
  - `UPDATES-FIXES-ROUND9-PLAN.md` — current client-feedback round (from the client Google Doc, `google-doc-plan` skill).
- `.claude/skills/` (project skills): `check-updates-from-reference`, `google-doc-plan`, `open-reference-in-browser`,
  `qa-test-project-flow` (E2E order lifecycle with QA personas; has `scripts/db.js`, a Cloud SQL connector helper for
  read/verify queries), `reference-parity-audit`.
- `scripts/`: `update-reference.sh` (import a new design export), `github-protect-branches.sh`.
- `graphify-out/` — merged knowledge graph of both packages (manual updates only, see §7).

## 3. Environments

| | Local | Staging ("dev") | Production |
|---|---|---|---|
| Branch | any | `dev` | `main` |
| GCP project | — | `merchsmith-development` (us-central1) | `merchsmith-production` (europe-west2) |
| Backend | `:3001` (`pnpm start:dev`) | Cloud Run `backend-dev` (Cloud Build trigger `backend-dev-deploy-org`, run by GH Action `deploy-staging.yml` on push to `dev`) | Cloud Run `backend-prd` (GH Action `deploy-production.yml` on push to `main`; runs `prisma migrate deploy` as a Cloud Run Job) |
| Frontend | `:3000` (`pnpm dev`) | Firebase App Hosting `frontend-dev` (live branch `dev`, `apphosting.yaml`) — `dev.merchsmith.com` | Cloud Run `frontend-prd` (Dockerfile, GH Action `deploy-production.yml`) behind a global LB |
| Domains | localhost | dev.merchsmith.com | `merchsmith.com` (LB: app routes → frontend-prd, rest → Netlify marketing), `api.merchsmith.com`, `*.merchsmith.com` / custom store domains |
| Database | `merchsmith-dev-pg` via proxy `127.0.0.1:5433` or connector | `merchsmith-dev-pg` (shared with local) | `merchsmith-prd-pg` (own DB since 2026-12-08) |
| Secrets | Doppler config `dev` | Doppler `stg` → Secret Manager `doppler-*` / `doppler-fe-*` | Doppler `prd` → Secret Manager |
| Stripe | test | test | **live** |
| Email | Postmark/Gmail per Doppler | same | Postmark (`merchsmith.com` verified) |

- **Private mode** (`platform_settings.private_mode_enabled`) is ON in PRD: every email path must skip sending while it
  is on (exception: password reset). New email code must check it.
- PRD beta tenant: **Mojo Promotions** (real distributor, custom domain `hub.mojopromotions.co.uk`) and **Hundo P Merch**
  (demo org). Reading PRD data needs the user's explicit OK and a non-impersonated ADC login.
- Migrations applied to dev must be applied again for PRD (the PRD deploy does it). Never run migrations against PRD by hand.
- Cloud Run reads secrets only when a revision is created: after changing Doppler, wait for the Secret Manager sync,
  then redeploy. `NEXT_PUBLIC_*` are build-time.

## 4. Local setup (short)

```bash
git clone --recurse-submodules git@github.com:AndreBE99/merchsmith.git
cd merchsmith-backend && pnpm install && doppler setup && pnpm prisma:generate && pnpm start:dev
cd merchsmith-frontend && pnpm install && doppler setup && pnpm dev
```

- No `.env` files: everything comes from Doppler (`doppler run --` is baked into `start:dev`, `dev`, `prisma:migrate`).
  Bare `prisma`/`node` commands see no variables → wrap them in `doppler run --`.
- GCS signing needs impersonated ADC:
  `gcloud auth application-default login --impersonate-service-account=backend-service@merchsmith-development.iam.gserviceaccount.com`
  (gcloud lives at `~/google-cloud-sdk/bin/gcloud`). Expired ADC also kills the SQL proxy (Prisma P1001).
- Stripe webhooks locally: `doppler run -- sh -c 'stripe listen --api-key "$STRIPE_SECRET_KEY" --forward-to localhost:3001/api/webhooks/stripe'`
  (the CLI login is a different account). Without it, test webhooks go to the deployed `backend-dev`.
- Testing roles: sign in as a platform admin and use **avatar → Switch profile** (dev persona, Settings → Development).
  QA personas: `qa.distributor@testdistributor.test`, `qa.customer@testcustomer.test`, `qa.supplier@xdconnects.test`
  (reachable only through the switcher). Flags: backend `ENABLE_DEV_PERSONA`, frontend `NEXT_PUBLIC_DEVELOPMENT_MODE` /
  `NEXT_PUBLIC_ENABLE_PROFILE_SWITCHER`.

## 5. Working rules for agents

1. **No commits, pushes or PRs unless asked.** The user commits with the `git-branch-and-commit` / `git-ship` skills.
   Branches: `feat/…` / `fix/…` → PR to `dev` → `dev` → `main` releases PRD.
2. **Ask before** applying migrations, restarting the backend, touching PRD data/config, or any destructive DB action.
   Batch such asks. Otherwise chain tasks from the active TODO/plan without stopping; verify each (tsc, jest/vitest,
   browser on seed data) and mark it done with the date.
3. **Feed syncs for verification: 1–10 products max** (`maxProducts`). Never run an unbounded sync.
4. **UI must match the reference** "a detalle": every descendant's computed styles, hovers/motion (`dash-fx`,
   `ui-polish.css`), icons, empty states, all statuses. Use the `reference-parity-audit` skill.
5. After browser verification, **leave the browser where it is** (don't exit ghost mode or navigate away).
6. Never print secret values (compare with hashes). Never add `.env` files.
7. AI features go only through backend `src/ai-provider/` (never a vendor SDK elsewhere, never from the frontend).
8. **Memory budget (16 GB Mac): balance.** Every needed check still runs, within one of two modes:
   - **Always use the guarded runner** for tsc, Jest, full Vitest, builds, Playwright, full eslint and data scripts:
     `scripts/heavy-run.py --cwd merchsmith-backend -- npx jest <files>`. It refuses to start when memory is low (exit 75)
     and stops its own command if memory runs out (exit 137). Then clean up, wait and retry; never bypass it.
   - **Normal mode (default):** 3 Jest/Vitest workers, 1 Playwright. One heavy process at a time; a second one only
     if it is light-medium (Vitest or frontend `tsc`) and ≥60% is available (`sysctl -n kern.memorystatus_level`).
   - **Dedicated mode (`--dedicated`):** 5 workers, 2 Playwright, one heavy process at a time. **Ask first, every time**, with
     `AskUserQuestion`, when a block of heavy work would take more than ~3 min in normal mode (full suites before a PR or
     merge): say what will run and the estimated time in each mode, and remind the user to pause apps but not Warp or the
     servers. The OK covers that block only. No answer or a no = normal mode. Never go above these limits, even with an OK.
   - Related files first, full suite at the end of a block. Backend: whole suite in one go (~13 s). Jest there does **not**
     check types, so before a PR or merge run **both** `npx tsc --noEmit` and `npx jest`, one after the other. If the
     branch's `jest.config.js` lacks `isolatedModules`, use sequential shards (`--shard=1/6` … `6/6`). Frontend: shards of 1/3.
     Don't pass `--maxWorkers`: the configs set it (3 on branches without them).
   - `tsc` once per block of changes. No local builds while the dev servers are in use. Subagents don't run heavy commands.
   - Reuse the servers on :3000/:3001 (usually inside Warp): never duplicate them, and never kill them, Warp or other
     user apps to free memory. If one is down, start only that one with `preview_start`.
   - Stop your own background processes when done.

## 6. Known DB/Prisma traps (bite in real DB, invisible in mocked tests)

- New enum-like string values on order/finance tables hit hidden **CHECK constraints** → migration that drops/re-adds them.
- New columns on hot tables (users, memberships, organisations, projects) break the watch-mode backend until migrated →
  prefer new tables; apply migration before `prisma generate`; restart backend after generate.
- `prisma format` can invent phantom `*Id` FK fields when a back-relation is in the wrong model → diff the schema.
- `null` on a `Json?` column stores JSON null → omit the key or use `Prisma.DbNull`.
- `distributor_product_overrides` has a trigger (needs an `approved` supplier relationship) and a "has value" CHECK.
- Global supplier users can't have `user_environment_memberships` rows (DB triggers).
- RLS is enabled default-deny on all tables; the backend's role bypasses it. New tables need `ENABLE ROW LEVEL SECURITY`.
- Permission seed migrations: exclude `customer` scope roles when self-joining `role_permissions`.
- Never `prisma generate` in a worktree that shares `node_modules` with the real repo.
- Umbrella Co. feed prices are **selling** prices, not cost — don't map them as cost.

## 7. graphify

Graphs: `merchsmith-backend/graphify-out/`, `merchsmith-frontend/graphify-out/`, merged one in `graphify-out/`. Use
`graphify query|path|explain` for code questions. The git hooks are **disabled** (since 2026-10-13): never run
`graphify update`, re-enable hooks or commit `graphify-out/` on your own. When asked, give the user the steps:
`graphify update .` in each package, then from the root
`graphify merge-graphs merchsmith-backend/graphify-out/graph.json merchsmith-frontend/graphify-out/graph.json --out graphify-out/graph.json`.

## 8. Open items (2026-12-15)

- PRD launch (`PLAN-LAUNCH-PRD.md`): Mojo connects Stripe (E.3) and starts its subscription; real £1 payment test (E.7);
  card-fee VAT decision (E.6); Mojo sending domain in Postmark (D.9); Phase G (turn private mode off, give Mojo access).
- Xero in PRD waits on Mojo's own Xero app; QuickBooks paused (no Intuit app); other accounting packages not started.
- Supplier portal rebuild from the 2026-12-14 reference ("Supplier Platform Audit") and email-link access — see
  `REFERENCE-UPDATES-TODO.md`.
- Client feedback round 9 — `UPDATES-FIXES-ROUND9-PLAN.md`.
- BIC Graphic feed needs real endpoint/auth.
