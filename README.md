# Thumbfolio

A dark, motion-led portfolio site for YouTube thumbnail design, with an owner-only studio for uploading thumbnails, managing the YouTube proof shelf, editing before/after reveals, restyling the stage and publishing changes. The studio is not linked from the public site; open `/admin` directly.

## Run it locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the site and `http://localhost:3000/admin` for the studio.

- **Starter studio passcode:** `thumbfolio`. Set `ADMIN_PASSWORD` to replace it before sharing the studio link.
- **Session signing secret:** set `ADMIN_SECRET` to a long random string in production (for example `openssl rand -hex 32`). Without it the app derives one from the passcode.
- **Saved content:** written to `data/content.json`; uploaded thumbnails are stored in `data/uploads/` and served from `/api/media/<name>`. The whole `data/` folder is gitignored and is created on first publish or upload. Delete it to go back to the built-in demo thumbnails.
- **YouTube proof (optional live import):** in the studio's YouTube proof tab, paste a YouTube video link and press **Import details** to fetch its title, channel and locally stored thumbnail. Set `YOUTUBE_API_KEY` in the environment to also pull views and likes from the YouTube Data API. CTR is not exposed by YouTube, so type it from YouTube Studio. Saving and publishing updates the public proof shelf totals, sorting and cards.
- **Cloud storage (optional locally):** set `BLOB_READ_WRITE_TOKEN` to a Vercel Blob read-write token and the studio saves content and uploads to Vercel Blob instead of the local disk. The studio's Publish tab shows which storage is active.
- **Visit counters:** when counting is on (Style), the site stores anonymous page-view totals in `data/analytics.json` (or a `thumbfolio/analytics.json` blob in the cloud). No cookies, no IP addresses. Reset them from the Publish tab or switch counting off at any time. The site also generates a 1200×630 share image (`/opengraph-image`) from the current theme and featured thumbnail.

Demo thumbnails, demo YouTube proof rows and stats live in `src/lib/fixtures.ts` and are replaced as soon as the owner publishes from the studio.

## Build

```bash
npm run build
npm start
```

## Hosting it for free

The app includes `vercel.json` and deploys to Vercel's free Hobby plan, which gives a free `*.vercel.app` URL.

1. Import this repository at vercel.com (or connect Vercel in ML AI Code) and deploy. No build settings are needed beyond the defaults.
2. Add the environment variables `ADMIN_PASSWORD` (a strong passcode) and `ADMIN_SECRET` (for example `openssl rand -hex 32`) in the project settings. Until `ADMIN_PASSWORD` is set, studio sign-in is locked on Vercel; the public site still works.
3. In the Vercel project, open **Storage → Create → Blob** and connect a free Blob store. Vercel adds `BLOB_READ_WRITE_TOKEN` to the project automatically; redeploy if it asks.
4. Publish from the studio. The Publish tab shows "Cloud storage is connected" once the token is active.

The studio's Publish tab repeats this checklist and shows the active storage mode. With `BLOB_READ_WRITE_TOKEN` set, content and images are stored in Vercel Blob (content as versioned `thumbfolio/content-*.json` blobs, images under `thumbfolio/uploads/`), so edits and uploads survive restarts and redeploys. Without it, a serverless host keeps local disk changes only temporarily; on a serverless host with no Blob token the studio refuses to save and says why. On an always-on Node host the local `data/` folder keeps everything durable with no extra service.

## Studio overview

- **Thumbnails:** upload JPG, PNG, WebP or AVIF (up to 8 MB, 16:9 recommended), reorder, feature one thumbnail on the hero, hide thumbnails, edit titles, categories, overlay headlines, results, views and design notes. Each thumbnail has alt text with a live check (empty, too long or just the title are flagged) and there is an "Optimise all thumbnails for the web" button that shrinks images to 1280 px and converts them to WebP.
- **YouTube proof:** add up to 60 video cards, paste a YouTube watch, youtu.be or Shorts link, import its title, channel and thumbnail, then set views, CTR, likes, duration, published age, category and visibility. At least 10 demo rows ship with the site; the public shelf totals and cards update when you publish.
- **Reveals:** edit up to two before/after comparisons, pick or upload each image, and set labels, headlines and result badges.
- **Style:** six stage themes, six accent presets plus a custom colour (text contrast is adjusted automatically), glow, ribbon speed, toggles for ribbons, grain, reveals, stats and page-view counting, plus all hero copy, the footer note and the three stat figures.
- **Publish:** publish changes to the site, see page views and live YouTube proof count, reset the counters, download a JSON backup and restore the starter demo. Restoring only changes the editor until you publish.
