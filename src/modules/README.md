# Modules FLUID : le contrat

Un module (Lecture, Alimentation, Voyage, Sport, Routines, Budget) est un dossier autonome
`src/modules/<module>/`. Il s'enregistre à **deux** endroits, et nulle part ailleurs :

| Fichier                          | Contenu                                                                   | Chargé par            |
| -------------------------------- | ------------------------------------------------------------------------- | --------------------- |
| `src/modules/registry.ts`        | nom, couleur, icône, questions d'onboarding, écrans, `routes`             | client **et** serveur |
| `src/modules/registry.server.ts` | `HomeCard`, `dumpTools`, `enrichDump`, `briefSection`, hooks d'onboarding | serveur uniquement    |

Pourquoi deux registres : le premier est importé par des composants client (onboarding, profil) ;
le second contient des Server Components et des accès à la base (`server-only`).

Le module **Lecture** (`src/modules/reading/`) est l'exemple de référence : copiez sa structure.

## 1. Partie partagée (`registry.ts`)

```ts
READING: {
  key: "READING",
  tone: "read",                    // classes text-module-read, bg-module-read/15…
  icon: BookIcon,
  routes: { main: "/reading" },    // absent tant que le module n'est pas développé
  onboardingQuestions: [ … ],      // types : single, multi, text, number, books, goal
  screens: [["favoriteBooks"], ["format", "pace"]], // 1 à 2 questions par écran
}
```

Libellés dans `messages/*.json` → `registry.<KEY>.*`. Un test vérifie qu'ils existent en FR et EN.

## 2. Partie serveur (`ModuleServerDefinition`, voir `types.ts`)

```ts
export const readingServerModule: ModuleServerDefinition = {
  key: "READING",
  HomeCard: ReadingHomeCard,          // Server Component : charge ses propres données
  dumpTools: readingDumpTools,        // exécution des outils du dump à la validation
  enrichDump: enrichReadingActions,   // à l'analyse : compléter / ajouter des actions
  briefSection: readingBriefSection,  // ses FAITS pour le brief du matin (ou null)
  onOnboardingGenerate: …,            // fin d'onboarding (en parallèle du portrait) → temps fort
  onOnboardingComplete: …,            // « C'est parti » (idempotent)
};
```

### Carte d'accueil

Utiliser `ModuleCard` (`src/components/home/module-card.tsx`) : taille fixe, forme bulle,
couleur du module, info principale, ligne de détail, chiffre, remplissage liquide (`fill`, 0–100).
Un module actif sans `HomeCard` affiche une carte « Bientôt ».

### Brief du matin

`briefSection({ userId, locale, timeZone, date })` renvoie des **faits typés**, jamais du texte :
`{ module, priority, facts: { currentBook: "Dune", progressPercent: 40, … } }` (valeurs simples :
texte, nombre, booléen, null), ou `null` s'il n'y a rien à dire ce jour-là. `date` est le jour LOCAL.
L'IA rédige le brief à partir de ces faits et n'a le droit de citer aucun nombre, horaire ou titre
qui n'y figure pas (vérifié automatiquement : `src/lib/ai/brief/fidelity.ts`, `npm run eval:brief`).
Une section en échec est ignorée sans priver l'utilisateur de son brief.

### Outils du dump

Le principe ne change pas : **l'IA propose, l'utilisateur valide, le serveur exécute.**

1. **Définitions** (`<module>/dump/definitions.ts`, partagé client/serveur) :
   - schémas vus par l'IA (champs facultatifs en `nullish`, pas de `.int()` : le mode strict
     d'Anthropic n'est pas utilisé) ;
   - arguments normalisés (Zod) : ce que l'utilisateur voit, modifie, et que le serveur revalide ;
   - `normalize…Call()` : fonction pure (dates résolues côté serveur, jamais par l'IA).
2. **Enregistrement** dans le cœur du dump (`src/lib/ai/dump/`) : nom de l'outil dans
   `TOOL_NAMES` / `TOOL_META` / `MODULE_TOOL_NAMES`, schémas branchés dans `schemas.ts`, `tools.ts`,
   `parse.ts`, résumé dans `summary.ts`, champs éditables dans `components/dump/action-card.tsx`.
   Les outils d'un module ne sont proposés à l'IA que si le module est actif.
3. **Exécution** (`<module>/dump/execute.ts`, serveur) : pour chaque outil,
   - `prepare(ctx, action)` : avant la transaction, appels réseau permis (ex. retrouver le livre) ;
   - `execute(tx, ctx, action)` : dans la transaction de validation, écritures en base seulement.
     Les actions sont préparées **une par une**, dans l'ordre (deux actions sur un même nouvel
     objet retrouvent la même fiche).
4. **Enrichissement** (`enrichDump`, optionnel) : à l'analyse, le module peut compléter les actions
   (ex. couverture, livre déjà dans la bibliothèque) ou en insérer (carte « Ajouter Dune à ta
   bibliothèque ? »). Les résumés sont recalculés ensuite.
5. **Eval** : ajouter des cas dans `src/lib/ai/dump/__fixtures__/cases.ts` (option `modules` pour
   tester un module désactivé), puis `npm run eval:dump`.

## 3. Dans le dossier du module

```
src/modules/reading/
  types.ts            types et constantes partagés (miroirs des enums Prisma)
  match.ts, progress.ts   logique pure, testée (Vitest)
  catalog/            service externe (Google Books, Open Library), cache, serveur
  ai/                 appels IA du module (sortie structurée Zod, coûts dans AiCall)
  dump/               definitions.ts (partagé), enrich.ts + execute.ts (serveur)
  queries.ts          lectures serveur pour les pages
  actions.ts          Server Actions (session vérifiée, entrées validées par Zod)
  components/         pages et composants (Server Components par défaut)
  onboarding.ts       hooks d'onboarding
  server.ts           la définition serveur enregistrée dans registry.server.ts
```

Les routes Next (`src/app/(app)/reading/…`) ne font qu'appeler les composants du module.

## Règles

- Tailwind uniquement, composants du design system ; couleurs via `MODULE_TONE_CLASSES`.
- TypeScript strict, sans `any` ; Zod à toutes les frontières (IA, API externes, actions).
- Textes dans `messages/*.json` (FR et EN), sous le namespace du module (ex. `reading.*`).
- Clés d'API côté serveur uniquement ; nouvelles variables dans `.env.example`.
- Coûts IA enregistrés dans `AiCall` (ajouter une valeur à l'enum `AiCallKind` si besoin).
