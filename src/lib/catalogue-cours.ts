// Catalogue de l'Académie FailleLab — 31 labs répartis en 5 Parcours Métiers.
//
// Stratégie « DB + repli » : la source primaire est la table Lesson (Neon).
// Si la base contient moins de 31 entrées (seed pas encore exécuté sur
// l'environnement de production), le catalogue est reconstruit depuis les
// données statiques de prisma/data/courses/ : la grille de l'Académie
// affiche TOUJOURS les 31 labs, et le seed postbuild resynchronise la base.

import { prisma } from "@/lib/prisma";
import { parcours1Lecons } from "@/prisma/data/courses/parcours1-injections";
import { parcours2Lecons } from "@/prisma/data/courses/parcours2-frontend";
import { parcours3Lecons } from "@/prisma/data/courses/parcours3-auth";
import { parcours4Lecons } from "@/prisma/data/courses/parcours4-api";
import { parcours5Lecons } from "@/prisma/data/courses/parcours5-llm";
import type { LeconSeed, LessonContent } from "@/prisma/data/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Niveau = "DEBUTANT" | "INTERMEDIAIRE" | "AVANCE";

/** Une carte du catalogue : métadonnées d'affichage d'un lab. */
export interface LeconCatalogue {
  /** Identifiant DB (null si la leçon vient du repli statique). */
  id: string | null;
  slug: string;
  title: string;
  category: string;
  difficulty: Niveau;
  xpReward: number;
  estimatedMinutes: number;
  summary: string;
  order: number;
  nbQuiz: number;
}

/** Leçon complète pour le moteur de lab (page /dashboard/labs/[slug]). */
export interface LeconComplete extends LeconCatalogue {
  id: string;
  content: LessonContent;
  quiz: { id: string; question: string; options: string[]; correctIndex: number; explanation: string }[];
}

// ---------------------------------------------------------------------------
// Repli statique : les 31 leçons de prisma/data/courses/
// ---------------------------------------------------------------------------

const LECONS_STATIQUES: LeconSeed[] = [
  ...parcours1Lecons,
  ...parcours2Lecons,
  ...parcours3Lecons,
  ...parcours4Lecons,
  ...parcours5Lecons,
].sort((a, b) => a.order - b.order);

const STATIQUES_PAR_SLUG = new Map<string, LeconSeed>(
  LECONS_STATIQUES.map((l): [string, LeconSeed] => [l.slug, l]),
);

// ---------------------------------------------------------------------------
// Les 5 Parcours Métiers (ordre du cursus, libellés des onglets)
// ---------------------------------------------------------------------------

export interface ParcoursMeta {
  numero: number;
  /** Valeur exacte du champ Lesson.category pour ce parcours. */
  category: string;
  /** Libellé de l'onglet de la barre de contrôle. */
  nomCourt: string;
}

export const PARCOURS_META: ParcoursMeta[] = [
  { numero: 1, category: "Injections & Fondamentaux", nomCourt: "1. Injections & Web" },
  { numero: 2, category: "Sécurité Frontend & Navigateur", nomCourt: "2. Frontend & Navigateur" },
  { numero: 3, category: "Authentification & Contrôle d'Accès", nomCourt: "3. Auth & Contrôle d'accès" },
  { numero: 4, category: "API, Fichiers & Cloud", nomCourt: "4. API & Cloud" },
  { numero: 5, category: "Sécurité IA & LLM", nomCourt: "5. Sécurité IA & LLM" },
];

// ---------------------------------------------------------------------------
// Fusion DB + repli statique
// ---------------------------------------------------------------------------

/**
 * Charge le catalogue complet (31 labs). La base est la source primaire ;
 * les leçons manquantes sont reconstruites depuis prisma/data/courses/.
 * Si la base est indisponible, le repli statique couvre l'intégralité.
 */
export async function chargerCatalogue(): Promise<LeconCatalogue[]> {
  const leconsDb = await prisma.lesson
    .findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      include: { _count: { select: { quizzes: true } } },
    })
    .catch(() => []);

  const parSlug = new Map<string, (typeof leconsDb)[number]>(
    leconsDb.map((l): [string, (typeof leconsDb)[number]] => [l.slug, l]),
  );
  const slugsCouverts = new Set<string>();

  const fusion: LeconCatalogue[] = LECONS_STATIQUES.map((statique) => {
    slugsCouverts.add(statique.slug);
    const db = parSlug.get(statique.slug);
    // La ligne DB n'est utilisée que si elle est « fraîche » : sa category
    // correspond à l'un des 5 Parcours Métiers (les 6 leçons fondatrices
    // seedées avant la refonte portent des catégories historiques — XSS,
    // CSRF, Autorisations… — qui seraient sinon affichées hors cursus).
    const dbFrais = db && PARCOURS_META.some((p) => p.category === db.category);
    if (dbFrais && db) {
      return {
        id: db.id,
        slug: db.slug,
        title: db.title,
        category: db.category,
        difficulty: db.difficulty as Niveau,
        xpReward: db.xpReward,
        estimatedMinutes: db.estimatedMinutes,
        summary: db.summary,
        order: statique.order,
        nbQuiz: db._count.quizzes,
      };
    }
    // Repli statique : leçon absente de la base (seed pas encore exécuté)
    // ou métadonnées historiques à réaligner sur le cursus des 5 parcours.
    return {
      id: dbFrais && db ? db.id : db?.id ?? null,
      slug: statique.slug,
      title: statique.title,
      category: statique.category,
      difficulty: statique.difficulty,
      xpReward: statique.xpReward,
      estimatedMinutes: statique.estimatedMinutes,
      summary: statique.summary,
      order: statique.order,
      nbQuiz: db ? db._count.quizzes : statique.quiz.length,
    };
  });

  // Sécurité : leçons présentes en base mais hors catalogue statique.
  for (const db of leconsDb) {
    if (!slugsCouverts.has(db.slug)) {
      fusion.push({
        id: db.id,
        slug: db.slug,
        title: db.title,
        category: db.category,
        difficulty: db.difficulty as Niveau,
        xpReward: db.xpReward,
        estimatedMinutes: db.estimatedMinutes,
        summary: db.summary,
        order: db.order,
        nbQuiz: db._count.quizzes,
      });
    }
  }

  return fusion.sort((a, b) => a.order - b.order);
}

/**
 * Charge une leçon complète (métadonnées + contenu + quiz) par slug.
 * Base d'abord, repli statique ensuite — les 31 labs s'ouvrent même si le
 * seed n'a pas encore été exécuté sur la base de production.
 */
export async function chargerLeconComplete(slug: string): Promise<LeconComplete | null> {
  const db = await prisma.lesson
    .findUnique({
      where: { slug, isPublished: true },
      include: {
        quizzes: { select: { id: true, question: true, options: true, correctIndex: true, explanation: true } },
      },
    })
    .catch(() => null);

  if (db) {
    return {
      id: db.id,
      slug: db.slug,
      title: db.title,
      category: db.category,
      difficulty: db.difficulty as Niveau,
      xpReward: db.xpReward,
      estimatedMinutes: db.estimatedMinutes,
      summary: db.summary,
      order: db.order,
      nbQuiz: db.quizzes.length,
      content: db.contentJson as unknown as LessonContent,
      quiz: db.quizzes,
    };
  }

  const statique = STATIQUES_PAR_SLUG.get(slug);
  if (!statique) return null;

  return {
    // Identifiant fictif : la progression ne peut pas être persistée tant que
    // la base ne contient pas la leçon (l'API renvoie 404, sans effet bloquant).
    id: `statique-${statique.slug}`,
    slug: statique.slug,
    title: statique.title,
    category: statique.category,
    difficulty: statique.difficulty,
    xpReward: statique.xpReward,
    estimatedMinutes: statique.estimatedMinutes,
    summary: statique.summary,
    order: statique.order,
    nbQuiz: statique.quiz.length,
    content: statique.content,
    quiz: statique.quiz.map((q, i) => ({ id: `${statique.slug}-q${i + 1}`, ...q })),
  };
}
