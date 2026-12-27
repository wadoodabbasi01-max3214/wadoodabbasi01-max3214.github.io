# Conventions

## Guards (added after a mistake repeated)
- Report a test, build or fix as passing only after running it in the same task; quote the command and its result, and write "Not verified:" otherwise.
- Fix overflow, clipped text, overlap and low contrast that the browser check reports before calling UI work done.
- Next.js CSS Modules hash every ID selector: write `.site :global(#proof)` (never `.site #proof`) or the token override silently never matches.
- Import component files with exact case (`PaperAtmosphere.tsx`); a lowercase duplicate compiles on its own and is ignored by the page.
- `pickQuality` in `src/lib/camera.ts` is pinned by tests: coarse or narrow (<720px) screens stay `balanced`. To cut phone render cost, lower the DPR/size factors inside `LensHero` and `PrismBackdrop` (`phone` check), not the picker.
- The opening cover (`LensIntro`) is server-rendered when `settings.intro !== false`: LandingPage starts `introOpen` true so the page is inert and the intro animations are paused via `[data-ready="false"]` until hydration. `LensHero`, `PrismBackdrop` and `ScrollPen` only boot when `!paused`, so 3D work never runs behind the intro. Keep the `.introCover` global class and the noscript hide in `layout.tsx`.
- Menus and dialogs lock the page with `lockScroll()` from `src/lib/scrollLock.ts` (ref-counted, pauses/resumes Lenis through `pauseScroll`/`resumeScroll` in `src/lib/scroll.ts`, restores the exact scroll position). Never toggle `html.style.overflow` directly.
- Touch devices must not inherit hover styling: wrap `:hover` lifts in `@media (hover: hover)` or reset them in `@media (hover: none)`; no `data-cam-magnetic` on the close-set desktop nav links (shift overlaps neighbours).
- The studio (`/admin`) needs the Next.js server: API routes and disk storage (passed thumbnails in `data/uploads`, content in `data/content.json`). The managed preview after a task serves the static `out/` copy, which has no `/admin` (404). To keep the studio reachable on port 3000, stop the static preview process and run `npm run dev -- -p 3000 -H 0.0.0.0` as an `mcp__mlai__job` (default passcode `thumbfolio`, storage mode `disk`). Uploads made there reach the live GitHub Pages site only after `npm run build:pages` and a push. After a new upload the user must ask for that rebuild.

## Design system (Prism Lens, public site)
- The public site uses the Prism Lens direction: deep optical black stage `#06070C`, near-black panels, aqua signal `#7CECFF`, violet/pink iridescence, Instrument Serif display over DM Sans text. Tokens live in `src/components/site/ink.module.css` under `.site`.
- Fonts: Instrument Serif (display, 400 + italic) and DM Sans Variable (text), imported in `src/app/layout.tsx`.
- The welcome intro (`src/components/site/LensIntro.tsx`) plays on every refresh when `settings.intro !== false`: cover renders on first paint (`data-ready="false"`), then the orbit, lens blades, logo reveal and name letters run, hold, and zoom into the header logo. Tap or swipe (>56px) or the Skip button closes it; reduced motion shortens it.
- The backdrop (`PrismBackdrop`) is a fixed WebGL wave field driven by the shared camera engine (`src/lib/camera.ts`); the hero (`LensHero`) is a separate WebGL scene with the thumbnail ring, lens distortion and click ripple.
- The scroll pen (`ScrollPen.tsx`) is a fixed full-viewport canvas drawing a thin wave line along the page's left border from the hero bottom to the document end; paused during the intro, DPR capped at 1 under 760px.
- Film bands (`InkFilmBand`) pause on `:hover` only on hover-capable pointers and show 6 cells per set on phones (hide `nth-child(n+7)` in both sets to keep the loop seamless).
- The before/after cards (`InkReveal`) carry no text overlays: no Original/Reworked tags, no % pill. Keep the seam, crop marks and drag knob.
- Studio: the studio uses `:root` tokens in `globals.css`; thumbnails render `ThumbVisual` with `chrome={false}`.
- The public site's top menu (`PaperChrome`) stays visible on scroll; the mobile sheet closes via its scrim, Escape, or a nav link, and locks the page behind it.
- The live site is the static export built with `npm run build:pages` (`out/`) and pushed to `wadoodabbasi01-max3214/wadoodabbasi01-max3214.github.io` main; assets under `thumbnails/` (5), `api/media` (13) and `generated/` (105) must stay intact when syncing.
