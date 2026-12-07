#!/usr/bin/env node
// Captures annotated changelog screenshots from the LOCAL DEMO and writes the entry's `steps`.
//
//   npm run dev -- --port 5181                     (no Supabase env → demo data)
//   node scripts/changelog-shot.mjs shots.json --write
//
// The repository is public: screenshots must never show real workspaces, so the script only
// talks to localhost and refuses to run unless the app reports the local demo.
// Spec format: docs/CHANGELOG_ENTRIES.md → "Screenshot spec".
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [specPath, ...flags] = process.argv.slice(2);
if (!specPath) {
  console.error("Usage: node scripts/changelog-shot.mjs <spec.json> [--write]");
  process.exit(2);
}
const spec = JSON.parse(readFileSync(resolve(specPath), "utf8"));
const id = spec.id;
if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(id ?? "")) throw new Error(`Invalid entry id "${id}" (YYYY-MM-DD-slug)`);
const baseUrl = new URL(spec.baseUrl ?? "http://127.0.0.1:5181");
if (!["localhost", "127.0.0.1", "[::1]"].includes(baseUrl.hostname))
  throw new Error(`Screenshots only come from the local demo, not ${baseUrl.host}.`);
const viewport = spec.viewport ?? { width: 1440, height: 900 };
const scale = spec.scale ?? 2;
const quality = spec.quality ?? 84;

const outDir = join(root, "public", "changelog", id);
const browser = await chromium.launch({ channel: process.env.CHANGELOG_CHROME_CHANNEL ?? "chrome", headless: true });
try {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, locale: "de-AT", timezoneId: "Europe/Vienna", reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(new URL("/", baseUrl).href, { waitUntil: "networkidle" });
  if (!(await page.getByText("Lokale Demo", { exact: false }).count()))
    throw new Error("The page is not the local demo (expected the 'Lokale Demo' status). Start the dev server without Supabase env.");

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const steps = [];
  for (const [index, shot] of spec.shots.entries()) {
    // "continue": true keeps the page as the previous shot left it (e.g. after setting a value).
    if (!shot.continue) {
      await page.goto(new URL(shot.path ?? "/", baseUrl).href, { waitUntil: "networkidle" });
      await page.evaluate(() => localStorage.clear());
      await page.reload({ waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
    }
    for (const action of shot.actions ?? []) await run(page, action);
    const hide = [...(spec.hide ?? []), ...(shot.hide ?? [])];
    const hidden = hide.length ? await page.addStyleTag({ content: `${hide.join(",")}{visibility:hidden!important}` }) : null;
    await page.waitForTimeout(shot.settle ?? 400);

    const annotations = [];
    for (const annotation of shot.annotations ?? []) annotations.push(await measure(page, annotation));
    const file = `step-${index + 1}.jpg`;
    await page.screenshot({ path: join(outDir, file), type: "jpeg", quality, animations: "disabled", caret: "hide" });
    await hidden?.evaluate((node) => node.remove());
    steps.push({
      image: `/changelog/${id}/${file}`,
      width: viewport.width,
      height: viewport.height,
      alt: shot.alt,
      title: shot.title,
      text: shot.text,
      ...(annotations.length ? { annotations } : {}),
    });
    console.error(`✓ ${file}  ${annotations.length} markings`);
  }

  if (flags.includes("--write")) {
    const entryPath = join(root, "src", "features", "changelog", "entries", `${id}.json`);
    if (!existsSync(entryPath)) throw new Error(`Write the entry first: ${entryPath}`);
    const entry = JSON.parse(readFileSync(entryPath, "utf8"));
    writeFileSync(entryPath, JSON.stringify({ ...entry, steps }, null, 2) + "\n");
    console.error(`✓ steps written to ${entryPath}`);
  } else {
    console.log(JSON.stringify(steps, null, 2));
  }
} finally {
  await browser.close();
}

async function run(page, action) {
  if (action.click) return page.locator(action.click).first().click();
  if (action.hover) return page.locator(action.hover).first().hover();
  if (action.fill) return page.locator(action.fill[0]).first().fill(action.fill[1]);
  if (action.press) return page.keyboard.press(action.press);
  if (action.waitFor) return page.locator(action.waitFor).first().waitFor({ state: "visible" });
  if (action.wait) return page.waitForTimeout(action.wait);
  if (action.scrollIntoView) return page.locator(action.scrollIntoView).first().scrollIntoViewIfNeeded();
  throw new Error(`Unknown action ${JSON.stringify(action)}`);
}

/** Union of the selected elements (or a CSS-pixel rect), padded, as fractions of the viewport. */
async function measure(page, annotation) {
  const selectors = annotation.selectors ?? (annotation.selector ? [annotation.selector] : []);
  let box = annotation.rect ?? null;
  for (const selector of selectors) {
    const found = await page.locator(selector).first().boundingBox();
    if (!found) throw new Error(`Annotation target not visible: ${selector}`);
    box = box ? union(box, { x: found.x, y: found.y, w: found.width, h: found.height }) : { x: found.x, y: found.y, w: found.width, h: found.height };
  }
  if (!box) throw new Error(`Annotation "${annotation.label}" needs selector(s) or rect`);
  const shape = annotation.shape ?? "box";
  const pad = annotation.pad ?? (shape === "circle" ? 6 : 8);
  let { x, y, w, h } = box;
  if (shape === "circle") {
    // The ellipse that passes through the element's corners, plus padding.
    const cx = x + w / 2;
    const cy = y + h / 2;
    w = w * Math.SQRT2;
    h = h * Math.SQRT2;
    x = cx - w / 2;
    y = cy - h / 2;
  }
  x -= pad;
  y -= pad;
  w += pad * 2;
  h += pad * 2;
  const left = Math.max(0, x);
  const top = Math.max(0, y);
  const right = Math.min(viewport.width, x + w);
  const bottom = Math.min(viewport.height, y + h);
  const round = (value) => Math.round(value * 10000) / 10000;
  return {
    shape,
    x: round(left / viewport.width),
    y: round(top / viewport.height),
    w: round((right - left) / viewport.width),
    h: round((bottom - top) / viewport.height),
    label: annotation.label,
    ...(annotation.text ? { text: annotation.text } : {}),
  };
}

function union(a, b) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}
