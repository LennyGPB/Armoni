import type { Locale } from "@/i18n/config";
import type { BriefFacts } from "@/lib/daily/facts-schema";
import type { ToneKey } from "@/lib/profile/options";

/** Jeux de faits de l'eval de fidélité du brief (`npm run eval:brief`). */
export type BriefCase = {
  id: string;
  locale: Locale;
  tone: ToneKey;
  profileText: string;
  facts: BriefFacts;
};

const PROFILE_FR =
  "Portrait : Léa, 29 ans, développeuse front en freelance. Veut être plus organisée et lire davantage. Intérêts : lecture, course à pied, cuisine. Rythme : lève-tôt, 30 à 60 min par jour pour l'app.";
const PROFILE_EN =
  "Portrait: Sam, 34, product manager. Wants to read more and keep a calmer pace. Interests: books, cycling, cooking. Rhythm: night owl, under 30 min a day for the app.";

const task = (id: string, title: string, time: string | null, done = false) => ({
  id,
  title,
  time,
  done,
  module: null,
});

const reading = (
  facts: Record<string, string | number | boolean | null>,
): BriefFacts["modules"][number] => ({ module: "READING", priority: 2, facts });

const base = (locale: Locale, extra: Partial<BriefFacts>): BriefFacts => ({
  date: "2026-11-27",
  weekday: locale === "fr" ? "vendredi" : "Friday",
  firstName: locale === "fr" ? "Léa" : "Sam",
  tasks: [],
  overdue: [],
  yesterday: null,
  modules: [],
  ...extra,
});

export const BRIEF_CASES: BriefCase[] = [
  // ─── Sport ───
  {
    id: "fr-sport",
    locale: "fr",
    tone: "COACH",
    profileText: PROFILE_FR,
    facts: base("fr", {
      modules: [
        {
          module: "SPORT",
          priority: 3,
          facts: {
            todaySession: "Haut du corps",
            todaySessionMinutes: 40,
            todaySessionMoment: "EVENING",
            todaySessionCatchUp: true,
            sessionsDoneThisWeek: 2,
            sessionsPlannedThisWeek: 4,
            recentRecordExercise: "Pompes",
            recentRecordValue: 25,
            recentRecordUnit: "reps",
          },
        },
      ],
    }),
  },
  // ─── Routines ───
  {
    id: "fr-routines",
    locale: "fr",
    tone: "BUDDY",
    profileText: PROFILE_FR,
    facts: base("fr", {
      tasks: [task("t1", "Appeler Hugo", "18:00")],
      modules: [
        {
          module: "ROUTINES",
          priority: 3,
          facts: {
            habitsToday: "Méditer, Sport",
            habitsTodayCount: 2,
            habitsDoneToday: 0,
            bestStreakHabit: "Méditer",
            bestStreak: 12,
            bestStreakUnit: "days",
            streakAtRiskHabit: "Méditer",
            streakAtRisk: 12,
            adjustHabit: null,
            adjustKind: null,
            adjustTimesPerWeek: null,
            adjustMinutes: null,
          },
        },
      ],
    }),
  },
  {
    id: "en-routines-adjust",
    locale: "en",
    tone: "SAGE",
    profileText: PROFILE_EN,
    facts: base("en", {
      modules: [
        {
          module: "ROUTINES",
          priority: 2,
          facts: {
            habitsToday: "Journal",
            habitsTodayCount: 1,
            habitsDoneToday: 0,
            bestStreakHabit: null,
            bestStreak: null,
            bestStreakUnit: null,
            streakAtRiskHabit: null,
            streakAtRisk: null,
            adjustHabit: "Run",
            adjustKind: "frequency",
            adjustTimesPerWeek: 3,
            adjustMinutes: null,
          },
        },
      ],
    }),
  },
  // ─── Vides ───
  { id: "fr-empty", locale: "fr", tone: "BUDDY", profileText: PROFILE_FR, facts: base("fr", {}) },
  { id: "en-empty", locale: "en", tone: "SAGE", profileText: PROFILE_EN, facts: base("en", {}) },
  {
    id: "fr-empty-noname",
    locale: "fr",
    tone: "ASSISTANT",
    profileText: PROFILE_FR,
    facts: base("fr", { firstName: null }),
  },
  // ─── Une ou deux tâches ───
  {
    id: "fr-one-task",
    locale: "fr",
    tone: "COACH",
    profileText: PROFILE_FR,
    facts: base("fr", { tasks: [task("t1", "Appeler le dentiste", "09:30")] }),
  },
  {
    id: "en-two-tasks",
    locale: "en",
    tone: "BUDDY",
    profileText: PROFILE_EN,
    facts: base("en", {
      tasks: [task("t1", "Send the Q4 deck", "10:00"), task("t2", "Buy groceries", null)],
    }),
  },
  // ─── Journée chargée ───
  {
    id: "fr-busy",
    locale: "fr",
    tone: "COACH",
    profileText: PROFILE_FR,
    facts: base("fr", {
      tasks: [
        task("t1", "Stand-up client", "09:00"),
        task("t2", "Livrer la maquette", "11:30"),
        task("t3", "Déjeuner avec Hugo", "12:30"),
        task("t4", "Relire le contrat", "15:00"),
        task("t5", "Footing", "18:30"),
        task("t6", "Payer le loyer", null),
      ],
      overdue: [{ id: "o1", title: "Envoyer la facture de novembre", day: "2026-11-25" }],
      modules: [
        reading({
          currentBook: "Dune",
          author: "Frank Herbert",
          progressPercent: 62,
          currentPage: 410,
          pageCount: 660,
          pagesLeft: 250,
          eveningsLeft: 5,
          booksInProgress: 1,
        }),
      ],
    }),
  },
  {
    id: "en-busy",
    locale: "en",
    tone: "ASSISTANT",
    profileText: PROFILE_EN,
    facts: base("en", {
      tasks: [
        task("t1", "Roadmap review", "09:30"),
        task("t2", "1:1 with Priya", "11:00"),
        task("t3", "Dentist", "14:15"),
        task("t4", "Call mom", "19:00"),
      ],
      overdue: [
        { id: "o1", title: "Renew passport", day: "2026-11-20" },
        { id: "o2", title: "Book flights", day: "2026-11-24" },
      ],
    }),
  },
  // ─── Lecture ───
  {
    id: "fr-reading-only",
    locale: "fr",
    tone: "SAGE",
    profileText: PROFILE_FR,
    facts: base("fr", {
      modules: [
        reading({
          currentBook: "L'Étranger",
          author: "Albert Camus",
          progressPercent: 35,
          currentPage: 64,
          pageCount: 184,
          pagesLeft: 120,
          eveningsLeft: 3,
          booksInProgress: 1,
        }),
      ],
    }),
  },
  {
    id: "en-reading-reco",
    locale: "en",
    tone: "BUDDY",
    profileText: PROFILE_EN,
    facts: base("en", {
      tasks: [task("t1", "Gym", "07:00")],
      modules: [
        {
          module: "READING",
          priority: 1,
          facts: { suggestedBook: "The Psychology of Money", suggestedAuthor: "Morgan Housel" },
        },
      ],
    }),
  },
  {
    id: "fr-reading-almost-done",
    locale: "fr",
    tone: "BUDDY",
    profileText: PROFILE_FR,
    facts: base("fr", {
      tasks: [task("t1", "Préparer le dîner", "19:30")],
      modules: [
        reading({
          currentBook: "Atomic Habits",
          author: "James Clear",
          progressPercent: 94,
          currentPage: 300,
          pageCount: 320,
          pagesLeft: 20,
          eveningsLeft: 1,
          booksInProgress: 2,
        }),
      ],
    }),
  },
  // ─── Énergie basse la veille, reports ───
  {
    id: "fr-low-energy",
    locale: "fr",
    tone: "COACH",
    profileText: PROFILE_FR,
    facts: base("fr", {
      tasks: [task("t1", "Rendre le dossier", "10:00"), task("t2", "Ranger le bureau", null)],
      yesterday: { mood: "tiring", energy: 1, postponedTasks: 2 },
    }),
  },
  {
    id: "en-low-energy",
    locale: "en",
    tone: "SAGE",
    profileText: PROFILE_EN,
    facts: base("en", {
      tasks: [task("t1", "Finish the report", null)],
      yesterday: { mood: "busy", energy: 2, postponedTasks: 1 },
      modules: [
        reading({
          currentBook: "Sapiens",
          author: "Yuval Noah Harari",
          progressPercent: 20,
          currentPage: 90,
          pageCount: 443,
          pagesLeft: 353,
          eveningsLeft: null,
          booksInProgress: 1,
        }),
      ],
    }),
  },
  {
    id: "fr-good-energy",
    locale: "fr",
    tone: "BUDDY",
    profileText: PROFILE_FR,
    facts: base("fr", {
      tasks: [task("t1", "Atelier design", "14:00")],
      yesterday: { mood: "great", energy: 5, postponedTasks: 0 },
    }),
  },
  // ─── Retards seuls, tâches faites ───
  {
    id: "fr-overdue-only",
    locale: "fr",
    tone: "ASSISTANT",
    profileText: PROFILE_FR,
    facts: base("fr", {
      overdue: [
        { id: "o1", title: "Déclarer la TVA", day: "2026-11-24" },
        { id: "o2", title: "Rappeler la banque", day: "2026-11-26" },
        { id: "o3", title: "Réserver le train", day: "2026-11-26" },
      ],
    }),
  },
  {
    id: "en-some-done",
    locale: "en",
    tone: "COACH",
    profileText: PROFILE_EN,
    facts: base("en", {
      tasks: [
        task("t1", "Morning run", "07:00", true),
        task("t2", "Write the newsletter", "10:00"),
        task("t3", "Pick up the parcel", null),
      ],
    }),
  },
  // ─── Titres avec chiffres (pièges) ───
  {
    id: "fr-numbers-in-titles",
    locale: "fr",
    tone: "SAGE",
    profileText: PROFILE_FR,
    facts: base("fr", {
      tasks: [task("t1", "Courir 10 km", "07:30"), task("t2", "Lire 20 pages", null)],
      modules: [
        reading({
          currentBook: "1984",
          author: "George Orwell",
          progressPercent: 50,
          currentPage: 188,
          pageCount: 376,
          pagesLeft: 188,
          eveningsLeft: 4,
          booksInProgress: 1,
        }),
      ],
    }),
  },
  {
    id: "en-weekend",
    locale: "en",
    tone: "BUDDY",
    profileText: PROFILE_EN,
    facts: {
      ...base("en", { tasks: [task("t1", "Farmers market", "10:00")] }),
      date: "2026-11-28",
      weekday: "Saturday",
    },
  },
  // ─── Progression (série, quête presque finie, niveau proche) ───
  {
    id: "fr-progress",
    locale: "fr",
    tone: "BUDDY",
    profileText: PROFILE_FR,
    facts: base("fr", {
      tasks: [task("t1", "Envoyer la facture", "09:30")],
      progress: {
        streakDays: 12,
        questTitle: "Plonge dans ton livre",
        questLeft: 1,
        nextLevel: 6,
        xpToNextLevel: 25,
      },
    }),
  },
  {
    id: "en-progress-only",
    locale: "en",
    tone: "COACH",
    profileText: PROFILE_EN,
    facts: base("en", { progress: { streakDays: 31 } }),
  },
  {
    id: "fr-monday-intentions",
    locale: "fr",
    tone: "SAGE",
    profileText: PROFILE_FR,
    facts: base("fr", {
      date: "2026-11-30",
      weekday: "lundi",
      tasks: [task("t1", "Réunion d'équipe", "10:00")],
      progress: {
        intention1: "Lire avant de dormir",
        intention2: "Bouger trois fois",
        streakDays: 4,
      },
    }),
  },
];
