/**
 * Tears the visible interface into paper shards. React's own DOM is only hidden, never touched:
 * the shards are inert copies in an overlay, moved with transforms alone so the GPU does the work.
 */
type Piece = [selector: string, tears: number, surfaceOnly?: boolean];
/** Back to front, the way the pieces overlap on screen. Surfaces are copied without their content. */
const PIECES: Piece[] = [
  [".main-area", 5, true],
  [".board-hero", 4],
  [".board-column", 2, true],
  [".column-heading", 1],
  [".add-card, .add-column, .column-empty", 1],
  [".task-card", 2],
  [".board-intro", 2],
  [".board-controls", 2],
  [".main-area > footer", 2],
  [".topbar", 3],
  [".sidebar", 4],
];
const MAX_SHARDS = 90;
const MAX_CARDS = 24;

const random = (min: number, max: number) => min + Math.random() * (max - min);
type Point = [x: number, y: number];
type Shard = { node: HTMLElement; blast: Keyframe[]; duration: number; delay: number };

/** Jagged lines across a piece; neighbours share a line, so the shards fit together exactly. */
function tearLines(tears: number, length: number, across: number) {
  return Array.from({ length: tears + 1 }, (_, index) => {
    if (index === 0 || index === tears) return [[0, (index / tears) * length], [across, (index / tears) * length]] as Point[];
    const base = (index / tears) * length;
    const swing = (length / tears) * 0.22;
    const slope = random(-swing, swing);
    const steps = Math.max(6, Math.min(18, Math.round(across / 26)));
    return Array.from({ length: steps + 1 }, (_, step): Point => [
      (step / steps) * across,
      base + slope * (step / steps - 0.5) + random(-swing, swing) * 0.45,
    ]);
  });
}
const polygon = (from: Point[], to: Point[], vertical: boolean, grow: number) =>
  `polygon(${[...from.map(([a, b]): Point => [a, b - grow]), ...to.map(([a, b]): Point => [a, b + grow]).reverse()]
    .map(([a, b]) => (vertical ? `${b.toFixed(1)}px ${a.toFixed(1)}px` : `${a.toFixed(1)}px ${b.toFixed(1)}px`))
    .join(",")})`;

/** Same class names around the copy, without boxes of their own, so every style rule still matches. */
function withContext(element: HTMLElement, root: Element, copy: HTMLElement) {
  let outer = copy;
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const shell = parent.cloneNode(false) as HTMLElement;
    shell.removeAttribute("id");
    shell.style.setProperty("display", "contents", "important");
    shell.append(outer);
    outer = shell;
    if (parent === root) break;
  }
  return outer;
}

function copyOf(element: HTMLElement, surfaceOnly: boolean) {
  const copy = element.cloneNode(!surfaceOnly) as HTMLElement;
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  for (const [property, value] of Object.entries({
    position: "absolute", inset: "0", width: "100%", height: "100%", "max-width": "none", "max-height": "none",
    "min-height": "0", margin: "0", transform: "none", "box-sizing": "border-box",
  })) copy.style.setProperty(property, value, "important");
  return copy;
}

export function shredInterface(root: HTMLElement) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const layer = document.createElement("div");
  layer.className = "cp-shards";
  layer.inert = true;
  layer.setAttribute("aria-hidden", "true");
  const shards: Shard[] = [];

  for (const [selector, wanted, surfaceOnly = false] of PIECES) {
    let taken = 0;
    for (const element of root.querySelectorAll<HTMLElement>(selector)) {
      const { left, top, width: boxWidth, height: boxHeight } = element.getBoundingClientRect();
      // The board picture hangs from a box without height of its own.
      const box = new DOMRect(left, top, boxWidth, boxHeight || parseFloat(getComputedStyle(element, "::before").height) || 0);
      if (!box.width || !box.height || box.right <= 0 || box.left >= width || box.bottom <= 0 || box.top >= height) continue;
      if (shards.length >= MAX_SHARDS || ++taken > MAX_CARDS) break;
      const { backgroundColor, backgroundImage } = getComputedStyle(element);
      const seeThrough = backgroundImage === "none" && /^(transparent|rgba\(.*, 0\))$/.test(backgroundColor);
      const vertical = box.width > box.height * 1.6;
      const lines = tearLines(wanted, vertical ? box.width : box.height, vertical ? box.height : box.width);
      for (let index = 0; index < wanted; index++) {
        const node = document.createElement("div");
        node.className = "cp-shard";
        node.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
        const print = document.createElement("div");
        print.className = "cp-print";
        if (wanted > 1) print.style.clipPath = polygon(lines[index], lines[index + 1], vertical, 0);
        if (wanted > 1 && !seeThrough) {
          const paper = document.createElement("div");
          paper.className = "cp-paper";
          paper.style.clipPath = polygon(lines[index], lines[index + 1], vertical, 2.5);
          node.append(paper);
        }
        print.append(withContext(element, root, copyOf(element, surfaceOnly)));
        node.append(print);
        layer.append(node);

        // Away from the middle of the screen, up, and then everything falls out of the window.
        const middle = (index + 0.5) / wanted;
        const x = box.left + box.width * (vertical ? middle : 0.5) - width / 2;
        const y = box.top + box.height * (vertical ? 0.5 : middle) - height / 2;
        node.style.transformOrigin = vertical ? `${middle * 100}% 50%` : `50% ${middle * 100}%`;
        const dx = x * random(0.5, 1.1) + random(-140, 140);
        const lift = y * 0.5 - random(60, 260);
        const spin = random(-260, 260);
        const crack = `translate(${random(-9, 9)}px,${random(-9, 9)}px) rotate(${random(-2.4, 2.4)}deg)`;
        const size = random(0.75, 1.25);
        shards.push({
          node,
          duration: random(1250, 1800),
          delay: random(0, 140),
          blast: [
            { transform: "none", offset: 0 },
            { transform: `translate(${random(-5, 5)}px,${random(-4, 4)}px)`, offset: 0.06 },
            { transform: `translate(${random(-6, 6)}px,${random(-5, 5)}px) rotate(${random(-1, 1)}deg)`, offset: 0.12 },
            { transform: crack, offset: 0.2 },
            { transform: crack, offset: 0.3, easing: "cubic-bezier(.12,.75,.35,1)" },
            { transform: `translate(${dx * 0.7}px,${lift}px) rotate(${spin * 0.5}deg) scale(${size})`, offset: 0.6, easing: "cubic-bezier(.55,0,.9,.45)" },
            { transform: `translate(${dx * 1.15}px,${height - box.top + Math.max(box.width, box.height) * 1.25 + 120}px) rotate(${spin}deg) scale(${size})`, offset: 1 },
          ],
        });
      }
    }
  }

  document.body.append(layer);
  document.documentElement.classList.add("cp-shredded");
  let running = shards.map(({ node, blast, duration, delay }) => node.animate(blast, { duration, delay, fill: "both" }));
  void Promise.allSettled(running.map((animation) => animation.finished)).then(() => layer.classList.add("cp-gone"));

  const remove = () => {
    running.forEach((animation) => animation.cancel());
    layer.remove();
    document.documentElement.classList.remove("cp-shredded");
  };
  /** Everything flies back into place. The last shard is late, as always. */
  const repair = async () => {
    layer.classList.remove("cp-gone");
    const late = Math.floor(Math.random() * shards.length);
    const back = shards.map(({ node, blast }, index) => {
      const from = getComputedStyle(node).transform;
      return node.animate(
        [
          { transform: from === "none" ? blast.at(-1)!.transform : from, easing: "cubic-bezier(.2,.8,.25,1)" },
          { transform: `translate(0,-7px) rotate(${random(-1.5, 1.5)}deg)`, offset: 0.82, easing: "ease-in" },
          { transform: "none" },
        ],
        { duration: 720, delay: index === late ? 520 : random(0, 180), fill: "both" },
      );
    });
    running.forEach((animation) => animation.cancel());
    running = back;
    await Promise.allSettled(back.map((animation) => animation.finished));
    remove();
  };
  return { remove, repair };
}
