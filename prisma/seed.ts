// Seed FailleLab — Académie Premium : 31 leçons (5 parcours métiers) + 5 défis de revue de code + compte de démonstration.
// Exécution : npx prisma db seed  (ou bun run seed)
//
// Toutes les écritures sont des UPSERT sur slug : ré-exécuter le seed est idempotent
// et ne détruit jamais la progression des utilisateurs (UserProgress référence
// l'identifiant interne de la leçon, conservé lors des mises à jour).

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { parcours1Lecons } from './data/courses/parcours1-injections';
import { parcours2Lecons } from './data/courses/parcours2-frontend';
import { parcours3Lecons } from './data/courses/parcours3-auth';
import { parcours4Lecons } from './data/courses/parcours4-api';
import { parcours5Lecons } from './data/courses/parcours5-llm';
import { defisRevue } from './data/revue-defis';

const prisma = new PrismaClient();

/**
 * Les 6 leçons fondatrices ont été portées au niveau expert et renommées
 * pour l'Académie. La migration ci-dessous met à jour le slug SUR LA LIGNE
 * EXISTANTE (même identifiant interne) : la progression, les scores de quiz
 * et les certificats des utilisateurs sont intégralement conservés.
 */
const MIGRATIONS_SLUGS: { ancien: string; nouveau: string }[] = [
  { ancien: 'injection-sql', nouveau: 'sqli-auth-bypass' },
  { ancien: 'xss-reflechi-stocke', nouveau: 'xss-reflected-stored' },
  { ancien: 'csrf', nouveau: 'csrf-bank-transfer' },
  { ancien: 'idor', nouveau: 'idor-access-control' },
  { ancien: 'hachage-md5-faible', nouveau: 'weak-password-hashing' },
  { ancien: 'prompt-injection-llm', nouveau: 'llm-prompt-injection' },
];

async function migrerSlugsFondateurs() {
  for (const { ancien, nouveau } of MIGRATIONS_SLUGS) {
    const existante = await prisma.lesson.findUnique({ where: { slug: ancien } });
    if (!existante) continue; // déjà migrée (seed ré-exécuté) ou jamais seedée
    const conflit = await prisma.lesson.findUnique({ where: { slug: nouveau } });
    if (conflit && conflit.id !== existante.id) {
      // Leçon historique + leçon renommée coexistent (cas improbable) :
      // on supprime le doublon ancien pour garder un seul enregistrement.
      await prisma.lesson.delete({ where: { id: existante.id } });
      console.log(`  ↺ doublon ancien slug « ${ancien} » supprimé`);
      continue;
    }
    await prisma.lesson.update({ where: { id: existante.id }, data: { slug: nouveau } });
    console.log(`  ↪ slug migré : ${ancien} → ${nouveau} (progression conservée)`);
  }
}

async function main() {
  console.log('🌱 Seed FailleLab — Académie Premium (31 cours, 5 parcours)…');

  // 1. Migration des slugs des 6 leçons fondatrices (préserve lessonId et progression).
  await migrerSlugsFondateurs();

  // 2. Upsert des 31 leçons de l'Académie, parcours par parcours.
  const parcours = [
    parcours1Lecons,
    parcours2Lecons,
    parcours3Lecons,
    parcours4Lecons,
    parcours5Lecons,
  ];

  for (const leconsDuParcours of parcours) {
    for (const lecon of leconsDuParcours) {
      const existante = await prisma.lesson.findUnique({ where: { slug: lecon.slug } });

      const donnees = {
        slug: lecon.slug,
        title: lecon.title,
        category: lecon.category,
        difficulty: lecon.difficulty,
        xpReward: lecon.xpReward,
        estimatedMinutes: lecon.estimatedMinutes,
        summary: lecon.summary,
        order: lecon.order,
        isPublished: true,
        contentJson: lecon.content as unknown as object,
      };

      let leconDb;
      if (existante) {
        leconDb = await prisma.lesson.update({ where: { slug: lecon.slug }, data: donnees });
        await prisma.quizQuestion.deleteMany({ where: { lessonId: leconDb.id } });
      } else {
        leconDb = await prisma.lesson.create({ data: donnees });
      }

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
      }

      console.log(`  ✔ [${lecon.category}] « ${lecon.title} » — ${lecon.difficulty.toLowerCase()} · +${lecon.xpReward} XP (${lecon.quiz.length} questions)`);
    }
  }

  // 3. Défis de revue de code (Mode Revue).
  for (const defi of defisRevue) {
    const existant = await prisma.reviewChallenge.findFirst({
      where: { title: defi.title },
    });
    const donnees = {
      title: defi.title,
      language: defi.language,
      code: defi.code,
      vulnerableLine: defi.vulnerableLine,
      explanation: defi.explanation,
      difficulty: defi.difficulty,
      xpReward: defi.xpReward,
      order: defi.order,
    };
    if (existant) {
      await prisma.reviewChallenge.update({ where: { id: existant.id }, data: donnees });
    } else {
      await prisma.reviewChallenge.create({ data: donnees });
    }
    console.log(`  ✔ Défi revue de code « ${defi.title} »`);
  }

  // 4. Compte de démonstration : demo@faillelab.fr / Demo1234!
  // Le profil public /u/demo sert de vitrine : username « demo » + profil public activé.
  const hash = await bcrypt.hash('Demo1234!', 12);
  const demo = await prisma.user.upsert({
    where: { email: 'demo@faillelab.fr' },
    update: { username: 'demo', isPublicProfile: true },
    create: {
      name: 'Démo FailleLab',
      email: 'demo@faillelab.fr',
      username: 'demo',
      isPublicProfile: true,
      passwordHash: hash,
      emailVerified: new Date(),
      xp: 100,
      rank: 'Apprenti Sécurité',
      streak: 1,
      preferredLang: 'javascript',
      role: 'USER',
    },
  });

  // 5. Progression de démonstration : le premier lab du Parcours 1 est terminé.
  const sqli = await prisma.lesson.findUnique({ where: { slug: 'sqli-auth-bypass' } });
  if (sqli) {
    await prisma.userProgress.upsert({
      where: { userId_lessonId: { userId: demo.id, lessonId: sqli.id } },
      update: {},
      create: {
        userId: demo.id,
        lessonId: sqli.id,
        currentStep: 5,
        completed: true,
        quizScore: 80,
        completedAt: new Date(),
      },
    });
  }

  console.log('✅ Seed terminé : 31 leçons (5 parcours), 5 défis de revue de code, compte démo (demo@faillelab.fr / Demo1234!)');
}

main()
  .catch((e) => {
    console.error('❌ Erreur de seed :', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
