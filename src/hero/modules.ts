/** Les gouttes de la scène : place (repère 640 × 640), couleur de l'app, et ce qu'on lui dit. */
export type Module = {
  name: string;
  say: string;
  color: string;
  x: number;
  y: number;
  size: number;
  /** Courbure du fil. */
  bend: number;
  /** Tracés de l'icône (24 × 24), ceux de l'app. */
  icon: string;
};

/** Dans l'ordre où la scène les raconte. Volontairement irrégulier. */
export const MODULES: Module[] = [
  {
    name: "Budget",
    say: "12 € au café",
    color: "#edc766",
    x: 582,
    y: 282,
    size: 90,
    bend: 22,
    icon: "M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5H20V8H6.5A2.5 2.5 0 0 1 4 7.5zM16 13.75h.01",
  },
  {
    name: "Lecture",
    say: "J'ai lu 20 pages de Dune",
    color: "#b9b1e6",
    x: 86,
    y: 172,
    size: 90,
    bend: -20,
    icon: "M12 6.5C10.2 5 7.6 4.5 4.5 4.8v13c3.1-.3 5.7.2 7.5 1.7 1.8-1.5 4.4-2 7.5-1.7v-13c-3.1-.3-5.7.2-7.5 1.7zM12 6.5v13",
  },
  {
    name: "Voyage",
    say: "Lisbonne en mai, 4 jours",
    color: "#8fb8dc",
    x: 392,
    y: 52,
    size: 86,
    bend: -16,
    icon: "M10.5 13.5 4 12l-1-1.5 1.5-.5 7 .5L15 6.5a2 2 0 0 1 3 3L14.5 13l.5 7-.5 1.5L13 20.5l-1.5-6.5M7 17l-2.5 2.5",
  },
  {
    name: "Sommeil",
    say: "Dormi 7 h, plutôt bien",
    color: "#96a9f2",
    x: 130,
    y: 438,
    size: 80,
    bend: 20,
    icon: "M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z",
  },
  {
    name: "Routines",
    say: "Méditer tous les matins",
    color: "#83c6cf",
    x: 540,
    y: 130,
    size: 74,
    bend: 18,
    icon: "M17 3.5 20 6.5l-3 3M4 11.5V10a3.5 3.5 0 0 1 3.5-3.5H20M7 20.5 4 17.5l3-3M20 12.5V14a3.5 3.5 0 0 1-3.5 3.5H4",
  },
  {
    name: "Alimentation",
    say: "Tacos vendredi soir",
    color: "#eba678",
    x: 222,
    y: 60,
    size: 74,
    bend: 16,
    icon: "M7 4v7a2 2 0 0 0 2 2v7M11 4v7a2 2 0 0 1-2 2M9 4v5M16.5 20V4c-2 1.2-3 3.6-3 6.5 0 2 1 3 3 3",
  },
  {
    name: "Mental",
    say: "Belle journée, l'esprit léger",
    color: "#d6a5e3",
    x: 516,
    y: 432,
    size: 72,
    bend: -20,
    icon: "M12 5c2.2 2.2 3.2 4.6 3.2 7s-1 4.6-3.2 6.5c-2.2-1.9-3.2-4.1-3.2-6.5S9.8 7.2 12 5zM7 9.5C5.8 9.2 4.7 9.3 3.5 9.8c.4 4.9 3.5 8.2 8.5 8.7 5-.5 8.1-3.8 8.5-8.7-1.2-.5-2.3-.6-3.5-.3",
  },
  {
    name: "Sport",
    say: "Séance jambes demain matin",
    color: "#de9aa2",
    x: 52,
    y: 312,
    size: 76,
    bend: 18,
    icon: "M6.5 7.5v9M4 9.5v5M17.5 7.5v9M20 9.5v5M6.5 12h11",
  },
];

/** Mélange deux couleurs hex (t = part de `b`). */
export function mix(a: string, b: string, t: number): string {
  const read = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const channel = (i: number) =>
    Math.round(read(a, i) * (1 - t) + read(b, i) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(0)}${channel(1)}${channel(2)}`;
}
