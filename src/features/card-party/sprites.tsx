import type { CSSProperties } from "react";
import boom from "./cast/boom.webp";
import capybara from "./cast/capybara.webp";
import cool from "./cast/cool.webp";
import dog from "./cast/dog.jpg";
import grey from "./cast/grey.webp";
import hamster from "./cast/hamster.jpg";
import orange from "./cast/orange.webp";
import pigeon from "./cast/pigeon.webp";
import raccoon from "./cast/raccoon.webp";
import spin from "./cast/spin.webp";
import stare from "./cast/stare.jpg";
import tuxedo from "./cast/tuxedo.webp";

/** A strip of equally wide poses; `ratio` is width by height of a single pose. */
export type Sheet = { src: string; frames: number; ratio: number };

export const SHEETS = {
  orange: { src: orange, frames: 4, ratio: 237 / 300 },
  grey: { src: grey, frames: 4, ratio: 290 / 300 },
  tuxedo: { src: tuxedo, frames: 4, ratio: 229 / 300 },
  spin: { src: spin, frames: 4, ratio: 310 / 260 },
  hero: { src: cool, frames: 1, ratio: 232 / 520 },
  capybara: { src: capybara, frames: 1, ratio: 282 / 340 },
  pigeon: { src: pigeon, frames: 1, ratio: 440 / 200 },
  raccoon: { src: raccoon, frames: 1, ratio: 289 / 400 },
  boom: { src: boom, frames: 14, ratio: 1 },
} satisfies Record<string, Sheet>;
export const PHOTOS = { dog, hamster, stare };

/** Everybody has to be dressed before the curtain opens, but nobody waits forever. */
export const preloadCast = () =>
  Promise.race([
    Promise.allSettled([...Object.values(SHEETS).map(({ src }) => src), ...Object.values(PHOTOS)].map((src) => {
      const image = new Image();
      image.src = src;
      return image.decode();
    })),
    new Promise((resolve) => window.setTimeout(resolve, 4000)),
  ]);

export function Figure({ sheet, style }: { sheet: Sheet; style?: CSSProperties }) {
  return (
    <span className={`cp-figure${sheet.frames > 1 ? " cp-moving" : ""}`} style={{ "--frames": sheet.frames, "--ratio": sheet.ratio, ...style } as CSSProperties}>
      <img src={sheet.src} alt="" draggable={false} />
    </span>
  );
}

/** One explosion, `size` in percent of the smaller screen edge, centred on its position. */
export function Boom({ size, style }: { size: number; style: CSSProperties }) {
  return (
    <span className="cp-boom" style={{ "--frames": SHEETS.boom.frames, "--size": `${size}vmin`, ...style } as CSSProperties}>
      <img src={SHEETS.boom.src} alt="" />
    </span>
  );
}

export function Photo({ src, title }: { src: string; title: string }) {
  return <figure className="cp-photo"><figcaption>{title}</figcaption><img src={src} alt="" /></figure>;
}
