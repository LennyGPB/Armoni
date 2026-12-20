import { mix } from "./modules";

/** Repère de la scène : un carré, le logo un peu au-dessus du milieu, la phrase en dessous. */
export const SIZE = 640;
export const CENTER = { x: 320, y: 276 };
export const RADIUS = 116;
export const PILL_Y = 566;
/** Couleur d'un fil au repos : l'accent, presque éteint. */
export const REST = mix("#000000", "#8fd4a9", 0.28);
