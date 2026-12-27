# Thumbfolio — build plan

## Goal and users
Thumbfolio is a one-page portfolio for a thumbnail designer, aimed at creators, editors and brands who judge craft in the first two seconds. "Working" means a visitor can feel the craft through moving thumbnail ribbons and two before/after reveals on any screen size, and the owner can sign in to a studio area to upload covers, edit case notes and re-theme the site without touching code.

## Design brief
- **For:** creators and brands hiring a thumbnail designer; the owner managing the portfolio.
- **One job per screen:** landing page sells the craft through motion and proof; studio screen manages work, reveals and site style.
- **Mood:** nocturnal, electric, confident.
- **Direction:** Nocturne Stage — near-black stage `#0B0D12`, off-white type `#EDEFF4`, ultraviolet accent `#8B6CFF`, Bricolage Grotesque display with DM Sans text, loud 3D thumbnail art.
- **Memorable moment:** oversized hero cover that tilts with the pointer while slow ribbons of thumbnails drift behind it.

## Scope
**In scope (Phase 1):** responsive landing page; animated thumbnail ribbons with category filters; click-to-open case view; two spring-animated before/after reveals; stat band; studio login; upload covers; reorder, feature, hide and edit covers; edit both before/after pairs; theme and copy controls; saved site content; free-hosting configuration and guide.
**Out of scope for now:** custom domains, billing, multi-user roles, video thumbnails, analytics dashboards.

## Architecture
- **Framework:** Next.js 16 App Router, React 19, TypeScript strict — already supplied by the unpacked starter; motion continues with Framer Motion 12.
- **Styling:** Tailwind CSS 4 plus one token layer in `src/app/globals.css` (colour, type, spacing, radii, shadows). Admin-selectable theme changes only these variables.
- **Fonts:** self-hosted Bricolage Grotesque (display) and DM Sans (text) via Fontsource packages, no runtime font requests.
- **Landing page:** server component reads saved content, passes it to client motion components. Dynamic rendering so studio edits appear on refresh.
- **Admin:** `/admin` login gate with an http-only signed cookie (secure flag follows `x-forwarded-proto`); tabs for Covers, Reveals, Style and Publish. Passcode comes from `ADMIN_PASSWORD`; local preview falls back to `thumbfolio` and warns when the default is active. On Vercel (`VERCEL=1`), studio sign-in is locked until `ADMIN_PASSWORD` is set.
- **Data:** `data/content.json` with `version`, `settings`, `work`, `comparisons`, `updatedAt` (local disk), or versioned `thumbfolio/content-*.json` blobs on Vercel Blob. Seed content and demo copy live in `src/lib/seed.ts` and `src/lib/fixtures.ts`. Writes are validated and atomic.
- **Uploads:** `POST /api/admin/upload` accepts JPEG, PNG, WebP or AVIF up to 8 MB. With `BLOB_READ_WRITE_TOKEN` set, images go to Vercel Blob (`thumbfolio/uploads/<name>`) and the API returns the public blob URL; otherwise they go to `data/uploads` and are served through `/api/media/[name]`. No SVG uploads.
- **Storage adapter:** `src/lib/store.ts` picks Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, local disk on an always-on host, and refuses writes (clear error in the studio) on a serverless host with no Blob token. Cloud content is stored as uniquely named versions (newest wins, older ones pruned) so reads never hit a stale cache. The studio shows the active storage mode in its Publish tab.
- **API routes:** `/api/content` (public read), `/api/admin/session` (state/login/logout, reports storage mode and lock), `/api/admin/content` (validated save), `/api/admin/upload` (image upload), `/api/media/[name]` (image streaming).
- **Hosting:** Vercel-ready Next.js app plus a free-tier guide. Local disk storage works on any always-on Node host. On Vercel's free Hobby plan, connect a free Vercel Blob store (sets `BLOB_READ_WRITE_TOKEN`) for durable content and uploads. No paid service is required for the app itself.

## Risks and assumptions
- Uploaded files and saved content on a serverless free host are not durable until cloud storage is connected; this is stated in the studio and guide rather than hidden.
- Admin authentication is a single owner passcode, suitable for a personal portfolio; it is not a multi-user account system.
- Demo covers and metrics are sample portfolio content, clearly kept in fixtures/seed data and replaceable from the studio.
- Free hosting requires the owner to sign in to a host; the deployment adapter (`vercel.json`) is ready, but a live URL is created only after that sign-in.

## Phase 1: The stage and the studio
**Goal:** a polished, editable Thumbfolio that runs end to end locally.
- [x] Start from the selected Nocturne Stage direction as a custom Next.js app (no listed starter carried this dark stage layout; the empty repo was built directly from the spec with all starter scaffolding removed)
- [x] Define one token layer (palette, two font families, type scale, spacing, radii, shadows, light/dark-safe contrast) and themable CSS variables
- [x] Build the landing page: glass navigation with mobile menu, hero with tilting cover and drifting thumbnails, filterable thumbnail ribbons, two draggable before/after reveals, stat band, closing call to action, footer
- [x] Add loading skeletons, empty and error states for data views, reduced-motion fallbacks, keyboard and screen-reader support
- [x] Build studio login, cover upload with validation and drag-reorder, cover editor, reveal editor, style/copy controls, and publish feedback
- [x] Implement server persistence and image upload/serving routes with validation and atomic writes
- [x] Add free-hosting configuration and a short deployment guide with the exact environment variables
- [x] Verify with a production build, desktop and mobile browser flows, upload round-trip, content persistence and horizontal-overflow checks
**Acceptance:** a visitor can explore the reel and reveals smoothly at phone and desktop widths; the owner can sign in, upload a cover, change accent/theme/copy, save, and see the change on the landing page after refresh.

## Phase 2: Host it for free
**Goal:** put Thumbfolio on a public free URL with durable studio uploads.
- [x] Add a remote storage adapter for content and images (Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, local-disk fallback) and show the active storage mode in the studio
- [x] Support a strong studio passcode and signing secret via `ADMIN_PASSWORD` and `ADMIN_SECRET`, and lock sign-in on Vercel until `ADMIN_PASSWORD` is set
- [ ] Connect the owner's Vercel account and deploy the Next.js app (needs the owner's sign-in: [Connect Vercel](/?connect=vercel))
- [ ] Connect a free Vercel Blob store to the project so Vercel adds `BLOB_READ_WRITE_TOKEN` (needs the same account)
- [ ] Set `ADMIN_PASSWORD` and `ADMIN_SECRET` in the Vercel project settings (needs the same account)
- [ ] Verify a real upload and theme change from the public URL and on a second device (after deployment)
**Acceptance:** a public `*.vercel.app` URL shows the site, and studio edits survive a redeploy/restart.

## Phase 3: Presentation polish and growth
**Goal:** make the portfolio easier to share and measure.
- [x] Add Open Graph share images, custom 404 page and optional contact form delivery (dynamic 1200×630 share image built from the theme and featured cover; contact form sends by email when `RESEND_API_KEY` is set)
- [x] Add visitor-side case deep links and lightweight privacy-friendly analytics (`/?case=<id>` links open the case with its own page metadata and a copy-link button; first-party page view and case open counters with no cookies or IP addresses)
- [x] Add bulk image optimization and per-cover alt text checks (one-tap resize to 1280 px WebP; live alt-text feedback per cover)
**Acceptance:** shared links show a proper preview card, case views can be linked directly, and the owner can see which covers draw attention.
