#!/usr/bin/env node
// Captures changelog screenshots from a LOCAL app with the markings drawn INTO the image
// (green circle/box, numbered marker, light spotlight) and writes the entry's `steps`.
// The JSON keeps only the explanations (label/text); the app shows them beside and below the image.
//
//   npm run dev -- --port 5181                     (no Supabase env → demo data)
//   node scripts/changelog-shot.mjs shots.json --write
//
// Screenshots never show production data, so the script only talks to localhost. For SIMPL
// (the default) it also refuses to run unless the app reports the local demo; for another
// product ("app" in the spec) the start page ("/" or the spec's "startPath") must show the spec's "expect" text.
// Spec format: docs/CHANGELOG_ENTRIES.md → "Screenshot spec".
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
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
  throw new Error(`Screenshots only come from a local app, not ${baseUrl.host}.`);
// SIMPL by default; another product names itself and a text its start page shows.
const isSimpl = !spec.app || spec.app === "SIMPL";
if (!isSimpl && !spec.expect) throw new Error(`"expect" is required for app "${spec.app}" (a text its start page shows).`);
// The SIMPL demo starts each shot from clean storage; another product keeps its local login unless told otherwise.
const resetStorage = spec.resetStorage ?? isSimpl;
const viewport = spec.viewport ?? { width: 1440, height: 900 };
const scale = spec.scale ?? 2;
const quality = spec.quality ?? 84;
const MARKER = 13; // number badge radius in CSS px
const MARKER_CORNERS = ["top-left", "top-right", "bottom-left", "bottom-right"];

const outDir = join(root, "public", "changelog", id);
const browser = await chromium.launch({ channel: process.env.CHANGELOG_CHROME_CHANNEL ?? "chrome", headless: true });
try {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, locale: "de-AT", timezoneId: "Europe/Vienna", reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(new URL(isSimpl ? "/" : spec.startPath ?? "/", baseUrl).href, { waitUntil: "networkidle" });
  if (isSimpl && !(await page.getByText("Lokale Demo", { exact: false }).count()))
    throw new Error("The page is not the local demo (expected the 'Lokale Demo' status). Start the dev server without Supabase env.");
  if (!isSimpl && !(await page.getByText(spec.expect, { exact: false }).count()))
    throw new Error(`The page at ${baseUrl.host} does not show "${spec.expect}" — is ${spec.app} running there?`);

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const steps = [];
  for (const [index, shot] of spec.shots.entries()) {
    // "continue": true keeps the page as the previous shot left it (e.g. after setting a value).
    if (!shot.continue) {
      await page.goto(new URL(shot.path ?? "/", baseUrl).href, { waitUntil: "networkidle" });
      if (resetStorage) {
        await page.evaluate(() => localStorage.clear());
        await page.reload({ waitUntil: "networkidle" });
      }
      await page.evaluate(() => document.fonts.ready);
    }
    for (const action of shot.actions ?? []) await run(page, action);
    const hide = [...(spec.hide ?? []), ...(shot.hide ?? [])];
    const hidden = hide.length ? await page.addStyleTag({ content: `${hide.join(",")}{visibility:hidden!important}` }) : null;
    await page.waitForTimeout(shot.settle ?? 400);

    const marks = [];
    for (const annotation of shot.annotations ?? []) marks.push(await measure(page, annotation));
    placeMarkers(marks);
    const overlay = marks.length ? await drawMarks(page, marks) : null;
    const file = `step-${index + 1}.jpg`;
    await page.screenshot({ path: join(outDir, file), type: "jpeg", quality, animations: "disabled", caret: "hide" });
    await overlay?.evaluate((node) => node.remove());
    await hidden?.evaluate((node) => node.remove());
    steps.push({
      image: `/changelog/${id}/${file}`,
      width: viewport.width,
      height: viewport.height,
      alt: shot.alt,
      title: shot.title,
      text: shot.text,
      ...(marks.length
        ? {
            annotations: marks.map(({ label, text }) => ({ label, ...(text ? { text } : {}) })),
            focus: focusArea(marks),
          }
        : {}),
    });
    console.error(`✓ ${file}  ${marks.length} markings drawn into the image`);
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
  if (action.upload) return page.locator(action.upload[0]).first().setInputFiles(fixtureFile(action.upload[1]));
  throw new Error(`Unknown action ${JSON.stringify(action)}`);
}

/** Upload files must be synthetic test files kept in scripts/changelog-shots/fixtures/. */
function fixtureFile(name) {
  const fixtures = join(root, "scripts", "changelog-shots", "fixtures");
  const file = resolve(fixtures, String(name ?? ""));
  if (!file.startsWith(fixtures + sep) || !existsSync(file))
    throw new Error(`Upload files must exist in scripts/changelog-shots/fixtures/, not "${name}".`);
  return file;
}

/** Union of the selected elements (or a CSS-pixel rect), padded, in CSS pixels. */
async function measure(page, annotation) {
  const selectors = annotation.selectors ?? (annotation.selector ? [annotation.selector] : []);
  let box = annotation.rect ?? null;
  for (const selector of selectors) {
    const found = await page.locator(selector).first().boundingBox();
    if (!found) throw new Error(`Annotation target not visible: ${selector}`);
    box = box ? union(box, { x: found.x, y: found.y, w: found.width, h: found.height }) : { x: found.x, y: found.y, w: found.width, h: found.height };
  }
  if (!box) throw new Error(`Annotation "${annotation.label}" needs selector(s) or rect`);
  if (!annotation.label) throw new Error("Every annotation needs a label (1–3 words)");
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
  // Keep the stroke fully inside the screenshot.
  const inset = 4;
  const left = Math.max(inset, x);
  const top = Math.max(inset, y);
  const right = Math.min(viewport.width - inset, x + w);
  const bottom = Math.min(viewport.height - inset, y + h);
  const corner = annotation.marker;
  if (corner && !MARKER_CORNERS.includes(corner)) throw new Error(`"marker" must be one of ${MARKER_CORNERS.join(", ")}`);
  return { shape, x: left, y: top, w: right - left, h: bottom - top, label: annotation.label, text: annotation.text, corner };
}

/** Puts each number on its marking (box: a corner, circle: a point on the ellipse) without overlapping. */
function placeMarkers(marks) {
  const placed = [];
  const clampX = (v) => Math.min(viewport.width - MARKER - 4, Math.max(MARKER + 4, v));
  const clampY = (v) => Math.min(viewport.height - MARKER - 4, Math.max(MARKER + 4, v));
  for (const mark of marks) {
    const { x, y, w, h } = mark;
    const candidates =
      mark.shape === "circle"
        ? [225, 315, 135, 45, 270, 180].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return { x: x + w / 2 + (w / 2) * Math.cos(rad), y: y + h / 2 + (h / 2) * Math.sin(rad) };
          })
        : [
            { x, y },
            { x: x + w, y },
            { x, y: y + h },
            { x: x + w, y: y + h },
          ];
    // "marker": "top-right" etc. moves the number to that corner of a box when the default corner would cover text.
    if (mark.shape !== "circle" && mark.corner) candidates.unshift(candidates.splice(MARKER_CORNERS.indexOf(mark.corner), 1)[0]);
    const options = candidates.map((point) => ({ x: clampX(point.x), y: clampY(point.y) }));
    const free = options.find((point) => placed.every((other) => Math.hypot(point.x - other.x, point.y - other.y) >= MARKER * 2 + 6));
    mark.marker = free ?? options[0];
    placed.push(mark.marker);
  }
}

/** Draws circles/boxes, numbers and a soft spotlight into the page so they are part of the screenshot. */
async function drawMarks(page, marks) {
  return page.evaluateHandle(
    ({ marks, width, height, marker }) => {
      const ns = "http://www.w3.org/2000/svg";
      const el = (tag, attrs, parent) => {
        const node = document.createElementNS(ns, tag);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
        parent?.appendChild(node);
        return node;
      };
      const shape = (mark, attrs, parent) =>
        mark.shape === "circle"
          ? el("ellipse", { cx: mark.x + mark.w / 2, cy: mark.y + mark.h / 2, rx: mark.w / 2, ry: mark.h / 2, ...attrs }, parent)
          : el("rect", { x: mark.x, y: mark.y, width: mark.w, height: mark.h, rx: Math.min(10, mark.w / 4, mark.h / 4), ...attrs }, parent);
      const svg = el("svg", { width, height, viewBox: `0 0 ${width} ${height}` });
      svg.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;overflow:visible";
      const defs = el("defs", {}, svg);
      const soft = el("filter", { id: "cl-soft", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
      el("feGaussianBlur", { stdDeviation: 6 }, soft);
      const shadow = el("filter", { id: "cl-shadow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
      el("feDropShadow", { dx: 0, dy: 2, stdDeviation: 2.5, "flood-color": "#0d2a1c", "flood-opacity": 0.35 }, shadow);
      const mask = el("mask", { id: "cl-mask" }, defs);
      el("rect", { width, height, fill: "white" }, mask);
      const holes = el("g", { filter: "url(#cl-soft)" }, mask);
      for (const mark of marks) shape(mark, { fill: "black" }, holes);
      el("rect", { width, height, fill: "#13261c", opacity: 0.2, mask: "url(#cl-mask)" }, svg);
      for (const mark of marks) {
        shape(mark, { fill: "none", stroke: "#fff", "stroke-width": 6.5, opacity: 0.95 }, svg);
        shape(mark, { fill: "none", stroke: "#2f8a5f", "stroke-width": 2.75 }, svg);
      }
      const font = getComputedStyle(document.body).fontFamily;
      marks.forEach((mark, i) => {
        const g = el("g", { filter: "url(#cl-shadow)" }, svg);
        el("circle", { cx: mark.marker.x, cy: mark.marker.y, r: marker, fill: "#2f8a5f", stroke: "#fff", "stroke-width": 2.5 }, g);
        const label = el("text", { x: mark.marker.x, y: mark.marker.y, fill: "#fff", "text-anchor": "middle", "dominant-baseline": "central", "font-size": 13, "font-weight": 700, "font-family": font }, g);
        label.textContent = String(i + 1);
      });
      // An open modal <dialog> sits in the top layer above <body>; draw inside it so the markings stay visible.
      const modal = [...document.querySelectorAll("dialog[open]")].filter((node) => node.matches(":modal")).pop();
      (modal ?? document.body).appendChild(svg);
      return svg;
    },
    { marks, width: viewport.width, height: viewport.height, marker: MARKER },
  );
}

/** Union of all markings as fractions of the screenshot (crops the list thumbnail). */
function focusArea(marks) {
  const area = marks.slice(1).reduce((acc, mark) => union(acc, mark), { x: marks[0].x, y: marks[0].y, w: marks[0].w, h: marks[0].h });
  const round = (value) => Math.round(value * 10000) / 10000;
  return {
    x: round(area.x / viewport.width),
    y: round(area.y / viewport.height),
    w: round(area.w / viewport.width),
    h: round(area.h / viewport.height),
  };
}

function union(a, b) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}
