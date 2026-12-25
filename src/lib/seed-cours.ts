// Synchronisation du catalogue pédagogique (31 cours + défis de revue).
// Réutilisé par : POST /api/admin/operations/sync-courses (bouton 1 clic du
// panneau admin) et le seed postbuild (npx tsx prisma/seed.ts côté Vercel).
// Toutes les écritures sont des UPSERT par slug : ré-exécuter est idempotent
// et ne détruit jamais la progression des utilisateurs.

import { prisma } from './prisma';
import type { Difficulty } from '@prisma/client';
import { parcours1Lecons } from '../../prisma/data/courses/parcours1-injections';
import { parcours2Lecons } from '../../prisma/data/courses/parcours2-frontend';
import { parcours3Lecons } from '../../prisma/data/courses/parcours3-auth';
import { parcours4Lecons } from '../../prisma/data/courses/parcours4-api';
import { parcours5Lecons } from '../../prisma/data/courses/parcours5-llm';
import { defisRevue } from '../../prisma/data/revue-defis';

interface LeconSeed {
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  xpReward: number;
  estimatedMinutes: number;
  summary: string;
  order: number;
  content: unknown;
  quiz: { question: string; options: string[]; correctIndex: number; explanation: string }[];
}

interface DefiSeed {
  title: string;
  language: string;
  code: string;
  vulnerableLine: number;
  explanation: string;
  difficulty: string;
  xpReward: number;
  order: number;
}

/** Migration des 6 slugs fondateurs (préserve lessonId et progression). */
const MIGRATIONS_SLUGS: { ancien: string; nouveau: string }[] = [
  { ancien: 'injection-sql', nouveau: 'sqli-auth-bypass' },
  { ancien: 'xss-reflechi-stocke', nouveau: 'xss-reflected-stored' },
  { ancien: 'csrf', nouveau: 'csrf-bank-transfer' },
  { ancien: 'idor', nouveau: 'idor-access-control' },
  { ancien: 'hachage-md5-faible', nouveau: 'weak-password-hashing' },
  { ancien: 'prompt-injection-llm', nouveau: 'llm-prompt-injection' },
];

export interface ResultatSynchro {
  lecons: number;
  questions: number;
  defis: number;
  dureeMs: number;
}

/**
 * Synchronise le catalogue complet : migration des slugs, upsert des 31
 * leçons (quiz reconstruits), upsert des défis de revue de code.
 */
export async function synchroniserCours(): Promise<ResultatSynchro> {
  const debut = Date.now();

  // 1) Migration des slugs fondateurs (une seule fois — no-op ensuite).
  for (const { ancien, nouveau } of MIGRATIONS_SLUGS) {
    const existante = await prisma.lesson.findUnique({ where: { slug: ancien } });
    if (!existante) continue;
    const conflit = await prisma.lesson.findUnique({ where: { slug: nouveau } });
    if (conflit && conflit.id !== existante.id) {
      await prisma.lesson.delete({ where: { id: existante.id } });
      continue;
    }
    await prisma.lesson.update({ where: { id: existante.id }, data: { slug: nouveau } });
  }

  // 2) Upsert des 31 leçons, parcours par parcours.
  const parcours: LeconSeed[][] = [
    parcours1Lecons as unknown as LeconSeed[],
    parcours2Lecons as unknown as LeconSeed[],
    parcours3Lecons as unknown as LeconSeed[],
    parcours4Lecons as unknown as LeconSeed[],
    parcours5Lecons as unknown as LeconSeed[],
  ];

  let lecons = 0;
  let questions = 0;

  for (const leconsDuParcours of parcours) {
    for (const lecon of leconsDuParcours) {
      const donnees = {
        slug: lecon.slug,
        title: lecon.title,
        category: lecon.category,
        difficulty: lecon.difficulty as Difficulty,
        xpReward: lecon.xpReward,
        estimatedMinutes: lecon.estimatedMinutes,
        summary: lecon.summary,
        order: lecon.order,
        isPublished: true,
        contentJson: lecon.content as unknown as object,
      };

      const existante = await prisma.lesson.findUnique({ where: { slug: lecon.slug } });
      const leconDb = existante
        ? await prisma.lesson.update({ where: { slug: lecon.slug }, data: donnees })
        : await prisma.lesson.create({ data: donnees });

      await prisma.quizQuestion.deleteMany({ where: { lessonId: leconDb.id } });
      for (const q of lecon.quiz) {
        await prisma.quizQuestion.create({
          data: {
            lessonId: leconDb.id,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
          },
        });
        questions += 1;
      }
      lecons += 1;
    }
  }

  // 3) Défis de revue de code (Mode Revue).
  let defis = 0;
  for (const defi of defisRevue as unknown as DefiSeed[]) {
    const existant = await prisma.reviewChallenge.findFirst({
      where: { title: defi.title },
    });
    const donnees = {
      title: defi.title,
      language: defi.language,
      code: defi.code,
      vulnerableLine: defi.vulnerableLine,
      explanation: defi.explanation,
      difficulty: defi.difficulty as Difficulty,
      xpReward: defi.xpReward,
      order: defi.order,
    };
    if (existant) {
      await prisma.reviewChallenge.update({ where: { id: existant.id }, data: donnees });
    } else {
      await prisma.reviewChallenge.create({ data: donnees });
    }
    defis += 1;
  }

  return { lecons, questions, defis, dureeMs: Date.now() - debut };
}
