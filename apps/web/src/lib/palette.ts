import { useEffect, useState } from "react";

import { posterUrl } from "@/lib/api";

/** Where on the poster each colour is sampled, and where it's placed on the card. */
const SPOTS = [
  { px: 0, py: 0, at: "12% 18%" },
  { px: 2, py: 0, at: "88% 12%" },
  { px: 1, py: 1, at: "50% 55%" },
  { px: 0, py: 2, at: "18% 96%" },
  { px: 2, py: 2, at: "86% 92%" },
];

const cache = new Map<string, string[]>();

/** Deep and saturated enough to glow on a dark card, never so light that text sinks. */
function tone(r: number, g: number, b: number) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) {
    const [R, G, B] = [r / 255, g / 255, b / 255];
    h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
    h *= 60;
  }
  const sat = Math.min(60, s * 100);
  const light = Math.min(30, Math.max(12, l * 100));
  return `hsl(${Math.round(h < 0 ? h + 360 : h)} ${Math.round(sat)}% ${Math.round(light)}%)`;
}

function read(img: HTMLImageElement) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 3;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = "high";
    // Shrinking to 3×3 averages each ninth of the poster.
    ctx.drawImage(img, 0, 0, 3, 3);
    const px = ctx.getImageData(0, 0, 3, 3).data;
    return SPOTS.map(({ px: x, py: y }) => {
      const i = (y * 3 + x) * 4;
      return tone(px[i], px[i + 1], px[i + 2]);
    });
  } catch {
    return []; // Unreadable (CORS) poster: the card keeps its plain background.
  }
}

/** Five colours from a poster's 92px thumbnail, cached for the session. */
export function usePalette(path: string | null) {
  const [, loaded] = useState(0);

  useEffect(() => {
    const src = posterUrl(path, "w92");
    if (!path || !src || cache.has(path)) return;
    let live = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      cache.set(path, read(img));
      if (live) loaded((n) => n + 1);
    };
    img.src = src;
    return () => {
      live = false;
    };
  }, [path]);

  const colors = path ? cache.get(path) : undefined;
  return colors?.length ? colors : null;
}

/** The colours as one layered background, each glow where it sat on the poster. */
export function meshOf(colors: string[]) {
  return [
    ...colors.map(
      (color, i) => `radial-gradient(55% 75% at ${SPOTS[i].at}, ${color}, transparent 72%)`,
    ),
    colors[2],
  ].join(", ");
}
