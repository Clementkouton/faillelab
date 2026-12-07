// Victoire sur un scénario de crise SOC : +150 XP, une seule fois par
// scénario (contrainte d'unicité userId + scenarioId en base).

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession, accorderXp } from '@/lib/auth';
import { essayer } from '@/lib/db-securise';
import { SCENARIOS_SOC, XP_SOC_VICTOIRE } from '@/lib/soc-scenarios';

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);
  const scenarioId = String(corps.scenarioId ?? '');
  const scenario = SCENARIOS_SOC.find((s) => s.id === scenarioId);
  if (!scenario) {
    return NextResponse.json({ message: 'Scénario inconnu.' }, { status: 400 });
  }

  type ResultatSoc =
    | { code: 200; xp: number; rang: string }
    | { code: 404 }
    | { code: 409; xp: number; rang: string }
    | { code: 503 };

  const resultat = await essayer<ResultatSoc>(
    async () => {
      // Récompense unique par scénario : upsert « neutre » si déjà gagné.
      const existante = await prisma.socVictory.findUnique({
        where: { userId_scenarioId: { userId: session.userId, scenarioId } },
      });
      if (existante) {
        const utilisateur = await prisma.user.findUnique({
          where: { id: session.userId },
          select: { xp: true, rank: true },
        });
        return { code: 409 as const, xp: utilisateur?.xp ?? 0, rang: utilisateur?.rank ?? '' };
      }

      const accord = await accorderXp(session.userId, XP_SOC_VICTOIRE);
      if (!accord) return { code: 404 as const };

      await prisma.socVictory.create({ data: { userId: session.userId, scenarioId } });
      return { code: 200 as const, xp: accord.utilisateur.xp, rang: accord.rang.nom };
    },
    { code: 503 },
  );

  if (resultat.code === 404) {
    return NextResponse.json({ message: 'Utilisateur introuvable.' }, { status: 404 });
  }
  if (resultat.code === 409) {
    return NextResponse.json(
      { message: 'Ce scénario a déjà été neutralisé — +150 XP déjà attribués.', dejaValide: true, xp: resultat.xp, rang: resultat.rang },
      { status: 409 },
    );
  }
  if (resultat.code === 503) {
    return NextResponse.json(
      { message: 'Base de données indisponible — victoire non enregistrée.' },
      { status: 503 },
    );
  }

  return NextResponse.json({ xpGagne: XP_SOC_VICTOIRE, xpTotal: resultat.xp, rang: resultat.rang });
}
