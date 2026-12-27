import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_ACCENT,
  THEMES,
  bestInk,
  contrastRatio,
  ensureContrast,
  getTheme,
  isHexColor,
  themeStyle,
} from "../src/lib/theme.ts";
import {
  formatCtr,
  formatViewCount,
  normalizeYoutubeUrl,
  parseYoutubeLines,
  youtubeEmbedUrl,
  youtubeVideoId,
} from "../src/lib/youtube.ts";
import {
  isImageFileName,
  isSafeImageName,
  safeThumbnailName,
  thumbnailPath,
  uniqueThumbnailName,
} from "../src/lib/inbox.ts";
import {
  buildCursorCss,
  clampCursorSize,
  normalizeCursorStyle,
  safeCursorColor,
} from "../src/lib/cursorSkin.ts";
import {
  CAMERA_SCENES,
  DEFAULT_SCENE,
  FOCUS_KINDS,
  bracketFor,
  clamp,
  damp,
  defaultFocusLabel,
  degradeQuality,
  easeOutCubic,
  focusDistanceFor,
  formatFocusDistance,
  formatTimecode,
  locateSection,
  magneticOffset,
  normalizeAperture,
  pickQuality,
  sceneFor,
  smoothstep,
  springStep,
} from "../src/lib/camera.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Liquid Light is the default theme with the selected palette", () => {
  const theme = getTheme("daylight");
  assert.equal(theme.name, "Liquid Light");
  assert.equal(theme.mode, "light");
  assert.equal(theme.bg, "#F5F5F7");
  assert.equal(theme.text, "#1D1D1F");
  assert.equal(theme.accent, "#0071E3");
  assert.equal(DEFAULT_ACCENT, "#0071E3");
  assert.equal(getTheme("missing-theme").id, "daylight");
  assert.ok(THEMES.length >= 5);
  assert.equal(new Set(THEMES.map((item) => item.id)).size, THEMES.length);
});

test("Liquid Light text and muted colours clear WCAG AA on the studio background", () => {
  const theme = getTheme("daylight");
  assert.ok(contrastRatio(theme.text, theme.bg) >= 7, "body text should be AAA");
  assert.ok(contrastRatio("#000000", theme.bg) >= 7, "headings should be AAA");
  assert.ok(contrastRatio(theme.muted, theme.bg) >= 4.5, "muted text should be AA");
  const accentText = ensureContrast(theme.accent, theme.bg, 4.5);
  assert.ok(contrastRatio(accentText, theme.bg) >= 4.5, "accent text should be AA");
  assert.ok(isHexColor(accentText));
  const ink = bestInk(theme.accent);
  assert.ok(contrastRatio(ink, theme.accent) >= 3, "button label should contrast with the button");
});

test("themeStyle exposes the Liquid Light CSS variables", () => {
  const style = themeStyle({ theme: "daylight", accent: "#0071E3", glow: 55 });
  assert.equal(style["--bg"], "#F5F5F7");
  assert.equal(style["--text"], "#1D1D1F");
  assert.equal(style["--heading"], "#000000");
  assert.equal(style["--accent"], "#0071E3");
  assert.equal(style["--accent-ink"], "#FFFFFF");
  assert.ok(Number(style["--glow"]) > 0);
});

test("saved content matches the selected design and includes ten proof videos at runtime", () => {
  const saved = JSON.parse(fs.readFileSync(path.join(root, "data/content.json"), "utf8"));
  assert.equal(saved.settings.theme, "daylight");
  assert.equal(saved.settings.accent, "#0071E3");
  assert.equal(saved.settings.eyebrow, "3,000+ thumbnails");
  assert.equal(`${saved.settings.headline} ${saved.settings.headlineAccent}`, "Thumbnails that win the click.");
  assert.equal(saved.settings.body, "Drag the work.");
  assert.equal(saved.settings.ctaLabel, "See the portfolio");
  assert.ok(Array.isArray(saved.work) && saved.work.length >= 100);
  assert.ok(Array.isArray(saved.comparisons) && saved.comparisons.length >= 2);
  assert.ok(saved.comparisons.every((item) => typeof item.afterImage === "string" && item.afterImage.length > 0));
  const youtube = saved.youtube;
  assert.ok(youtube === undefined || (Array.isArray(youtube) && youtube.length === 0) || youtube.length >= 10);
});

test("YouTube helpers read common link formats and reject other hosts", () => {
  assert.equal(youtubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeVideoId("https://youtu.be/dQw4w9WgXcQ?t=12"), "dQw4w9WgXcQ");
  assert.equal(youtubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeVideoId("https://example.com/watch?v=dQw4w9WgXcQ"), null);
  assert.equal(youtubeVideoId("javascript:alert(1)"), null);
  assert.equal(youtubeVideoId(""), null);
  assert.equal(normalizeYoutubeUrl(""), "");
  assert.equal(normalizeYoutubeUrl("not a link"), null);
  assert.equal(youtubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ"), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  assert.equal(youtubeEmbedUrl("https://example.com/embed/dQw4w9WgXcQ"), null);
});

test("cursor skins render an SVG pointer for every style and variant", () => {
  for (const style of ["glass", "ring", "dot", "nib", "arrow"]) {
    const { style: normalized, css } = buildCursorCss(style, "#C9FF3F", 30);
    assert.equal(normalized, style);
    const urls = css.match(/url\("data:image\/svg\+xml,[^"]+"\)/g) ?? [];
    assert.equal(urls.length, 3, `${style} needs default, hover and text pointers`);
    assert.ok(css.includes("pointer: fine"), "skin only applies on fine pointers");
    assert.ok(css.includes("html[data-cursor-skin]"), "skin is scoped to the page attribute");
  }
  assert.equal(normalizeCursorStyle("gloss"), "glass", "old saved style maps to the glass lens");
  assert.equal(normalizeCursorStyle("comet"), "ring");
  assert.equal(normalizeCursorStyle("unknown"), "glass");
  assert.equal(clampCursorSize(4), 20);
  assert.equal(clampCursorSize(200), 48);
  assert.equal(safeCursorColor("red"), "#C9FF3F");
  assert.equal(safeCursorColor("#4DD8FF"), "#4DD8FF");
});

test("view and CTR formatting stays compact for proof cards", () => {
  assert.equal(formatViewCount(1840000), "1.8M");
  assert.equal(formatViewCount(1000000), "1M");
  assert.equal(formatViewCount(45200), "45.2K");
  assert.equal(formatViewCount(980), "980");
  assert.equal(formatCtr(11.44), "11.4%");
  assert.equal(formatCtr(8), "8%");
});

test("parseYoutubeLines reads one-per-line, inline and duplicate links", () => {
  const parsed = parseYoutubeLines(
    [
      "# my best videos",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtu.be/abcdefghijk?t=30  # shorts style",
      "",
      "https://www.youtube.com/shorts/12345678901, https://youtu.be/dQw4w9WgXcQ",
      "https://example.com/watch?v=dQw4w9WgXcQ",
      "not a link",
    ].join("\n"),
  );
  assert.deepEqual(parsed.links, [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/watch?v=abcdefghijk",
    "https://www.youtube.com/watch?v=12345678901",
  ]);
  assert.equal(parsed.duplicates, 1, "the repeated video id is counted once");
  assert.equal(parsed.invalid.length, 2, "non-YouTube tokens are reported, not imported");
  assert.deepEqual(parseYoutubeLines("# only comments\n\n"), { links: [], invalid: [], duplicates: 0 });
});

test("drop-folder thumbnail names become safe URLs and titles", () => {
  assert.equal(isImageFileName("tokyo-night.jpg"), true);
  assert.equal(isImageFileName("Cover.PNG"), true);
  assert.equal(isImageFileName("art.webp"), true);
  assert.equal(isImageFileName("photo.avif"), true);
  assert.equal(isImageFileName("_READ-ME.txt"), false);
  assert.equal(isImageFileName(".gitkeep"), false);
  assert.equal(isImageFileName("clip.mp4"), false);
  assert.equal(isImageFileName("sub/dir.jpg"), false);
  assert.equal(isSafeImageName("my_cover.webp"), true);
  assert.equal(isSafeImageName("Tokyo Night (final)!!.png"), false);
  assert.equal(safeThumbnailName("my_cover.webp"), "my_cover.webp", "already-safe names are kept as-is");
  assert.equal(safeThumbnailName("Tokyo Night (final)!!.PNG"), "tokyo-night-final.png");
  assert.equal(safeThumbnailName("Café — teaser 2.jpeg"), "cafe-teaser-2.jpg");
  assert.equal(safeThumbnailName("🔥🔥.png"), "cover.png", "emoji-only names fall back to a usable slug");
  const taken = new Set(["cover.png", "cover-2.png"]);
  assert.equal(uniqueThumbnailName("cover.png", taken), "cover-3.png");
  assert.equal(uniqueThumbnailName("Cover.png", taken), "Cover.png", "case-different safe names are distinct");
  assert.equal(uniqueThumbnailName("fresh.png", taken), "fresh.png");
  assert.equal(thumbnailPath("Tokyo Night.png"), "/thumbnails/tokyo-night.png");
});

test("camera math helpers stay inside their documented ranges", () => {
  assert.equal(clamp(-3, 0, 10), 0);
  assert.equal(clamp(4, 0, 10), 4);
  assert.equal(clamp(40, 0, 10), 10);

  assert.equal(damp(2, 10, 8, 0), 2, "zero time means no movement");
  const stepped = damp(2, 10, 8, 0.016);
  assert.ok(stepped > 2 && stepped < 10, "a frame moves partway toward the target");
  assert.ok(damp(2, 10, 8, 0.9) > stepped);
  assert.ok(Math.abs(damp(2, 10, 8, 5) - 10) < 1e-6, "a long interval converges on the target");

  assert.equal(smoothstep(0), 0);
  assert.equal(smoothstep(1), 1);
  assert.equal(smoothstep(0.5), 0.5);
  assert.equal(smoothstep(-1), 0);
  assert.equal(smoothstep(4), 1);

  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.ok(easeOutCubic(0.5) > 0.5, "ease-out front-loads the motion");
  assert.equal(easeOutCubic(2), 1);

  const [pos0, vel0] = springStep(0, 0, 1, 120, 18, 0);
  assert.ok(pos0 > 0 && pos0 < 0.2, "spring advances a small first step from rest");
  assert.ok(vel0 > 0);
  const [posBig, velBig] = springStep(0, 0, 1, 120, 18, 10);
  const [posMax, velMax] = springStep(0, 0, 1, 120, 18, 1 / 30);
  assert.equal(posBig, posMax, "dt is clamped to 1/30 so long stalls cannot explode");
  assert.equal(velBig, velMax);
  let p = 0;
  let v = 0;
  for (let i = 0; i < 120; i += 1) [p, v] = springStep(p, v, 1, 120, 18, 1 / 60);
  assert.ok(Math.abs(p - 1) < 0.02, "spring settles on its target");
});

test("camera readouts format aperture, distance and timecode like a viewfinder", () => {
  assert.equal(normalizeAperture(undefined, "f/2.8"), "f/2.8");
  assert.equal(normalizeAperture("  ", "f/2.8"), "f/2.8");
  assert.equal(normalizeAperture("F/1.8", "f/2.8"), "f/1.8");
  assert.equal(normalizeAperture("2.8", "f/2.8"), "f/2.8");
  assert.equal(normalizeAperture("4", "f/2.8"), "f/4");
  assert.equal(normalizeAperture("0", "f/2.8"), "f/2.8");
  assert.equal(normalizeAperture("wide open", "f/2.8"), "f/2.8");

  assert.equal(formatFocusDistance(1.156), "1.16 m");
  assert.equal(formatFocusDistance(0), "0.00 m");
  assert.equal(formatFocusDistance(-4), "0.00 m");
  assert.equal(formatFocusDistance(250), "99.00 m");

  assert.equal(formatTimecode(0), "00:00:00:00");
  assert.equal(formatTimecode(61.52), "00:01:01:13");
  assert.equal(formatTimecode(3661), "01:01:01:00");
  assert.equal(formatTimecode(36000), "10:00:00:00");
  assert.equal(formatTimecode(-5), "00:00:00:00");
});

test("camera scroll locator picks the section crossed by the focus line", () => {
  const sections = [
    { top: 0, height: 1000 },
    { top: 1000, height: 1000 },
    { top: 2000, height: 800 },
  ];
  assert.deepEqual(locateSection([], 500, 1000), { index: 0, progress: 0 });

  const atTop = locateSection(sections, 0, 1000);
  assert.equal(atTop.index, 0);
  assert.ok(Math.abs(atTop.progress - 0.52) < 1e-9, "focus line sits at 52% of the viewport");

  const midSecond = locateSection(sections, 980, 1000);
  assert.equal(midSecond.index, 1);
  assert.ok(Math.abs(midSecond.progress - 0.5) < 1e-9);

  const ended = locateSection(sections, 4000, 1000);
  assert.deepEqual(ended, { index: 2, progress: 1 }, "past the last section clamps to its end");
});

test("camera focus distance and brackets react to subject size and stay on screen", () => {
  const scene = { distance: 1 };
  const full = focusDistanceFor({ left: 0, top: 0, width: 1280, height: 720 }, 1280, 720, scene);
  assert.equal(full, 1, "a full-frame centred subject keeps the base distance");
  const small = focusDistanceFor({ left: 620, top: 340, width: 40, height: 40 }, 1280, 720, scene);
  const sizeNorm = Math.sqrt((40 * 40) / (1280 * 720));
  const expectedSmall = Math.round((scene.distance + (1 - sizeNorm / 0.42) * 1.55) * 100) / 100;
  assert.equal(small, expectedSmall, "a tiny centred subject pulls focus all the way back");
  assert.ok(small > full + 1, "tiny subjects read much farther than full-frame ones");
  const corner = focusDistanceFor({ left: 0, top: 0, width: 1280, height: 360 }, 1280, 720, scene);
  assert.ok(corner > 1, "off-centre and wide subjects read farther away");

  const vw = 1280;
  const vh = 720;
  for (const rect of [
    { left: 0, top: 0, width: 100, height: 50 },
    { left: vw + 400, top: vh + 300, width: 100, height: 50 },
    { left: 600, top: 300, width: 2000, height: 2000 },
  ]) {
    const b = bracketFor(rect, vw, vh, 12);
    assert.ok(b.x >= 12, "bracket keeps the left margin");
    assert.ok(b.y >= 46, "bracket leaves room for its top labels");
    assert.ok(b.x + b.w <= vw - 12, "bracket keeps the right margin");
    assert.ok(b.y + b.h <= vh - 12, "bracket keeps the bottom margin");
    assert.ok(b.w >= 64 && b.h >= 46, "bracket never shrinks below its minimum size");
  }
  assert.deepEqual(bracketFor({ left: 0, top: 0, width: 100, height: 50 }, vw, vh, 12), {
    x: 12,
    y: 46,
    w: 100,
    h: 46,
  });

  const centre = magneticOffset(640, 360, { left: 600, top: 340, width: 80, height: 40 }, 1);
  assert.deepEqual(centre, { x: 0, y: 0, rx: 0, ry: 0 });
  const right = magneticOffset(680, 360, { left: 600, top: 340, width: 80, height: 40 }, 1);
  assert.deepEqual(right, { x: 11, y: 0, rx: 0, ry: 7.5 });
  const far = magneticOffset(9999, 360, { left: 600, top: 340, width: 80, height: 40 }, 5);
  assert.equal(far.x, 30.8, "pull is clamped to 1.4x and strength to 2x");
});

test("camera quality picker and focus labels cover every device and target", () => {
  assert.equal(pickQuality({ cores: 1, coarse: false, reduce: true, dpr: 2, width: 1600 }), "balanced");
  assert.equal(pickQuality({ cores: 2, coarse: false, reduce: false, dpr: 2, width: 1600 }), "lite");
  assert.equal(pickQuality({ cores: 8, memory: 1, coarse: false, reduce: false, dpr: 1, width: 1600 }), "lite");
  assert.equal(pickQuality({ cores: 8, memory: 8, coarse: true, reduce: false, dpr: 3, width: 1600 }), "balanced");
  assert.equal(pickQuality({ cores: 8, memory: 8, coarse: false, reduce: false, dpr: 2, width: 500 }), "balanced");
  assert.equal(pickQuality({ cores: 8, memory: 8, coarse: false, reduce: false, dpr: 1, width: 1600 }), "high");
  assert.equal(pickQuality({ cores: 8, memory: 8, coarse: false, reduce: false, dpr: 0.8, width: 1600 }), "balanced");
  assert.equal(pickQuality({ cores: 4, memory: 16, coarse: false, reduce: false, dpr: 1, width: 1600 }), "balanced");

  assert.equal(degradeQuality("high", 50), "lite");
  assert.equal(degradeQuality("balanced", 50), "lite");
  assert.equal(degradeQuality("high", 30), "balanced");
  assert.equal(degradeQuality("balanced", 36), "balanced");
  assert.equal(degradeQuality("lite", 31), "lite");
  assert.equal(degradeQuality("high", 24), "high");

  for (const kind of FOCUS_KINDS) {
    const label = defaultFocusLabel(kind);
    assert.ok(label.length > 0 && label !== "Subject", `${kind} has its own label`);
  }
  assert.equal(defaultFocusLabel("something-else"), "Subject");

  for (const id of Object.keys(CAMERA_SCENES)) {
    const scene = sceneFor(id);
    assert.equal(scene.id, id);
    assert.ok(scene.lens > 0, `${id} has a positive focal length`);
    assert.match(scene.aperture, /^f\/\d/, `${id} has an aperture readout`);
    assert.ok(scene.distance > 0 && scene.zoom > 0, `${id} has usable optics`);
  }
  assert.equal(sceneFor("missing"), DEFAULT_SCENE);
  assert.equal(sceneFor(undefined), DEFAULT_SCENE);
});
