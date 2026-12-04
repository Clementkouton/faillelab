// Progression de leçon : création/mise à jour + attribution d'XP au premier achèvement.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession, accorderXp } from '@/lib/auth';

export async function POST(requete: NextRequest) {
  try {
    const session = await obtenirSession();
    if (!session) {
      return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
    }

    const corps = await requete.json();
    const lessonId: string = String(corps.lessonId ?? '');
    if (!lessonId) {
      return NextResponse.json({ message: 'lessonId requis.' }, { status: 400 });
    }

    const lecon = await prisma.lesson.findUnique({ where: { id: lessonId } });
    if (!lecon) {
      return NextResponse.json({ message: 'Leçon introuvable.' }, { status: 404 });
    }

    const existante = await prisma.userProgress.findUnique({
      where: { userId_lessonId: { userId: session.userId, lessonId } },
    });

    const currentStep = Math.min(Math.max(Number(corps.currentStep ?? existante?.currentStep ?? 1), 1), 5);
    const complete = typeof corps.completed === 'boolean' ? corps.completed : (existante?.completed ?? false);
    const quizScore =
      typeof corps.quizScore === 'number'
        ? Math.min(Math.max(Math.round(corps.quizScore), 0), 100)
        : (existante?.quizScore ?? null);

    const progres = await prisma.userProgress.upsert({
      where: { userId_lessonId: { userId: session.userId, lessonId } },
      create: {
        userId: session.userId,
        lessonId,
        currentStep,
        completed: complete,
        quizScore,
        completedAt: complete ? new Date() : null,
      },
      update: {
        currentStep,
        completed: complete || (existante?.completed ?? false),
        quizScore,
        completedAt: complete && !existante?.completed ? new Date() : existante?.completedAt ?? null,
      },
    });

    // Attribution d'XP : uniquement à la toute première complétion du lab.
    let xpGagne = 0;
    let rang = (await prisma.user.findUnique({ where: { id: session.userId } }))?.rank ?? '';
    if (complete && !existante?.completed) {
      const xpGains = quizScore !== null && quizScore < 80 ? Math.round(lecon.xpReward / 2) : lecon.xpReward;
      const resultat = await accorderXp(session.userId, xpGains);
      xpGagne = xpGains;
      rang = resultat?.rang.nom ?? rang;
    }

    return NextResponse.json({ ok: true, progression: { currentStep: progres.currentStep, completed: progres.completed, quizScore: progres.quizScore }, xpGagne, rang });
  } catch (erreur) {
    console.error('[api/progression]', erreur);
    return NextResponse.json({ message: 'Erreur serveur.' }, { status: 500 });
  }
}
