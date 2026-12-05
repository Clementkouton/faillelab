// Seed FailleLab : 6 leçons complètes + 5 défis de revue de code + compte de démonstration.
// Exécution : npx prisma db seed  (ou bun run seed)

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { leconSqli } from './data/lecon-sqli';
import { leconXss } from './data/lecon-xss';
import { leconCsrf } from './data/lecon-csrf';
import { leconIdor } from './data/lecon-idor';
import { leconMd5 } from './data/lecon-md5';
import { leconLlm } from './data/lecon-llm';
import { defisRevue } from './data/revue-defis';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seed FailleLab — démarrage…');

  const lecons = [leconSqli, leconXss, leconCsrf, leconIdor, leconMd5, leconLlm];

  for (const lecon of lecons) {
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

    console.log(`  ✔ Leçon « ${lecon.title} » (${lecon.quiz.length} questions de quiz)`);
  }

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

  // Compte de démonstration : demo@faillelab.fr / Demo1234!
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

  const sqli = await prisma.lesson.findUnique({ where: { slug: 'injection-sql' } });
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

  console.log('✅ Seed terminé : 6 leçons, 5 défis de revue de code, compte démo (demo@faillelab.fr / Demo1234!)');
}

main()
  .catch((e) => {
    console.error('❌ Erreur de seed :', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
