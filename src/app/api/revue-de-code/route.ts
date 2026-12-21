// Revue de Code : liste des défis + validation d'une réponse (ligne cliquée).

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession, accorderXp } from '@/lib/auth';

export async function GET() {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const defis = await prisma.reviewChallenge.findMany({
    orderBy: { order: 'asc' },
    select: {
      id: true,
      title: true,
      language: true,
      code: true,
      difficulty: true,
      xpReward: true,
      explanation: true,
      vulnerableLine: true,
    },
  });

  // La ligne vulnérable n'est PAS envoyée au client avant la validation.
  const defisSansSolution = defis.map(({ vulnerableLine, explanation, ...d }) => ({
    ...d,
    nombreDeLignes: d.code.split('\n').length,
  }));

  return NextResponse.json({ defis: defisSansSolution });
}

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  try {
    const corps = await requete.json();
    const defiId: string = String(corps.defiId ?? '');
    const ligneProposee: number = Number(corps.ligne ?? 0);
    const dureeSecondes: number = Math.max(0, Math.min(Number(corps.duree ?? 0), 600));

    const defi = await prisma.reviewChallenge.findUnique({ where: { id: defiId } });
    if (!defi) {
      return NextResponse.json({ message: 'Défi introuvable.' }, { status: 404 });
    }

    const correct = ligneProposee === defi.vulnerableLine;

    let xpGagne = 0;
    if (correct) {
      // Bonus de rapidité : jusqu'à +40 % si trouvé en moins de 20 secondes.
      const bonus = dureeSecondes <= 20 ? 1.4 : dureeSecondes <= 45 ? 1.2 : 1;
      xpGagne = Math.round(defi.xpReward * bonus);
      await accorderXp(session.userId, xpGagne);
    }

    return NextResponse.json({
      correct,
      ligneVulnerable: defi.vulnerableLine,
      explanation: defi.explanation,
      xpGagne,
    });
  } catch (erreur) {
    console.error('[api/revue-de-code]', erreur);
    return NextResponse.json({ message: 'Erreur serveur.' }, { status: 500 });
  }
}
