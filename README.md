# Armoni — site

Page d'accueil de l'app mobile Armoni et pages légales. Next.js, Tailwind. Ni base de données, ni
variable d'environnement.

- `src/site.ts` : liens des stores, éditeur, contact. **À remplir avant la mise en ligne** (ce qui
  manque apparaît en jaune sur les pages légales).
- `src/hero` : la scène (`brain.tsx` = dessin, `motion.ts` = animation) et le bouton liquide. Logo,
  couleurs et icônes viennent de `armoni-app`.
- `src/legal` + `src/app/{cgu,confidentialite,mentions-legales,supprimer-mon-compte}`.

`npm run dev` · `npm run lint` · `npm run typecheck` · `npm run build`

L'ancienne version web de l'app reste dans l'historique git (jusqu'à `357b371`).
