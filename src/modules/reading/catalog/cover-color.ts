import "server-only";

import sharp from "sharp";

import { prisma } from "@/lib/prisma";
import { COVER_HOSTS } from "@/modules/registry";

import { bookTint } from "./color";

/** Couleur moyenne d'une couverture (image réduite à 1 pixel), teintée par `bookTint`. */
async function coverTint(url: string): Promise<string | null> {
  if (!COVER_HOSTS.test(url)) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const image = Buffer.from(await response.arrayBuffer());
    const { data } = await sharp(image)
      .resize(1, 1, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return bookTint(data[0], data[1], data[2]);
  } catch {
    return null;
  }
}

/**
 * Couleurs des livres affichés : déjà en base, sinon calculées une fois puis enregistrées.
 * Un échec (réseau, image illisible) laisse la couleur par défaut, sans bloquer la page.
 */
export async function ensureCoverColors(
  books: { id: string; coverUrl: string | null; coverColor: string | null }[],
): Promise<Map<string, string | null>> {
  const colors = new Map<string, string | null>();
  await Promise.all(
    books.map(async (book) => {
      if (book.coverColor || !book.coverUrl) {
        colors.set(book.id, book.coverColor);
        return;
      }
      const color = await coverTint(book.coverUrl);
      colors.set(book.id, color);
      if (color) {
        await prisma.book
          .update({ where: { id: book.id }, data: { coverColor: color } })
          .catch(() => undefined);
      }
    }),
  );
  return colors;
}
