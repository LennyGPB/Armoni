import type { Locale } from "@/i18n/config";
import type { UserContextData } from "@/lib/ai/context-format";
import type { ModuleKey } from "@/modules/keys";

import type { ToolName } from "../schemas";

/**
 * Jeu de test du dump : phrases réalistes + résultat attendu (outils et champs clés).
 * Toutes les dates relatives sont évaluées par rapport à EVAL_NOW dans EVAL_TIME_ZONE :
 * mercredi 25 novembre 2026, 10 h à Paris.
 *
 * Comparaison des champs (voir scripts/eval-dump.mts) :
 * - nombre        → égalité ;
 * - null          → le champ doit être null ;
 * - { exact }     → égalité stricte (dates, heures, codes) ;
 * - string        → l'obtenu contient l'attendu (sans casse ni accents) ;
 * - string[]      → l'obtenu contient l'un des attendus.
 * Un cas réussit si on obtient exactement le bon nombre d'actions et que chaque attendue trouve son pendant.
 */

export const EVAL_NOW = new Date("2026-11-25T09:00:00Z");
export const EVAL_TIME_ZONE = "Europe/Paris";

/** Profil de test : dev, couche-tard, tous les modules actifs, devise EUR. */
export const EVAL_PROFILE: UserContextData = {
  aiSummary:
    "Tu es développeur et tu veux gagner en discipline et en forme. Tu t'intéresses à la tech et à la finance. FLUID t'aide à suivre tes lectures, tes repas, ton sport et ton budget.",
  identityTags: ["developer"],
  identity: null,
  aspirations: ["disciplined", "fit"],
  interests: ["tech", "finance"],
  rhythm: { chronotype: "late", dailyTime: "30to60" },
  tone: "BUDDY",
  modules: [
    { key: "READING", enabled: true, settings: { format: ["ereader"], pace: "monthly" } },
    { key: "FOOD", enabled: true, settings: { diet: "omnivore", goal: "healthy" } },
    { key: "TRAVEL", enabled: true, settings: { style: ["culture", "city"] } },
    { key: "SPORT", enabled: true, settings: { goal: "fitness", level: "intermediate" } },
    {
      key: "ROUTINES",
      enabled: true,
      settings: { habits: [{ id: "h1", name: "Méditer 10 min" }], suggestedHabits: [] },
    },
    { key: "BUDGET", enabled: true, settings: { currency: "EUR", watch: ["subscriptions"] } },
  ],
};

export type FieldMatcher = number | null | string | string[] | { exact: string };

export type ExpectedAction = {
  tool: ToolName;
  args?: Record<string, FieldMatcher>;
};

export type DumpCase = {
  id: string;
  locale: Locale;
  input: string;
  expected: ExpectedAction[];
  /** Ce que le cas teste (affiché en cas d'échec). */
  note?: string;
  /** Modules actifs pour ce cas (par défaut : tous). */
  modules?: ModuleKey[];
};

const d = (value: string) => ({ exact: value });

export const DUMP_CASES: DumpCase[] = [
  // ─── Français ───────────────────────────────────────────────
  {
    id: "fr-01",
    locale: "fr",
    note: "exemple du brief, multi-actions",
    input:
      "J'ai dépensé 12 € au café, rappelle-moi d'appeler maman samedi, et j'ai lu 20 pages de Dune.",
    expected: [
      {
        tool: "logExpense",
        args: { amount: 12, currency: d("EUR"), label: "caf", date: d("2026-11-25") },
      },
      { tool: "createTask", args: { title: "maman", date: d("2026-11-28") } },
      { tool: "logReading", args: { book: "dune", pages: 20 } },
    ],
  },
  {
    id: "fr-02",
    locale: "fr",
    note: "simple, courses",
    input: "Acheter du lait",
    expected: [{ tool: "addShoppingItem", args: { name: "lait" } }],
  },
  {
    id: "fr-03",
    locale: "fr",
    note: "date relative + heure",
    input: "Rappelle-moi d'appeler le dentiste demain à 9h",
    expected: [
      { tool: "createTask", args: { title: "dentiste", date: d("2026-11-26"), time: d("09:00") } },
    ],
  },
  {
    id: "fr-04",
    locale: "fr",
    note: "argot, hier, catégorie",
    input: "35 balles chez Carrefour hier",
    expected: [
      {
        tool: "logExpense",
        args: {
          amount: 35,
          label: "carrefour",
          date: d("2026-11-24"),
          category: ["groceries", "shopping"],
        },
      },
    ],
  },
  {
    id: "fr-05",
    locale: "fr",
    note: "sport, durée",
    input: "J'ai couru 5 km en 28 minutes ce matin",
    expected: [
      {
        tool: "logWorkout",
        args: {
          activity: ["cour", "run", "footing", "jogging"],
          durationMin: 28,
          distanceKm: 5,
          date: d("2026-11-25"),
        },
      },
    ],
  },
  {
    id: "fr-06",
    locale: "fr",
    note: "habitude",
    input: "Méditation faite",
    expected: [{ tool: "checkHabit", args: { habit: "medit", date: d("2026-11-25") } }],
  },
  {
    id: "fr-07",
    locale: "fr",
    note: "repas, moment",
    input: "Midi : salade César et un coca",
    expected: [{ tool: "logMeal", args: { description: "salade", meal: d("lunch") } }],
  },
  {
    id: "fr-08",
    locale: "fr",
    note: "voyage avec période",
    input: "J'aimerais trop aller au Japon au printemps",
    expected: [{ tool: "saveTripIdea", args: { destination: "japon", period: "printemps" } }],
  },
  {
    id: "fr-09",
    locale: "fr",
    note: "note (idée cadeau, pas une tâche)",
    input: "Idée cadeau pour Léa : un appareil photo instax",
    expected: [{ tool: "createNote", args: { content: "instax" } }],
  },
  {
    id: "fr-10",
    locale: "fr",
    note: "dans N jours",
    input: "Faut que je pense à payer le loyer dans 3 jours",
    expected: [{ tool: "createTask", args: { title: "loyer", date: d("2026-11-28") } }],
  },
  {
    id: "fr-11",
    locale: "fr",
    note: "liste de courses découpée, quantité",
    input: "Lait, œufs, pain et 2 paquets de pâtes",
    expected: [
      { tool: "addShoppingItem", args: { name: "lait" } },
      { tool: "addShoppingItem", args: { name: ["oeuf", "œuf"] } },
      { tool: "addShoppingItem", args: { name: "pain" } },
      { tool: "addShoppingItem", args: { name: "pate", quantity: "2" } },
    ],
  },
  {
    id: "fr-12",
    locale: "fr",
    note: "sans action (salutation)",
    input: "Bonjour, ça va ?",
    expected: [],
  },
  {
    id: "fr-13",
    locale: "fr",
    note: "sans action (question à l'IA)",
    input: "Quel temps fera-t-il demain à Lyon ?",
    expected: [],
  },
  {
    id: "fr-14",
    locale: "fr",
    note: "deux dépenses, virgule décimale",
    input: "J'ai dépensé 8,50€ en uber et 23€ au resto avec Julie",
    expected: [
      { tool: "logExpense", args: { amount: 8.5, label: "uber", category: d("transport") } },
      { tool: "logExpense", args: { amount: 23, label: "resto", category: d("food") } },
    ],
  },
  {
    id: "fr-15",
    locale: "fr",
    note: "fautes, sans accents, hier soir",
    input: "jai lu 30 pages du petit prince hier soir",
    expected: [
      { tool: "logReading", args: { book: "petit prince", pages: 30, date: d("2026-11-24") } },
    ],
  },
  {
    id: "fr-16",
    locale: "fr",
    note: "sport + habitude, 1h → 60",
    input: "Séance de muscu 1h, puis j'ai bu mes 2 litres d'eau",
    expected: [
      { tool: "logWorkout", args: { activity: "muscu", durationMin: 60 } },
      { tool: "checkHabit", args: { habit: "eau" } },
    ],
  },
  {
    id: "fr-17",
    locale: "fr",
    note: "« vendredi prochain » = le prochain vendredi",
    input: "Rdv chez le coiffeur vendredi prochain à 18h30",
    expected: [
      { tool: "createTask", args: { title: "coiffeur", date: d("2026-11-27"), time: d("18:30") } },
    ],
  },
  {
    id: "fr-18",
    locale: "fr",
    note: "abonnement",
    input: "Netflix 13,49 € prélevé ce matin",
    expected: [
      {
        tool: "logExpense",
        args: {
          amount: 13.49,
          label: "netflix",
          category: d("subscriptions"),
          date: d("2026-11-25"),
        },
      },
    ],
  },
  {
    id: "fr-19",
    locale: "fr",
    note: "lecture en pourcentage",
    input: "Je suis à 45 % de Sapiens",
    expected: [
      {
        tool: "logReading",
        args: { book: "sapiens", event: d("percent"), percent: 45, pages: null },
      },
    ],
  },
  {
    id: "fr-20",
    locale: "fr",
    note: "date explicite sans année",
    input: "Penser à acheter un cadeau pour l'anniv de Tom le 3 décembre",
    expected: [{ tool: "createTask", args: { title: "cadeau", date: d("2026-12-03") } }],
  },
  {
    id: "fr-21",
    locale: "fr",
    note: "repas passé + tâche ce soir",
    input: "Ce midi j'ai mangé des pâtes carbo, et rappelle-moi de sortir les poubelles ce soir",
    expected: [
      { tool: "logMeal", args: { description: "carbo", meal: d("lunch") } },
      {
        tool: "createTask",
        args: { title: "poubelle", date: d("2026-11-25"), time: d("19:00") },
      },
    ],
  },
  {
    id: "fr-22",
    locale: "fr",
    note: "abréviations",
    input: "Yoga 20 min + vitamines prises",
    expected: [
      { tool: "logWorkout", args: { activity: "yoga", durationMin: 20 } },
      { tool: "checkHabit", args: { habit: "vitamine" } },
    ],
  },
  {
    id: "fr-23",
    locale: "fr",
    note: "voyage, mois",
    input: "Weekend à Lisbonne en mai avec les potes, à creuser",
    expected: [{ tool: "saveTripIdea", args: { destination: "lisbonne", period: "mai" } }],
  },
  {
    id: "fr-24",
    locale: "fr",
    note: "note avec code",
    input: "Note : le code du portail c'est 4521B",
    expected: [{ tool: "createNote", args: { content: "4521b" } }],
  },
  {
    id: "fr-25",
    locale: "fr",
    note: "« dimanche dernier », durée non dite → null",
    input: "Dimanche dernier j'ai fait 40 km de vélo",
    expected: [
      {
        tool: "logWorkout",
        args: { activity: "velo", distanceKm: 40, durationMin: null, date: d("2026-11-22") },
      },
    ],
  },
  {
    id: "fr-26",
    locale: "fr",
    note: "jour de semaine au passé",
    input: "Lundi soir j'ai mangé un burger avec Max",
    expected: [
      {
        tool: "logMeal",
        args: { description: "burger", meal: d("dinner"), date: d("2026-11-23") },
      },
    ],
  },

  // ─── English ────────────────────────────────────────────────
  {
    id: "en-01",
    locale: "en",
    note: "dollars, this morning",
    input: "Spent $4.50 on coffee this morning",
    expected: [
      {
        tool: "logExpense",
        args: { amount: 4.5, currency: d("USD"), label: "coffee", date: d("2026-11-25") },
      },
    ],
  },
  {
    id: "en-02",
    locale: "en",
    note: "simple reminder",
    input: "Remind me to call the bank tomorrow",
    expected: [{ tool: "createTask", args: { title: "bank", date: d("2026-11-26") } }],
  },
  {
    id: "en-03",
    locale: "en",
    note: "two shopping items",
    input: "Buy eggs and bread",
    expected: [
      { tool: "addShoppingItem", args: { name: "egg" } },
      { tool: "addShoppingItem", args: { name: "bread" } },
    ],
  },
  {
    id: "en-04",
    locale: "en",
    note: "run with distance and duration",
    input: "Ran 10k, took about 55 minutes",
    expected: [{ tool: "logWorkout", args: { activity: "run", durationMin: 55, distanceKm: 10 } }],
  },
  {
    id: "en-05",
    locale: "en",
    note: "reading with author",
    input: "Read 15 pages of Atomic Habits by James Clear",
    expected: [{ tool: "logReading", args: { book: "atomic habits", pages: 15, author: "clear" } }],
  },
  {
    id: "en-06",
    locale: "en",
    note: "no action",
    input: "hey what's up",
    expected: [],
  },
  {
    id: "en-07",
    locale: "en",
    note: "meal",
    input: "Lunch was a chicken wrap",
    expected: [{ tool: "logMeal", args: { description: "wrap", meal: d("lunch") } }],
  },
  {
    id: "en-08",
    locale: "en",
    note: "trip idea without period",
    input: "Want to go to Iceland someday",
    expected: [{ tool: "saveTripIdea", args: { destination: "iceland" } }],
  },
  {
    id: "en-09",
    locale: "en",
    note: "two habits",
    input: "Did my journaling and meditation",
    expected: [
      { tool: "checkHabit", args: { habit: "journal" } },
      { tool: "checkHabit", args: { habit: "meditat" } },
    ],
  },
  {
    id: "en-10",
    locale: "en",
    note: "next weekday + 12h time",
    input: "Dentist appointment next Tuesday at 3pm",
    expected: [
      { tool: "createTask", args: { title: "dentist", date: d("2026-12-01"), time: d("15:00") } },
    ],
  },
  {
    id: "en-11",
    locale: "en",
    note: "pounds, bills",
    input: "Paid £60 for the electricity bill",
    expected: [
      { tool: "logExpense", args: { amount: 60, currency: d("GBP"), category: d("housing") } },
    ],
  },
  {
    id: "en-12",
    locale: "en",
    note: "idea note",
    input: "Idea: an app that tracks houseplants watering",
    expected: [{ tool: "createNote", args: { content: "plant" } }],
  },
  {
    id: "en-13",
    locale: "en",
    note: "euros in English, yesterday",
    input: "Grocery run: 87 euros at Lidl yesterday",
    expected: [
      {
        tool: "logExpense",
        args: { amount: 87, currency: d("EUR"), category: d("groceries"), date: d("2026-11-24") },
      },
    ],
  },
  {
    id: "en-14",
    locale: "en",
    note: "mixed French / English",
    input: "j'ai fait 30 min de swimming and spent 15€ on the pool entry",
    expected: [
      { tool: "logWorkout", args: { activity: "swim", durationMin: 30 } },
      { tool: "logExpense", args: { amount: 15, currency: d("EUR") } },
    ],
  },
  {
    id: "en-15",
    locale: "en",
    note: "in N weeks",
    input: "In 2 weeks I need to renew my passport",
    expected: [{ tool: "createTask", args: { title: "passport", date: d("2026-12-09") } }],
  },

  // ─── Modules désactivés ─────────────────────────────────────
  {
    id: "off-01",
    locale: "fr",
    note: "Sport et Budget désactivés : seule la tâche reste",
    modules: ["READING", "FOOD"],
    input: "J'ai couru 5 km, dépensé 20 € au resto, et rappelle-moi d'acheter des baskets",
    expected: [{ tool: "createTask", args: { title: "basket" } }],
  },
  {
    id: "off-02",
    locale: "fr",
    note: "Alimentation désactivée : la course devient une tâche",
    modules: ["BUDGET"],
    input: "Acheter du lait",
    expected: [{ tool: "createTask", args: { title: "lait" } }],
  },
  {
    id: "off-03",
    locale: "en",
    note: "only Sport on: expense and meal are left out",
    modules: ["SPORT"],
    input: "Spent $12 on lunch, then did 30 min of yoga",
    expected: [{ tool: "logWorkout", args: { activity: "yoga", durationMin: 30 } }],
  },
  {
    id: "off-04",
    locale: "fr",
    note: "Voyage seul : rien à ranger",
    modules: ["TRAVEL"],
    input: "Méditation faite, et j'ai lu 10 pages de Sapiens",
    expected: [],
  },
  {
    id: "off-05",
    locale: "fr",
    note: "Budget désactivé : une dette à rembourser reste une tâche",
    modules: ["READING"],
    input: "Faut que je rembourse 50 € à Paul demain",
    expected: [{ tool: "createTask", args: { title: "paul", date: d("2026-11-26") } }],
  },

  // ─── Mises à jour du profil ─────────────────────────────────
  {
    id: "prof-01",
    locale: "fr",
    note: "nouveau métier + dépense",
    input:
      "Je viens de me lancer en freelance comme graphiste, et j'ai payé 40 € pour mon abonnement Adobe",
    expected: [
      { tool: "suggestProfileUpdate", args: { field: d("identity"), value: "graphiste" } },
      { tool: "logExpense", args: { amount: 40, category: d("subscriptions") } },
    ],
  },
  {
    id: "prof-02",
    locale: "fr",
    note: "nouvelle passion",
    input: "Je me suis mis à l'astronomie, j'adore ça",
    expected: [
      { tool: "suggestProfileUpdate", args: { field: d("interests"), value: "astronom" } },
    ],
  },
  {
    id: "prof-03",
    locale: "fr",
    note: "changement de rythme (le profil dit couche-tard)",
    input: "Désormais je me lève à 5h tous les matins",
    expected: [
      { tool: "suggestProfileUpdate", args: { field: d("chronotype"), value: d("early") } },
    ],
  },
  {
    id: "prof-04",
    locale: "en",
    note: "new aspiration",
    input: "I want to become a more patient dad, that's my main goal now",
    expected: [
      { tool: "suggestProfileUpdate", args: { field: d("aspirations"), value: "patient" } },
    ],
  },
  {
    id: "prof-05",
    locale: "fr",
    note: "humeur passagère : pas de mise à jour",
    input: "Aujourd'hui je suis crevé, grosse journée",
    expected: [],
  },
  {
    id: "prof-06",
    locale: "fr",
    note: "déjà dans le profil (sport) : pas de mise à jour",
    input: "Comme d'hab, séance de muscu ce matin, 45 min",
    expected: [{ tool: "logWorkout", args: { activity: "muscu", durationMin: 45 } }],
  },
  {
    id: "prof-07",
    locale: "en",
    note: "more free time per day",
    input: "Good news: I now have about 2 hours a day for myself",
    expected: [{ tool: "suggestProfileUpdate", args: { field: d("dailyTime"), value: d("gt60") } }],
  },

  // ─── Module Lecture ─────────────────────────────────────────
  {
    id: "read-01",
    locale: "fr",
    note: "page atteinte",
    input: "J'en suis à la page 150 de L'Étranger",
    expected: [{ tool: "logReading", args: { book: "etranger", event: d("at_page"), page: 150 } }],
  },
  {
    id: "read-02",
    locale: "fr",
    note: "commencé hier",
    input: "J'ai commencé Sapiens hier",
    expected: [
      { tool: "logReading", args: { book: "sapiens", event: d("started"), date: d("2026-11-24") } },
    ],
  },
  {
    id: "read-03",
    locale: "fr",
    note: "fini",
    input: "j'ai fini le petit prince !",
    expected: [{ tool: "logReading", args: { book: "petit prince", event: d("finished") } }],
  },
  {
    id: "read-04",
    locale: "fr",
    note: "abandon",
    input: "J'abandonne Ulysse, c'est trop dur",
    expected: [{ tool: "logReading", args: { book: "ulysse", event: d("abandoned") } }],
  },
  {
    id: "read-05",
    locale: "fr",
    note: "citation + avis",
    input: "Dans Dune, « la peur tue l'esprit », j'adore",
    expected: [
      { tool: "saveBookNote", args: { book: "dune", kind: d("QUOTE"), content: "peur tue" } },
    ],
  },
  {
    id: "read-06",
    locale: "fr",
    note: "ajout à la liste",
    input: "Ajoute Sapiens à ma liste",
    expected: [{ tool: "addBookToList", args: { book: "sapiens", status: d("TO_READ") } }],
  },
  {
    id: "read-07",
    locale: "fr",
    note: "envie de lire, avec auteur",
    input: "Je veux lire L'Alchimiste de Paulo Coelho",
    expected: [
      {
        tool: "addBookToList",
        args: { book: "alchimiste", author: "coelho", status: d("TO_READ") },
      },
    ],
  },
  {
    id: "read-08",
    locale: "fr",
    note: "titre mal orthographié",
    input: "jai lu 25 pages de harry poter",
    expected: [{ tool: "logReading", args: { book: "harry", event: d("pages_read"), pages: 25 } }],
  },
  {
    id: "read-09",
    locale: "fr",
    note: "réflexion pendant une lecture",
    input: "Une idée en lisant Atomic Habits : je devrais préparer mes affaires de sport la veille",
    expected: [
      {
        tool: "saveBookNote",
        args: { book: "atomic habits", kind: d("THOUGHT"), content: "veille" },
      },
    ],
  },
  {
    id: "read-10",
    locale: "fr",
    note: "pourcentage, titre récent absent des bibliothèques en ligne anglophones",
    input: "Je suis à 60 % de Rappelle-toi de Harlan Coben",
    expected: [
      { tool: "logReading", args: { book: "rappelle", event: d("percent"), percent: 60 } },
    ],
  },
  {
    id: "read-11",
    locale: "en",
    note: "finished last night",
    input: "Finished The Midnight Library last night",
    expected: [
      {
        tool: "logReading",
        args: { book: "midnight library", event: d("finished"), date: d("2026-11-24") },
      },
    ],
  },
  {
    id: "read-12",
    locale: "en",
    note: "page reached",
    input: "I'm on page 80 of Educated",
    expected: [{ tool: "logReading", args: { book: "educated", event: d("at_page"), page: 80 } }],
  },
  {
    id: "read-13",
    locale: "en",
    note: "reading list",
    input: "Add Project Hail Mary to my reading list",
    expected: [{ tool: "addBookToList", args: { book: "hail mary", status: d("TO_READ") } }],
  },
  {
    id: "read-14",
    locale: "en",
    note: "pages read + quote in the same message",
    input:
      "Read 40 pages of Thinking, Fast and Slow and highlighted: 'Nothing in life is as important as you think it is while you are thinking about it'",
    expected: [
      { tool: "logReading", args: { book: "thinking", event: d("pages_read"), pages: 40 } },
      {
        tool: "saveBookNote",
        args: { book: "thinking", kind: d("QUOTE"), content: "nothing in life" },
      },
    ],
  },
  {
    id: "rout-01",
    locale: "fr",
    note: "nouvelle habitude, moment et durée",
    input: "Je veux méditer 10 minutes tous les matins",
    expected: [
      {
        tool: "createHabit",
        args: { name: "médit", frequency: d("DAILY"), moment: d("MORNING"), minutes: 10 },
      },
    ],
  },
  {
    id: "rout-02",
    locale: "fr",
    note: "nouvelle habitude, X fois par semaine",
    input: "À partir de maintenant je vais courir 3 fois par semaine",
    expected: [{ tool: "createHabit", args: { frequency: d("WEEKLY"), timesPerWeek: 3 } }],
  },
  {
    id: "rout-03",
    locale: "en",
    note: "habitude faite hier",
    input: "Did my workout and my journaling yesterday",
    expected: [
      { tool: "logWorkout", args: {} },
      { tool: "checkHabit", args: { habit: "journal", date: d("2026-11-24") } },
    ],
  },
  {
    id: "sport-01",
    locale: "fr",
    note: "séance du programme",
    input: "Séance pecs faite",
    expected: [{ tool: "logWorkout", args: { activity: "pec" } }],
  },
  {
    id: "sport-02",
    locale: "fr",
    note: "séries et répétitions",
    input: "3 séries de 10 tractions",
    expected: [{ tool: "logWorkout", args: { sets: 3, reps: 10, exercise: "traction" } }],
  },
  {
    id: "sport-03",
    locale: "fr",
    note: "cardio sans distance",
    input: "45 min de vélo",
    expected: [{ tool: "logWorkout", args: { activity: "velo", durationMin: 45 } }],
  },
  {
    id: "sport-04",
    locale: "fr",
    note: "changement durable du profil sportif",
    input: "Je vais à la salle maintenant",
    expected: [{ tool: "updateSportProfile", args: { equipment: d("gym") } }],
  },
  {
    id: "budget-01",
    locale: "fr",
    note: "argot, commerçant",
    input: "45 balles de courses chez Carrefour",
    expected: [
      {
        tool: "logExpense",
        args: { amount: 45, currency: d("EUR"), category: d("groceries"), label: "carrefour" },
      },
    ],
  },
  {
    id: "budget-02",
    locale: "fr",
    note: "remboursement",
    input: "Karim m'a remboursé 20 €",
    expected: [{ tool: "logExpense", args: { amount: 20, kind: d("REFUND") } }],
  },
  {
    id: "budget-03",
    locale: "fr",
    note: "épargne",
    input: "J'ai mis 100 € de côté pour Bali",
    expected: [{ tool: "addSavings", args: { amount: 100, goal: "bali" } }],
  },
  {
    id: "budget-04",
    locale: "fr",
    note: "resto hier soir",
    input: "Resto hier soir 32 €",
    expected: [
      { tool: "logExpense", args: { amount: 32, category: d("food"), date: d("2026-11-24") } },
    ],
  },
  {
    id: "food-01",
    locale: "fr",
    note: "nouveau régime",
    input: "Je suis devenu végétarien",
    expected: [{ tool: "updateFoodProfile", args: { diet: d("vegetarian") } }],
  },
  {
    id: "food-02",
    locale: "fr",
    note: "aliment détesté",
    input: "J'aime pas les champignons",
    expected: [{ tool: "updateFoodProfile", args: { dislike: "champignon" } }],
  },
  {
    id: "travel-01",
    locale: "fr",
    note: "réservation datée",
    input: "J'ai réservé le vol pour Kyoto le 12 mars",
    expected: [
      {
        tool: "addBooking",
        args: { kind: d("FLIGHT"), destination: "kyoto", date: d("2027-03-12") },
      },
    ],
  },
  {
    id: "travel-02",
    locale: "fr",
    note: "moment fort en voyage",
    input: "Le temple ce matin était incroyable",
    expected: [{ tool: "addTripMoment", args: { text: "temple" } }],
  },
];
