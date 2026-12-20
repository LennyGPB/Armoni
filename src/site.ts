/** Les informations à remplir avant la mise en ligne. Vide = « à compléter » sur les pages. */

/** Adresse du site (https://…), pour l'image affichée quand on partage le lien. */
export const SITE_URL: string = "";

/** Liens des stores. Vide : le bouton affiche « Bientôt sur ». */
export const STORES = {
  ios: "",
  android: "",
};

/** Éditeur : obligatoire dans les mentions légales, les CGU et la confidentialité. */
export const PUBLISHER = {
  name: "",
  address: "",
  email: "",
  /** Hébergeur de ce site : nom et adresse. */
  host: "",
};

export const UPDATED = "20 décembre 2026";

export const LEGAL_LINKS = [
  { href: "/cgu", label: "CGU" },
  { href: "/confidentialite", label: "Confidentialité" },
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/supprimer-mon-compte", label: "Supprimer mon compte" },
] as const;
