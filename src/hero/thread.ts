type Point = { x: number; y: number };

const STEPS = 22;
const f = (v: number) => Math.round(v * 10) / 10;

/** Une goutte de module : ronde, à peine irrégulière (`seed` : chacune la sienne). */
export function dropPath(seed: number, radius: number) {
  const points = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const r = radius * (1 + 0.045 * Math.cos(2 * a + seed) + 0.03 * Math.cos(3 * a + seed * 2.3));
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  });
  const at = (i: number) => points[(i + 12) % 12];
  let d = `M${f(at(0).x)} ${f(at(0).y)}`;
  for (let i = 0; i < 12; i++) {
    const [p, a, b, n] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(a.x + (b.x - p.x) / 6)} ${f(a.y + (b.y - p.y) / 6)} ${f(b.x - (n.x - a.x) / 6)} ${f(b.y - (n.y - a.y) / 6)} ${f(b.x)} ${f(b.y)}`;
  }
  return `${d}Z`;
}

/**
 * Contour d'un fil liquide entre deux gouttes : fin au milieu, il s'évase là où il rejoint la
 * matière. `bulge` : où en est la goutte qui passe dedans (0 à 1), null s'il n'y en a pas.
 */
export function threadPath(
  from: Point,
  to: Point,
  fromRadius: number,
  toRadius: number,
  bend: number,
  bulge: number | null,
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  // Trop près : les deux gouttes se touchent, il n'y a plus de fil.
  if (length < 8) return "";
  const nx = -dy / length;
  const ny = dx / length;
  const start = Math.min(0.5, (fromRadius * 0.9) / length);
  const end = Math.max(start, 1 - (toRadius * 0.78) / length);
  const visible = (end - start) * length;
  // Un fil étiré s'amincit.
  const thin = Math.min(5, Math.max(2.2, 900 / length));
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const s = i / STEPS;
    const t = start + (end - start) * s;
    const curve = Math.sin(t * Math.PI) * bend;
    const swell = bulge === null ? 0 : 10 * Math.exp(-(((s - bulge) / 0.1) ** 2));
    const half =
      thin +
      swell +
      fromRadius * 0.16 * Math.exp((-s * visible) / 13) +
      toRadius * 0.24 * Math.exp((-(1 - s) * visible) / 10);
    const x = from.x + dx * t + nx * curve;
    const y = from.y + dy * t + ny * curve;
    left.push({ x: x + nx * half, y: y + ny * half });
    right.push({ x: x - nx * half, y: y - ny * half });
  }
  const points = [...left, ...right.reverse()];
  let d = `M${f(points[0].x)} ${f(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const n = points[i + 1];
    d += `Q${f(p.x)} ${f(p.y)} ${f((p.x + n.x) / 2)} ${f((p.y + n.y) / 2)}`;
  }
  return `${d}Z`;
}
