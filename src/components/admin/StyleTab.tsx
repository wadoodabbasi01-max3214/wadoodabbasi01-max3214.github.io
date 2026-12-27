"use client";

import { useRef, useState } from "react";
import { ImagePlus, MousePointer2, Palette, Wrench } from "lucide-react";
import type { Settings, StatItem, UploadResult, WorkItem } from "@/lib/types";
import { CURSOR_COLORS, CURSOR_STYLES, TOOL_IDS, TOOL_LABELS, normalizeCursorStyle } from "@/lib/customize";
import {
  ACCENTS,
  THEMES,
  contrastRatio,
  ensureContrast,
  getTheme,
  isHexColor,
  themeStyle,
} from "@/lib/theme";
import { cx } from "@/lib/utils";
import ThumbVisual from "@/components/site/ThumbVisual";
import { Field, SectionHead, Switch } from "./admin-ui";
import styles from "./admin.module.css";

type StyleTabProps = {
  settings: Settings;
  work: WorkItem[];
  patchSettings: (patch: Partial<Settings>) => void;
  patchStat: (index: number, patch: Partial<StatItem>) => void;
  uploadImage: (file: File) => Promise<UploadResult>;
  onNotify: (message: string, tone?: "success" | "error") => void;
};

export default function StyleTab({
  settings,
  work,
  patchSettings,
  patchStat,
  uploadImage,
  onNotify,
}: StyleTabProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const onLogoFile = async (file: File | undefined) => {
    if (!file || logoBusy) return;
    setLogoBusy(true);
    const result = await uploadImage(file);
    setLogoBusy(false);
    if ("url" in result) {
      patchSettings({ logo: result.url });
      onNotify("Logo updated. Publish to make it live.", "success");
    } else {
      onNotify(result.error, "error");
    }
  };
  const toggleTool = (id: (typeof TOOL_IDS)[number]) => {
    const has = settings.tools.includes(id);
    patchSettings({ tools: has ? settings.tools.filter((tool) => tool !== id) : [...settings.tools, id] });
  };
  const theme = getTheme(settings.theme);
  const accent = isHexColor(settings.accent) ? settings.accent : "#8B6CFF";
  const rawContrast = contrastRatio(accent, theme.bg);
  const safeAccentText = ensureContrast(accent, theme.bg, 4.5);
  const previewCover = work.find((item) => item.visible) ?? work[0] ?? null;
  const previewStats = settings.stats.slice(0, 3);

  return (
    <div>
      <SectionHead
        index="04"
        title="Style and words"
        description="Everything here updates the live preview immediately. Press Publish in the top bar to send it to the site."
      />

      <div className={styles.previewStage} style={themeStyle(settings)} aria-label="Live preview of your site theme">
        {settings.grain ? <span className={styles.previewGrain} aria-hidden="true" /> : null}
        <span className={styles.previewOrb} aria-hidden="true" />
        <div className={styles.previewCopy}>
          <span className={styles.previewPill}>{settings.eyebrow || "Thumbnail portfolio"}</span>
          <p className={styles.previewHeadline}>
            {settings.headline || "Thumbnails built to"} <span>{settings.headlineAccent}</span>
          </p>
          <p className={styles.previewBody}>{settings.body}</p>
          <div className={styles.previewActions}>
            <span className={cx(styles.previewBtn, styles.previewBtnAccent)}>{settings.ctaLabel || "See the thumbnails"}</span>
            {settings.ctaSecondary ? (
              <span className={cx(styles.previewBtn, styles.previewBtnGlass)}>{settings.ctaSecondary}</span>
            ) : null}
          </div>
        </div>
        {previewCover ? (
          <div className={styles.previewCover}>
            <ThumbVisual item={previewCover} size="ribbon" chrome={false} />
          </div>
        ) : null}
        {previewStats.length > 0 ? (
          <div className={styles.previewStats} aria-hidden="true">
            {previewStats.map((stat, index) => (
              <span key={`${stat.label}-${index}`}>
                <strong>{stat.value}</strong>
                {stat.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div className={styles.styleSections}>
        <section className={styles.panelCard} aria-labelledby="style-palette">
          <div className={styles.panelHead}>
            <span className={styles.panelIcon} aria-hidden="true">
              <Palette size={17} />
            </span>
            <div>
              <h3 id="style-palette">Palette</h3>
              <p>Pick the stage colour and one loud accent. Text contrast is checked automatically.</p>
            </div>
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Stage background</span>
            <div className={styles.swatchGrid} role="group" aria-label="Stage background">
              {THEMES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={cx(styles.themeSwatch, settings.theme === option.id && styles.swatchActive)}
                  aria-pressed={settings.theme === option.id}
                  onClick={() => patchSettings({ theme: option.id })}
                >
                  <span className={styles.themeChip} style={{ background: option.bg }}>
                    <i style={{ background: option.surface }} />
                    <i style={{ background: option.text }} />
                    <i style={{ background: accent }} />
                  </span>
                  <span>{option.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Accent colour</span>
            <div className={styles.accentRow} role="group" aria-label="Accent colour">
              {ACCENTS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={cx(styles.accentSwatch, accent.toUpperCase() === option.hex && styles.accentSwatchActive)}
                  style={{ background: option.hex }}
                  aria-pressed={accent.toUpperCase() === option.hex}
                  aria-label={option.name}
                  title={option.name}
                  onClick={() => patchSettings({ accent: option.hex })}
                />
              ))}
              <label className={styles.customAccent}>
                <input
                  type="color"
                  value={accent}
                  aria-label="Custom accent colour"
                  onChange={(event) => patchSettings({ accent: event.target.value.toUpperCase() })}
                />
                <span>Custom</span>
              </label>
            </div>
            <p className={styles.contrastNote}>
              <span
                className={cx(styles.contrastDot, rawContrast >= 4.5 ? styles.contrastPass : styles.contrastWarn)}
                aria-hidden="true"
              />
              Accent on stage: <strong>{rawContrast.toFixed(1)}:1</strong>{" "}
              {rawContrast >= 4.5
                ? "— readable."
                : `— faint as text, so accent text is lightened to ${safeAccentText} for readability. Buttons keep your exact colour.`}
            </p>
          </div>

          <div className={styles.rangeGrid}>
            <div className={styles.rangeRow}>
              <label htmlFor="style-glow">
                Glow intensity <output htmlFor="style-glow">{settings.glow}%</output>
              </label>
              <input
                id="style-glow"
                type="range"
                min={0}
                max={100}
                step={1}
                value={settings.glow}
                onChange={(event) => patchSettings({ glow: Number(event.target.value) })}
              />
            </div>
            <div className={styles.rangeRow}>
              <label htmlFor="style-speed">
                Ribbon speed <output htmlFor="style-speed">{settings.ribbonSpeed}</output>
              </label>
              <input
                id="style-speed"
                type="range"
                min={10}
                max={100}
                step={1}
                value={settings.ribbonSpeed}
                onChange={(event) => patchSettings({ ribbonSpeed: Number(event.target.value) })}
              />
            </div>
          </div>

          <div className={styles.switchList}>
            <Switch
              checked={settings.ribbons}
              onChange={(next) => patchSettings({ ribbons: next })}
              label="Drifting thumbnail ribbons behind the hero"
            />
            <Switch
              checked={settings.grain}
              onChange={(next) => patchSettings({ grain: next })}
              label="Subtle film grain over the page"
            />
            <Switch
              checked={settings.showReveals}
              onChange={(next) => patchSettings({ showReveals: next })}
              label="Show the before / after section"
            />
            <Switch
              checked={settings.analytics}
              onChange={(next) => patchSettings({ analytics: next })}
              label="Count page views (anonymous totals, no cookies)"
            />
          </div>
        </section>

        <section className={styles.panelCard} aria-labelledby="style-copy">
          <div className={styles.panelHead}>
            <span className={styles.panelIndex} aria-hidden="true">
              Aa
            </span>
            <div>
              <h3 id="style-copy">Hero words</h3>
              <p>Keep it short and punchy. The headline is split into a plain line and an accent line.</p>
            </div>
          </div>

          <div className={styles.fieldsGrid}>
            <div className={styles.fieldPair}>
              <Field label="Site name" htmlFor="style-site-name">
                <input
                  id="style-site-name"
                  className={styles.input}
                  value={settings.siteName}
                  maxLength={30}
                  onChange={(event) => patchSettings({ siteName: event.target.value })}
                />
              </Field>
              <Field label="Eyebrow pill" htmlFor="style-eyebrow">
                <input
                  id="style-eyebrow"
                  className={styles.input}
                  value={settings.eyebrow}
                  maxLength={40}
                  onChange={(event) => patchSettings({ eyebrow: event.target.value })}
                />
              </Field>
            </div>
            <div className={styles.fieldPair}>
              <Field label="Headline line 1" htmlFor="style-headline">
                <input
                  id="style-headline"
                  className={styles.input}
                  value={settings.headline}
                  maxLength={48}
                  onChange={(event) => patchSettings({ headline: event.target.value })}
                />
              </Field>
              <Field label="Headline line 2 (accent)" htmlFor="style-headline-accent">
                <input
                  id="style-headline-accent"
                  className={styles.input}
                  value={settings.headlineAccent}
                  maxLength={48}
                  onChange={(event) => patchSettings({ headlineAccent: event.target.value })}
                />
              </Field>
            </div>
            <Field label="Intro sentence" htmlFor="style-body" hint="One or two short lines work best.">
              <textarea
                id="style-body"
                className={styles.textarea}
                rows={3}
                maxLength={220}
                value={settings.body}
                onChange={(event) => patchSettings({ body: event.target.value })}
              />
            </Field>
            <div className={styles.fieldPair}>
              <Field label="Primary button" htmlFor="style-cta">
                <input
                  id="style-cta"
                  className={styles.input}
                  value={settings.ctaLabel}
                  maxLength={24}
                  onChange={(event) => patchSettings({ ctaLabel: event.target.value })}
                />
              </Field>
              <Field label="Secondary button" htmlFor="style-cta-secondary">
                <input
                  id="style-cta-secondary"
                  className={styles.input}
                  value={settings.ctaSecondary}
                  maxLength={24}
                  onChange={(event) => patchSettings({ ctaSecondary: event.target.value })}
                />
              </Field>
            </div>
            <Field label="Footer note" htmlFor="style-footer-note">
              <input
                id="style-footer-note"
                className={styles.input}
                value={settings.footerNote}
                maxLength={120}
                onChange={(event) => patchSettings({ footerNote: event.target.value })}
              />
            </Field>
          </div>
        </section>

        <section className={styles.panelCard} aria-labelledby="style-brand">
          <div className={styles.panelHead}>
            <span className={styles.panelIcon} aria-hidden="true">
              <ImagePlus size={17} />
            </span>
            <div>
              <h3 id="style-brand">Logo and welcome</h3>
              <p>The round photo used in the welcome animation and the top-left of the site.</p>
            </div>
          </div>
          <div className={styles.logoRow}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.logoPreview} src={settings.logo} alt="Current logo" width={72} height={72} />
            <div className={styles.logoActions}>
              <input
                ref={logoInputRef}
                id="style-logo-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className={styles.hiddenFile}
                onChange={(event) => {
                  void onLogoFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={logoBusy}
                onClick={() => logoInputRef.current?.click()}
              >
                {logoBusy ? "Uploading…" : "Upload new logo"}
              </button>
              {settings.logo !== "/brand/logo.jpg" ? (
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => patchSettings({ logo: "/brand/logo.jpg" })}
                >
                  Use default
                </button>
              ) : null}
            </div>
          </div>
          <div className={styles.switchList}>
            <Switch
              checked={settings.intro}
              onChange={(next) => patchSettings({ intro: next })}
              label="Play the welcome animation (logo spiral, name, fly to the header)"
            />
          </div>
        </section>

        <section className={styles.panelCard} aria-labelledby="style-cursor">
          <div className={styles.panelHead}>
            <span className={styles.panelIcon} aria-hidden="true">
              <MousePointer2 size={17} />
            </span>
            <div>
              <h3 id="style-cursor">Cursor</h3>
              <p>Change the shape your pointer takes on the live site. Turn it off to keep the system pointer.</p>
            </div>
          </div>
          <div className={styles.switchList}>
            <Switch
              checked={settings.cursorEnabled}
              onChange={(next) => patchSettings({ cursorEnabled: next })}
              label="Use a custom cursor skin on the site"
            />
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Cursor style</span>
            <div className={styles.cursorGrid} role="group" aria-label="Cursor style">
              {CURSOR_STYLES.map((option) => {
                const active = normalizeCursorStyle(settings.cursorStyle) === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={cx(styles.cursorOption, active && styles.cursorOptionOn)}
                    aria-pressed={active}
                    onClick={() => patchSettings({ cursorStyle: option.id })}
                  >
                    <span
                      className={styles.cursorDemo}
                      data-kind={option.id}
                      style={{ ["--demo" as string]: settings.cursorColor }}
                      aria-hidden="true"
                    />
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.hint}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Cursor colour</span>
            <div className={styles.accentRow} role="group" aria-label="Cursor colour">
              {CURSOR_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={cx(
                    styles.accentSwatch,
                    settings.cursorColor.toUpperCase() === hex && styles.accentSwatchActive,
                  )}
                  style={{ background: hex }}
                  aria-pressed={settings.cursorColor.toUpperCase() === hex}
                  aria-label={`Cursor colour ${hex}`}
                  onClick={() => patchSettings({ cursorColor: hex })}
                />
              ))}
              <label className={styles.customAccent}>
                <input
                  type="color"
                  value={isHexColor(settings.cursorColor) ? settings.cursorColor : "#FF5A2B"}
                  aria-label="Custom cursor colour"
                  onChange={(event) => patchSettings({ cursorColor: event.target.value.toUpperCase() })}
                />
                <span>Custom</span>
              </label>
            </div>
          </div>
          <div className={styles.rangeGrid}>
            <div className={styles.rangeRow}>
              <label htmlFor="style-cursor-size">
                Cursor size <output htmlFor="style-cursor-size">{settings.cursorSize}px</output>
              </label>
              <input
                id="style-cursor-size"
                type="range"
                min={16}
                max={64}
                step={2}
                value={settings.cursorSize}
                onChange={(event) => patchSettings({ cursorSize: Number(event.target.value) })}
              />
            </div>
          </div>
        </section>

        <section className={styles.panelCard} aria-labelledby="style-tools">
          <div className={styles.panelHead}>
            <span className={styles.panelIcon} aria-hidden="true">
              <Wrench size={17} />
            </span>
            <div>
              <h3 id="style-tools">Tool dock</h3>
              <p>Design apps shown in the glass dock on the main screen. Tap to show or hide each one.</p>
            </div>
          </div>
          <div className={styles.chipWrap} role="group" aria-label="Tools shown on the main screen">
            {TOOL_IDS.map((id) => {
              const on = settings.tools.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  className={cx(styles.toolChip, on && styles.toolChipOn)}
                  aria-pressed={on}
                  onClick={() => toggleTool(id)}
                >
                  {TOOL_LABELS[id]}
                </button>
              );
            })}
          </div>
        </section>

      </div>
    </div>
  );
}
