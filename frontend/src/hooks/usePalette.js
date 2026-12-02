import { useEffect, useState } from "react";

const SIZE = 40;
const cache = new Map();

/* A colour as "r g b" for rgb(var(--x) / a). */
const toVar = ([r, g, b]) => `${Math.round(r)} ${Math.round(g)} ${Math.round(b)}`;

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/**
 * The image's two strongest colours, reshaped into deep tints that read
 * well behind white text: hue kept, saturation capped, lightness lowered.
 */
function extract(image) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = Math.round((SIZE * image.naturalHeight) / image.naturalWidth) || SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);

  const buckets = Array.from({ length: 12 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const [h, s, l] = rgbToHsl(r, g, b);
    if (l < 0.08 || l > 0.92 || s < 0.12) continue; // near black, near white, grey
    const bucket = buckets[Math.floor(h / 30) % 12];
    const weight = s * (1 - Math.abs(l - 0.5));
    bucket.weight += weight;
    bucket.r += r * weight;
    bucket.g += g * weight;
    bucket.b += b * weight;
  }
  const ranked = buckets.filter((bucket) => bucket.weight > 0).sort((a, b) => b.weight - a.weight);
  if (!ranked.length) return null;

  const tint = (bucket, lightness) => {
    const [h, s] = rgbToHsl(bucket.r / bucket.weight, bucket.g / bucket.weight, bucket.b / bucket.weight);
    return toVar(hslToRgb(h, Math.min(s, 0.62), lightness));
  };
  const first = ranked[0];
  const second = ranked.find((bucket) => bucket !== first && bucket.weight > first.weight * 0.15) ?? first;
  return [tint(first, 0.3), tint(second, 0.24)];
}

/** [top, bottom] tints for a page, from an image URL; null until known or if the image is grey. */
export function usePalette(src) {
  const [palette, setPalette] = useState(() => cache.get(src) ?? null);

  useEffect(() => {
    if (!src) return undefined;
    if (cache.has(src)) {
      setPalette(cache.get(src));
      return undefined;
    }
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      let result = null;
      try {
        result = extract(image);
      } catch {
        result = null; // a tainted canvas: no theme rather than an error
      }
      cache.set(src, result);
      if (!cancelled) setPalette(result);
    };
    // Its own URL: a copy the page already loaded without CORS would taint the canvas.
    image.src = `${src}${src.includes("?") ? "&" : "?"}palette`;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return palette;
}
