/**
 * „Zurück zum Board“ does not just close the story: the window blows up. Deliberately far too much.
 * Imperative on purpose (Web Animations): a one-off show of ~3 s that nothing else depends on.
 */
const COLORS = ["#8cac79", "#8ba9cf", "#b095c4", "#d2ac76", "#cf98a3", "#f0cf7a", "#ffffff", "#45c28f", "#f2a7b5", "#ffe066"];
const TONES = ["green", "blue", "purple", "orange", "rose"];
const WORDS = ["KAWUMM!", "BÄM!", "ZACK!", "WUSCH!", "PENG!"];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));

/** Flight with air drag and gravity, as keyframes: offsets in px from the start. */
function flight(vx: number, vy: number, seconds: number, extra: (k: number) => string, gravity = 1500, drag = 0.5, steps = 12): Keyframe[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps;
    const t = k * seconds;
    const reach = drag * (1 - Math.exp(-t / drag));
    const x = vx * reach;
    const y = vy * reach + 0.5 * gravity * t * t;
    return { offset: k, transform: `translate(${x}px, ${y}px) ${extra(k)}`, opacity: k < 0.72 ? 1 : 1 - (k - 0.72) / 0.28 };
  });
}

function away(fromX: number, fromY: number, cx: number, cy: number, speed: number) {
  let dx = fromX - cx;
  let dy = fromY - cy;
  const len = Math.hypot(dx, dy);
  if (len < 8) { const a = rand(0, Math.PI * 2); dx = Math.cos(a); dy = Math.sin(a); } else { dx /= len; dy /= len; }
  const a = Math.atan2(dy, dx) + rand(-0.35, 0.35);
  return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - rand(150, 650) };
}

function el(parent: HTMLElement, className: string, style: Partial<CSSStyleDeclaration> = {}) {
  const node = document.createElement("div");
  node.className = className;
  Object.assign(node.style, style);
  parent.appendChild(node);
  return node;
}

/** The background breaks into glass shards that tumble away in 3D. */
function shatter(stage: HTMLElement) {
  const bg = stage.querySelector<HTMLElement>(".wr-bg");
  if (!bg) return;
  const w = stage.offsetWidth;
  const h = stage.offsetHeight;
  const cols = 4;
  const rows = 7;
  const pts = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (_, c) => {
    const edgeX = c === 0 || c === cols;
    const edgeY = r === 0 || r === rows;
    return [
      (c / cols) * w + (edgeX ? 0 : rand(-0.35, 0.35) * (w / cols)),
      (r / rows) * h + (edgeY ? 0 : rand(-0.35, 0.35) * (h / rows)),
    ];
  }));
  const tris: number[][][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [a, b, d, e] = [pts[r][c], pts[r][c + 1], pts[r + 1][c + 1], pts[r + 1][c]];
    if (Math.random() < 0.5) tris.push([a, b, d], [a, d, e]); else tris.push([a, b, e], [b, d, e]);
  }
  bg.style.visibility = "hidden";
  for (const tri of tris) {
    const xs = tri.map((p) => p[0]);
    const ys = tri.map((p) => p[1]);
    const bx = Math.min(...xs);
    const by = Math.min(...ys);
    const bw = Math.max(...xs) - bx;
    const bh = Math.max(...ys) - by;
    const gx = xs.reduce((s, v) => s + v, 0) / 3;
    const gy = ys.reduce((s, v) => s + v, 0) / 3;
    const shard = el(stage, "wr-shard", {
      left: `${bx}px`, top: `${by}px`, width: `${bw}px`, height: `${bh}px`,
      clipPath: `polygon(${tri.map(([x, y]) => `${x - bx}px ${y - by}px`).join(", ")})`,
      transformOrigin: `${gx - bx}px ${gy - by}px`,
    });
    const copy = bg.cloneNode(true) as HTMLElement;
    Object.assign(copy.style, { visibility: "visible", inset: "auto", left: `${-bx}px`, top: `${-by}px`, width: `${w}px`, height: `${h}px` });
    shard.appendChild(copy);
    const { vx, vy } = away(gx, gy, w / 2, h / 2, rand(900, 2100));
    const spin = rand(-900, 900);
    const axis = `${rand(-1, 1).toFixed(2)}, ${rand(-1, 1).toFixed(2)}, ${rand(0.2, 1).toFixed(2)}`;
    const seconds = rand(1.2, 1.9);
    shard.animate(flight(vx, vy, seconds, (k) => `rotate3d(${axis}, ${spin * k}deg) scale(${1 - k * 0.25})`), { duration: seconds * 1000, fill: "forwards" });
  }
}

/** Everything on the page flies off on its own: words, tiles, buttons, progress bars, arrows. */
function scatter(pieces: HTMLElement[], cx: number, cy: number) {
  for (const piece of pieces) {
    const r = piece.getBoundingClientRect();
    if (!r.width) continue;
    const { vx, vy } = away(r.left + r.width / 2, r.top + r.height / 2, cx, cy, rand(800, 2300));
    const spin = rand(-1080, 1080);
    const seconds = rand(1.3, 2.2);
    // Some pieces come straight at you.
    const grow = Math.random() < 0.3 ? rand(3, 6) : rand(0.6, 1.4);
    piece.animate(flight(vx, vy, seconds, (k) => `rotate(${spin * k}deg) scale(${1 + (grow - 1) * k})`), { duration: seconds * 1000, fill: "forwards" });
  }
}

function confetti(layer: HTMLElement, cx: number, cy: number, count: number) {
  for (let i = 0; i < count; i++) {
    const bit = el(layer, "wr-boom-bit", {
      left: `${cx + rand(-60, 60)}px`, top: `${cy + rand(-90, 90)}px`,
      width: `${rand(7, 15)}px`, height: `${rand(4, 9)}px`, background: pick(COLORS),
      borderRadius: Math.random() < 0.3 ? "50%" : "2px",
    });
    const a = rand(0, Math.PI * 2);
    const speed = rand(500, 2600);
    const seconds = rand(1.6, 2.6);
    const flip = rand(2, 7) * 360;
    bit.animate(flight(Math.cos(a) * speed, Math.sin(a) * speed - rand(300, 900), seconds, (k) => `rotate3d(1, ${rand(-1, 1).toFixed(1)}, 0.3, ${flip * k}deg)`, 1300, 0.45), { duration: seconds * 1000, delay: rand(0, 120), fill: "both" });
  }
}

function cards(layer: HTMLElement, cx: number, cy: number, count: number) {
  for (let i = 0; i < count; i++) {
    const card = el(layer, `wr-boom-card ${pick(TONES)}`, { left: `${cx - 50}px`, top: `${cy - 30}px`, width: `${rand(80, 130)}px` });
    card.innerHTML = "<i></i><b></b><b></b>";
    const a = rand(0, Math.PI * 2);
    const speed = rand(700, 2000);
    const spin = rand(-720, 720);
    const grow = Math.random() < 0.35 ? rand(2.5, 4.5) : rand(0.7, 1.3);
    const seconds = rand(1.5, 2.4);
    card.animate(flight(Math.cos(a) * speed, Math.sin(a) * speed - 500, seconds, (k) => `rotate(${spin * k}deg) scale(${0.3 + (grow - 0.3) * Math.min(1, k * 3)})`), { duration: seconds * 1000, delay: rand(0, 160), fill: "both" });
  }
}

function sparks(layer: HTMLElement, cx: number, cy: number, count: number) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * 360 + rand(-4, 4);
    const spark = el(layer, "wr-boom-spark", { left: `${cx}px`, top: `${cy}px`, height: `${rand(70, 190)}px` });
    const dist = rand(260, 900);
    spark.animate([
      { transform: `rotate(${angle}deg) translateY(0) scaleY(0.2)`, opacity: 1 },
      { transform: `rotate(${angle}deg) translateY(${-dist * 0.6}px) scaleY(1)`, opacity: 1, offset: 0.45 },
      { transform: `rotate(${angle}deg) translateY(${-dist}px) scaleY(0.1)`, opacity: 0 },
    ], { duration: rand(500, 900), easing: "cubic-bezier(0.1, 0.8, 0.3, 1)", fill: "both" });
  }
}

function smoke(layer: HTMLElement, cx: number, cy: number, count: number) {
  for (let i = 0; i < count; i++) {
    const size = rand(160, 320);
    const puff = el(layer, "wr-boom-smoke", { left: `${cx - size / 2}px`, top: `${cy - size / 2}px`, width: `${size}px`, height: `${size}px` });
    const a = rand(0, Math.PI * 2);
    const d = rand(80, 360);
    puff.animate([
      { transform: "translate(0, 0) scale(0.2)", opacity: 0 },
      { transform: `translate(${Math.cos(a) * d * 0.5}px, ${Math.sin(a) * d * 0.5}px) scale(1.6)`, opacity: 0.75, offset: 0.2 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 140}px) scale(${rand(3, 4.5)})`, opacity: 0 },
    ], { duration: rand(1500, 2300), delay: rand(0, 200), easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "both" });
  }
}

function rings(layer: HTMLElement, cx: number, cy: number) {
  ["#ffffff", "#f0cf7a", "#f2a7b5", "#8cac79"].forEach((color, i) => {
    const ring = el(layer, "wr-boom-ring", { left: `${cx - 60}px`, top: `${cy - 60}px`, borderColor: color });
    ring.animate([{ transform: "scale(0)", opacity: 1 }, { transform: `scale(${16 + i * 4})`, opacity: 0 }], { duration: 900 + i * 220, delay: i * 90, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)", fill: "both" });
  });
}

function comics(layer: HTMLElement, cx: number, cy: number) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  WORDS.forEach((word, i) => {
    const main = i === 0;
    const x = main ? cx : rand(vw * 0.12, vw * 0.88);
    const y = main ? cy : rand(vh * 0.15, vh * 0.85);
    const tilt = main ? -9 : rand(-22, 22);
    const box = el(layer, `wr-boom-word${main ? " main" : ""}`, { left: `${x}px`, top: `${y}px` });
    box.innerHTML = `<span class="wr-boom-star"></span><b>${word}</b>`;
    const delay = main ? 40 : 180 + i * 170;
    box.animate([
      { transform: `translate(-50%, -50%) rotate(${tilt}deg) scale(0)`, opacity: 1 },
      { transform: `translate(-50%, -50%) rotate(${tilt + 6}deg) scale(1.45)`, opacity: 1, offset: 0.16 },
      { transform: `translate(-50%, -50%) rotate(${tilt - 3}deg) scale(1)`, opacity: 1, offset: 0.3 },
      { transform: `translate(-50%, -50%) rotate(${tilt + 2}deg) scale(1.08)`, opacity: 1, offset: 0.7 },
      { transform: `translate(-50%, -50%) rotate(${tilt}deg) scale(1.9)`, opacity: 0 },
    ], { duration: main ? 2100 : 1300, delay, easing: "ease-out", fill: "both" });
  });
}

function shake(target: Element | null, strength: number, ms: number) {
  if (!target) return;
  const frames: Keyframe[] = Array.from({ length: 16 }, (_, i) => {
    const fade = 1 - i / 15;
    return { transform: i === 15 ? "none" : `translate(${rand(-1, 1) * strength * fade}px, ${rand(-1, 1) * strength * fade}px) rotate(${rand(-1, 1) * strength * 0.08 * fade}deg)` };
  });
  target.animate(frames, { duration: ms, easing: "linear" });
}

export async function explode(stage: HTMLElement): Promise<void> {
  const dialog = stage.closest<HTMLElement>(".wr-dialog") ?? document.body;
  const shell = stage.closest<HTMLElement>(".wr-shell");
  stage.style.pointerEvents = "none";
  navigator.vibrate?.([50, 30, 50, 30, 60, 30, 320]);

  // 1. Charge: shaking harder and harder, swelling, overheating.
  const charge = stage.animate(Array.from({ length: 18 }, (_, i) => {
    const k = i / 17;
    const amp = 1 + k * k * 16;
    return {
      transform: `translate(${rand(-amp, amp)}px, ${rand(-amp, amp)}px) rotate(${rand(-amp, amp) * 0.12}deg) scale(${1 + k * 0.07})`,
      filter: `brightness(${1 + k * 0.9}) saturate(${1 + k * 1.5}) hue-rotate(${-k * 25}deg)`,
    };
  }), { duration: 700, easing: "ease-in", fill: "forwards" });
  await charge.finished.catch(() => undefined);

  // 2. Boom.
  const rect = stage.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const pieces = [
    ...stage.querySelectorAll<HTMLElement>(".wr-top, .wr-page.wr-enter :is(.wr-eyebrow, .wr-w, .wr-tile, .wr-btn)"),
    ...(shell?.querySelectorAll<HTMLElement>(".wr-side") ?? []),
  ];
  charge.cancel();
  Object.assign(stage.style, { overflow: "visible", background: "transparent", boxShadow: "none", perspective: "900px" });
  stage.querySelector<HTMLElement>(".wr-fireworks")?.style.setProperty("display", "none");

  const layer = el(dialog, "wr-boom");
  const flash = el(layer, "wr-boom-flash");
  flash.animate([{ opacity: 1 }, { opacity: 0.85, offset: 0.15 }, { opacity: 0 }], { duration: 900, easing: "ease-out", fill: "both" });
  shatter(stage);
  scatter(pieces, cx, cy);
  rings(layer, cx, cy);
  sparks(layer, cx, cy, 56);
  smoke(layer, cx, cy, 16);
  confetti(layer, cx, cy, 260);
  cards(layer, cx, cy, 28);
  comics(layer, cx, cy);
  shake(document.getElementById("root"), 26, 900);
  shake(layer, 18, 700);
  document.querySelector(".wr-overlay")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 250, easing: "ease-out", fill: "forwards" });

  await wait(2700);
  layer.remove();
}
