/**
 * Géométrie du logo Armoni, copiée de l'app (armoni-app/src/ui/logo-shape.ts). Centre (0, 0),
 * rayon moyen 1. Au temps 0, c'est exactement le logo.
 */

/** Harmoniques du contour relevées sur le logo : rang, amplitude, phase. */
const WAVES = [
  [1, 0.01, 2.206],
  [2, 0.0148, 0.742],
  [3, 0.0237, 0.03],
  [4, 0.0083, -0.973],
  [5, 0.0196, -2.931],
  [6, 0.0082, -0.159],
  [8, 0.0048, 0.454],
] as const;

const POINTS = 26;

/** Contour de la goutte. `energy` : 1 = calme ; plus haut, elle ondule davantage. */
export function bodyPath(time: number, energy: number, scale: number) {
  const s = time / 1000;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    let r = 1;
    for (const [n, size, phase] of WAVES) {
      const drift = Math.sin(s * (0.5 + n * 0.11)) * (0.5 + 0.3 * Math.min(energy, 1.6));
      const swell = 1 + Math.sin(s * (0.9 - n * 0.06)) * 0.3 * Math.min(energy, 1.6);
      r += size * swell * Math.cos(n * a - phase + drift);
    }
    xs.push(Math.cos(a) * r * scale);
    ys.push(Math.sin(a) * r * scale);
  }
  const f = (v: number) => Math.round(v * 100) / 100;
  let d = `M${f(xs[0])} ${f(ys[0])}`;
  for (let i = 0; i < POINTS; i++) {
    const p = (i + POINTS - 1) % POINTS;
    const n = (i + 1) % POINTS;
    const q = (i + 2) % POINTS;
    d += `C${f(xs[i] + (xs[n] - xs[p]) / 6)} ${f(ys[i] + (ys[n] - ys[p]) / 6)} ${f(xs[n] - (xs[q] - xs[i]) / 6)} ${f(ys[n] - (ys[q] - ys[i]) / 6)} ${f(xs[n])} ${f(ys[n])}`;
  }
  return `${d}Z`;
}

/** Une des deux gouttes blanches, côté fil compris. `side` : 1 = fil à droite, -1 = à gauche. */
function lobe(
  x: number,
  y: number,
  h: number,
  w: number,
  bar: number,
  side: 1 | -1,
  scale: number,
) {
  const f = (v: number) => Math.round(v * scale * 100) / 100;
  // Du fil vers le fil : haut puis bas pour la goutte de gauche, l'inverse pour celle de droite.
  const at = (dx: number, dy: number) => `${f(x + side * dx)} ${f(y - side * dy)}`;
  const fillet = Math.max(0, Math.min(0.055, h - bar - w * 0.8));
  const cap = Math.min(w * 1.15, h * 0.75);
  const k = 0.45;
  return (
    `C${at(w + fillet * 0.35, bar)} ${at(w * 0.94, bar + fillet * 0.35)} ${at(w * 0.94, bar + fillet)}` +
    `C${at(w * 1.02, h - cap * 0.75)} ${at(w * 0.75, h)} ${at(-w * 0.05, h)}` +
    `C${at(-w * 0.72, h)} ${at(-w, h - cap * k)} ${at(-w, bar)}` +
    `C${at(-w * 1.02, -h + cap * k)} ${at(-w * 0.72, -h)} ${at(0, -h)}` +
    `C${at(w * 0.75, -h)} ${at(w * 0.98, -h + cap * 0.75)} ${at(w * 0.92, -bar - fillet)}` +
    `C${at(w * 0.94, -bar - fillet * 0.35)} ${at(w + fillet * 0.35, -bar)} ${at(w + fillet + 0.02, -bar)}`
  );
}

/**
 * Le signe : deux gouttes reliées par un fil. `look` : 0 = à gauche (le logo), 1 = à droite ;
 * `lookY` : -1 en haut, 1 en bas ; `speed` : élan du regard ; `blink` : 1 = ouvert.
 */
export function markPath(
  time: number,
  scale: number,
  { look = 0, lookY = 0, speed = 0, blink = 1 } = {},
) {
  const s = time / 1000;
  const beat = 0.08;
  const cx = -0.395 + look * 0.62;
  const cy = -0.15 + Math.sin(s * 1.1) * 0.02 + look * 0.03 + lookY * 0.2;
  const half = 0.275 + speed * 0.05;
  const w = 0.1 * (1 - speed * 0.1);
  const bar = 0.028 * (1 - speed * 0.3);
  const h1 = 0.207 * blink * (1 + beat * Math.sin(s * 5.2));
  const h2 = 0.218 * blink * (1 - beat * Math.sin(s * 5.2 + 0.6) + beat * 0.56);
  const f = (v: number) => Math.round(v * scale * 100) / 100;
  const gap = w + 0.055 + 0.02;
  return (
    `M${f(cx - half + gap)} ${f(cy - bar)}` +
    lobe(cx - half, cy, h1, w, bar, 1, scale) +
    `L${f(cx + half - gap)} ${f(cy + bar)}` +
    lobe(cx + half, cy, h2, w, bar, -1, scale) +
    "Z"
  );
}

/** Matière : vert profond, qui s'éclaire vers le bas à droite. Dégradé radial (rayon moyen = 1). */
export const GLOW = { cx: -0.24, cy: -0.26, r: 1.36 };
export const STOPS = [
  [0, "#006b3b"],
  [0.35, "#01763f"],
  [0.55, "#028a52"],
  [0.7, "#089f65"],
  [0.8, "#2cbd83"],
  [0.89, "#62e8aa"],
  [0.96, "#82fcc4"],
  [1, "#8effce"],
] as const;

/** Lumière sous la surface : traits de plus en plus fins, rentrés dans la goutte. */
export const RIMS = [
  { width: 0.25, color: "#1fc981", opacity: 0.045 },
  { width: 0.215, color: "#1fc981", opacity: 0.05 },
  { width: 0.18, color: "#24d088", opacity: 0.06 },
  { width: 0.148, color: "#2bd98c", opacity: 0.07 },
  { width: 0.118, color: "#32df92", opacity: 0.085 },
  { width: 0.09, color: "#3de698", opacity: 0.11 },
  { width: 0.064, color: "#48ec9f", opacity: 0.14 },
  { width: 0.042, color: "#55f2a8", opacity: 0.2 },
  { width: 0.024, color: "#6af8b5", opacity: 0.32 },
  { width: 0.01, color: "#9dffd2", opacity: 0.9 },
] as const;
export const MARK = "#ffffff";
