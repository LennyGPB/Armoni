import "server-only";

import { getTranslations } from "next-intl/server";

import { prisma } from "@/lib/prisma";

import { readBooks } from "../registry";
import type { ModuleContext, OnboardingHighlight } from "../types";
import { generateRecommendations } from "./ai/recommend";
import { resolveBook } from "./catalog";
import { RECOMMENDATION_CATEGORIES } from "./types";

/**
 * Fin d'onboarding : les livres aimés deviennent des livres lus de la bibliothèque
 * (une fois retrouvés dans le catalogue ; sinon une fiche minimale avec le titre saisi).
 */
export async function importFavoriteBooks(ctx: ModuleContext): Promise<void> {
  const reading = await prisma.userModule.findUnique({
    where: { userId_key: { userId: ctx.userId, key: "READING" } },
    select: { settings: true },
  });
  const settings = reading?.settings;
  const favorites =
    typeof settings === "object" && settings && !Array.isArray(settings)
      ? readBooks((settings as Record<string, unknown>).favoriteBooks)
      : [];

  for (const favorite of favorites) {
    try {
      const book = await resolveBook(
        { title: favorite.title, author: favorite.author },
        { locale: ctx.locale, create: true },
      );
      if (!book) continue;
      // Couverture choisie à l'onboarding si le catalogue n'en a pas.
      if (!book.coverUrl && favorite.cover) {
        await prisma.book.update({ where: { id: book.id }, data: { coverUrl: favorite.cover } });
      }
      await prisma.userBook.upsert({
        where: { userId_bookId: { userId: ctx.userId, bookId: book.id } },
        create: {
          userId: ctx.userId,
          bookId: book.id,
          status: "READ",
          progressPercent: 100,
        },
        update: {},
      });
    } catch (error) {
      console.warn("[reading] import d'un livre aimé impossible", favorite.title, error);
    }
  }
}

/**
 * Génération de fin d'onboarding : livres aimés importés (pour qu'aucune reco ne les repropose),
 * puis premier lot de recos ; l'écran final montre la première de chaque catégorie.
 */
export async function readingOnboardingHighlight(
  ctx: ModuleContext,
): Promise<OnboardingHighlight | null> {
  await importFavoriteBooks(ctx);
  const { batchId } = await generateRecommendations(ctx.userId);
  const [t, recos] = await Promise.all([
    getTranslations({ locale: ctx.locale, namespace: "reading" }),
    prisma.bookRecommendation.findMany({
      where: { userId: ctx.userId, batchId, status: "ACTIVE" },
      orderBy: { createdAt: "asc" },
      include: { book: { select: { title: true, authors: true, coverUrl: true } } },
    }),
  ]);
  const firstOfEach = RECOMMENDATION_CATEGORIES.flatMap((category) => {
    const reco = recos.find((r) => r.category === category);
    return reco ? [reco] : [];
  });
  if (firstOfEach.length === 0) return null;
  return {
    module: "READING",
    title: t("onboardingHighlight"),
    items: firstOfEach.map((reco) => ({
      title: reco.book.title,
      subtitle: reco.book.authors[0] ?? null,
      image: reco.book.coverUrl,
      detail: reco.reason,
    })),
  };
}
