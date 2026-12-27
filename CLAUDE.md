# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What is this

Needer is an AI-powered reverse marketplace: a user describes a need in natural language, the AI categorizes and tags it, the request is published to a public feed, and professionals come to the client with proposals. See `NEEDER_PROJECT_BIBLE.md` for the full product/architecture spec — read it before making non-trivial changes, it is the source of truth for this project.

**The product never shows a client a list of professionals to browse.** The thing on display is *demand* (open requests), not supply. The homepage feed and the search bar both search requests; pros scan them for work to bid on. An earlier version returned ranked pro cards from `ai-match` and was removed on purpose (2026-08-16) — it made the product a directory, which is the exact dynamic this marketplace exists to invert. Do not reintroduce pro search, pro ranking, or a pro directory.

## Commands

```bash
npm run dev      # start dev server (http://localhost:3100)
npm run build    # production build
npm run start    # run production build
npm run lint     # eslint
```

There is no test suite configured in this repo.

## Environment

`.env` requires `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` and `UPLOADTHING_TOKEN` (see `.env.example`). MongoDB is Atlas-hosted — the local machine's IP must be whitelisted or connections fail with `ENOTFOUND`.

**The GitHub repo is public.** Never commit secrets, real test-account passwords, or connection-string hosts — not in code and not in docs. `.env*` (except `.env.example`), `PROGRESS.md`, `.claude/settings.local.json` and `_tmp_*` scripts are gitignored.

On the owner's machine port 3000 is used by another app, so `npm run dev`/`start` are pinned to 3100 and `NEXTAUTH_URL` must be `http://localhost:3100`. If `MODULE_NOT_FOUND` errors appear inside `node_modules/next` or `typescript`, the install is corrupted: `npm ci` and delete `.next`.

## Architecture

- Next.js App Router, all pages live under `src/app/[locale]/` — every route is locale-aware via `next-intl` (`en`/`pt`). API routes live under `src/app/api/` and are not locale-prefixed.
- `src/proxy.ts` is the routing middleware (Next.js 16 renamed the `middleware.ts` convention to `proxy.ts`) — it wraps `next-intl`'s middleware and matches all paths except API/static routes.
- MongoDB via Mongoose. Models are in `src/lib/models/` (`User`, `Request`, `Proposal`, `Notification`, `Message`, `ProposalDraft`). Connection is a cached singleton in `src/lib/db.ts`.
- **Roles:** every account registers as `client` (no role choice at sign-up; `/api/auth/register` has no role field). Becoming `pro` is **never self-service** (owner's rule, 2026-10-14): a client submits `/[locale]/pro/apply` → `POST /api/pro-application` (`ProApplication` model, schema in `src/lib/proApplication.ts`: 18+, NIF, licence for travel/real-estate) → an admin decides in `/[locale]/admin` via `PUT /api/admin/pro-applications/[id]` (approve → role `pro` + `proCategory`; `needs_info`/reject require a message). Applicant and admins are emailed at each step. Proof uploads are not built yet (need private storage); when they are, delete the files after the decision. The older `/api/verified` + `/api/admin/verifications` flow predates this and is redundant. No API may let a user set their own role. `/[locale]/pro` sends logged-out visitors to register/login with `callbackUrl` back to `/pro`. A pro can also post requests. Post-auth redirects must go through `safeCallbackUrl()` (`src/lib/redirect.ts`).
- Auth is NextAuth Credentials + JWT (30-day sessions). Session carries `id`, `name`, `email`, `role`, `isVerified`. The `jwt` callback re-reads `role`/`isVerified`/`isDeleted` from the DB on every session read, so role changes apply immediately. Changing the password bumps `User.sessionVersion`, which invalidates every existing JWT (the token carries `sv`).
- **Request creation has exactly one write path: `POST /api/requests`** (form at `/[locale]/requests/new`). The concierge (`/[locale]/concierge`) never saves: it runs `categorize()` from `src/lib/categorize.ts` in the browser (keyword rules, no LLM — Gemini was removed 2026-09-13; ask the owner before reintroducing one) and redirects to `/requests/new?q=&category=&subcategory=&district=&budget=&urgency=` so the client confirms everything. `categorize()` returns real keys or `''` — never a guessed default. `/api/ai-match` and its mock-proposal injection were deleted on 2026-10-12, and the UI's mock-pro fallbacks on 2026-10-14. Never show invented pros, ratings, reviews or stats — empty states must say what is actually true.
- `notifyMatchingPros()` (`src/lib/notifications.ts`) pings every pro whose `proCategory` equals the request's subcategory or category — called from `POST /api/requests`.
- Location = **district** (`src/lib/districts.ts`: 18 districts + Açores + Madeira). `Request.district` is the key; `Request.location` holds the district capital's coordinates (not the client's address); `locationLabel` is an optional free-text town. Requests created before 2026-10 have no `district`.
- Reviews (`POST /api/users/[id]/review`) require `requestId` of a **closed** request owned by the reviewer whose `acceptedByProId` is that pro; one review per job (`ratings.requestId`).
- The public needs feed is `GET /api/requests` (no session required for open requests) — it backs both `/[locale]/requests` and the homepage `LiveNeedsFeed`. Free-text search is the `q` param and runs in MongoDB; don't move it back into the client, which can only ever filter the current page of results.
- Categories (23 — services and products, 2–7 subcategories each, EN/PT labels) are defined centrally in `src/lib/categories.ts` — this is the single place category taxonomy changes; array order is display order. Subcategory keys must be unique across all categories. `image` is optional 3D art; without it the UI shows the icon from `categoryIcon()` (`src/lib/categoryIcons.ts`). A new category/subcategory also needs keyword rules in `src/lib/categorize.ts` (service rules first unless the text shows buying intent). Use `isValidSubcategory()` / `isValidProCategory()` to validate keys. Pros can pick product categories too (sellers are pros).
- **Moderation (DSA):** `ReportButton` (requests, proposals, profiles) → `POST /api/reports` (`Report` model, snapshot of the content) → admin queue in `/[locale]/admin` → `PUT /api/admin/reports/[id]`: dismiss, remove (`Request.removedAt`/`Proposal.removedAt`) or suspend (`User.suspendedAt`: no sign-in, sessions end, profile 404, open content withdrawn). Removing/suspending requires a reason sent to the person affected; every reporter gets the outcome. Any new public query of requests/proposals/users must exclude removed/suspended records.
- **Launch mode:** `src/lib/launch.ts` (`LAUNCH_DISTRICTS`, `LAUNCH_CATEGORIES`, or `'all'`) is the single switch for where and in what requests can be posted — currently the Porto district and the home categories. Pickers, filters, homepage and category bar use `launchCategories`; `POST /api/requests` rejects anything outside it. Hidden categories stay in `categories.ts` (never delete them). Other districts show `WaitlistNotice` → `POST /api/waitlist` (`Waitlist` model; email used once, then deleted). `/[locale]/admin` shows coverage per district (`GET /api/admin/coverage`). Pro applications stay open to every district and category.
- **Search page** (`/[locale]/requests`): every filter lives in the URL (`q, category, subcategory, district, min, max, urgent, sort, page, view`) and runs in `GET /api/requests`; change filters with `urlWith()`, never local state. Request cards are `RequestGrid`, shared with the homepage feed.
- **Photos:** the browser uploads only through `uploadPhoto()` (`src/lib/uploadPhoto.ts`), which redraws the photo first: that removes the GPS position and keeps it under Vercel's 4.5 MB request limit. Never send the original file. Every file is recorded in the `Upload` model (owner + key) and deleting an account erases exactly those files; never derive ownership from a stored URL, anyone can paste someone else's. Log only `error.message` from Uploadthing, the full error object contains the API key.
- **Pro map** (`ProMapSection`, homepage): approved, active Pros per district from the public `GET /api/pros/coverage` — numbers only, never names. The headline asks for professionals until there are `SHOW_TOTAL_FROM` (50). Outlines in `src/lib/portugalMap.ts` (Natural Earth, public domain). There is no invite/reward programme: the owner dropped it (2026-12-24).
- **Request expiry:** open requests carry `expiresAt` (30 days, `src/lib/requestExpiry.ts`). `GET /api/cron/expire-requests` (Vercel Cron, daily, `vercel.json`; requires `Authorization: Bearer $CRON_SECRET`, refuses everything if unset) warns the owner 5 days before (`request_expiring`, email + in-app) and then sets status `expired` (`request_expired`). The owner renews or reopens with `PATCH /api/requests/[id]` `{action:'renew'}`; pros are not re-notified. Only `open` requests take proposals.
- Mongoose models are cached by the dev server: after adding a schema field, restart `npm run dev`, or writes to the new field are silently dropped.
- Next.js 16: `params` in route handlers is a Promise — must `await params` before destructuring.

## Conventions

- **API input validation:** every write route parses its body with a zod schema via `parseBody(request, schema)` from `src/lib/validation.ts` (bad JSON/invalid fields → 400, unknown keys stripped). Dynamic `[id]` routes check `isObjectId(id)` first (→ 404). Reuse the shared pieces there (`text(max, min)`, `euros`, `objectId`, `password` (8–72), `email`, `phone`, `uploadedImageUrl`/`avatarUrl` — only Uploadthing URLs, `isValidNif`). Don't hand-roll `await request.json()` + truthiness checks.
- Login errors are deliberately identical for unknown email and wrong password (no account enumeration).
- **Email** goes through `sendEmail()` (`src/lib/email.ts`, Resend HTTP API, `RESEND_API_KEY`/`EMAIL_FROM`); without a key, dev prints the email to the server console. Links in emails use `appUrl()` (from `NEXTAUTH_URL`), never the request Host header. Password reset: `/api/auth/forgot-password` (same answer whether or not the account exists; 3/h per address) stores only the SHA-256 of a 1-hour single-use token; `/api/auth/reset-password` consumes it. Pages: `/[locale]/auth/forgot-password`, `/[locale]/auth/reset-password?token=`. Notification emails: `createNotification()` also emails the types listed in `EMAIL_FOR_TYPE` (`src/lib/notifications.ts`) in the user's `locale` (stored at sign-up), honouring the same `notificationPrefs` toggle; messages are throttled to 1 email/15 min per conversation and new-request alerts to 20/day per pro. Build notice emails with `noticeEmail()`.
- **Price model:** the request's amount is a reference *budget*; each pro proposes their own price and the client accepts one proposal. Never word it as "fixed price / first to accept gets the job" (the old Uber-style copy, removed 2026-10-28; the field is still called `fixedPrice` in the form).
- **Legal identity:** operator name, NIF, address, contact email, minimum age (18) and the processor list live only in `src/lib/legal.ts`; Terms, Privacy and the footer read from it. Values in `[brackets]` are placeholders that must be real before launch. Adding an infrastructure provider means adding it to `processors`. Never reintroduce invented entities like "Needer International Ltd.".
- **Rate limiting:** `await rateLimit(key, limit, windowMs)` from `src/lib/rateLimit.ts` — counters live in MongoDB (`ratelimits`, TTL-expired), so they hold across Vercel instances; never go back to in-memory. Login/register/password/upload count every attempt; content routes (requests, proposals, messages, reviews, verification) count only after `parseBody` succeeds, so honest form mistakes don't burn the quota. Return `tooManyRequests` with 429.
- **Security headers + CSP** are set in `next.config.ts`. Adding an external origin (a script, an image host, a payment redirect form) means extending the CSP there, or the browser silently blocks it.

- i18n: all user-facing text must have both EN and PT variants. Older/core components use `next-intl` message keys (`messages/en.json`, `messages/pt.json`); most newer feature code instead inlines `locale === 'pt' ? 'PT text' : 'EN text'` — match whichever pattern the file you're editing already uses.
- Styling is mixed: most of the app uses Tailwind CSS, but the concierge flow and request-detail pages use React inline styles for a dark, premium look — follow the existing pattern within a given file rather than converting wholesale.
- Monetization fields (`hasSponsoredSpot`, `isPremiumSniper`, `publicReleaseDate`) exist in the DB schema and are read by the match engine, but there is no billing/payment integration yet — don't assume a payment layer exists (planned: IfthenPay first, see PROGRESS.md).

## Continuidade de sessão
- No ARRANQUE: lê `PROGRESS.md` por inteiro antes de qualquer ação e resume-me em 2 linhas onde ficámos.
- Ao FECHAR (quando eu disser "wrap" ou correr /wrapup): atualiza `PROGRESS.md` — estado atual, próximos passos priorizados, decisões novas.
- Remove passos já feitos. Mantém <40 linhas. Não apagues decisões importantes; move o obsoleto para o fim.