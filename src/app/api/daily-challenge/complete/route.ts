// Complétion du Défi Quotidien : vérification serveur du « une fois par jour »,
// +50 XP, incrémentation de la série (streak) basée sur lastDailyChallengeAt,
// recalcul du rang si un palier XP est franchi.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession, RANGS } from '@/lib/auth';
import { defiDuJour, corrigerSession, XP_DEFI_QUOTIDIEN } from '@/lib/defi-quotidien';
import { essayer } from '@/lib/db-securise';

/** début du jour (00:00 locale) pour une date donnée */
function debutJournee(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);

  type ResultatDefi =
    | { code: 200; utilisateur: { xp: number; rank: string; streak: number }; streak: number }
    | { code: 404 }
    | { code: 409; streak: number; xp: number; rang: string }
    | { code: 503 };

  const resultat = await essayer<ResultatDefi>(
    async () => {
      return prisma.$transaction(async (tx) => {
        const utilisateur = await tx.user.findUnique({ where: { id: session.userId } });
        if (!utilisateur) return { code: 404 as const };

        const maintenant = new Date();

        // Anti-triche : le défi n'est validable qu'une fois par jour calendaire.
        if (utilisateur.lastDailyChallengeAt) {
          const dejaFait =
            debutJournee(utilisateur.lastDailyChallengeAt).getTime() ===
            debutJournee(maintenant).getTime();
          if (dejaFait) {
            return {
              code: 409 as const,
              streak: utilisateur.streak,
              xp: utilisateur.xp,
              rang: utilisateur.rank,
            };
          }
        }

        // Série : +1 si le dernier défi datait d'hier, remise à 1 sinon.
        let streak = 1;
        if (utilisateur.lastDailyChallengeAt) {
          const dernier = debutJournee(utilisateur.lastDailyChallengeAt);
          const ecartJours = Math.round(
            (debutJournee(maintenant).getTime() - dernier.getTime()) / 86400000,
          );
          if (ecartJours === 1) streak = utilisateur.streak + 1;
          else if (ecartJours === 0) streak = utilisateur.streak;
          else streak = 1;
        }

        const nouveauXp = utilisateur.xp + XP_DEFI_QUOTIDIEN;
        let rang = utilisateur.rank;
        for (const palier of RANGS) {
          if (nouveauXp >= palier.xpRequis) rang = palier.nom;
        }

        const misAJour = await tx.user.update({
          where: { id: utilisateur.id },
          data: {
            xp: nouveauXp,
            rank: rang,
            streak,
            lastActiveAt: maintenant,
            lastDailyChallengeAt: maintenant,
          },
        });

        return { code: 200 as const, utilisateur: misAJour, streak };
      });
    },
    { code: 503 },
  );

  if (resultat.code === 404) {
    return NextResponse.json({ message: 'Utilisateur introuvable.' }, { status: 404 });
  }
  if (resultat.code === 409) {
    return NextResponse.json(
      {
        message: 'Défi déjà complété aujourd’hui — revenez demain.',
        streak: resultat.streak,
        xp: resultat.xp,
        rang: resultat.rang,
        dejaFait: true,
      },
      { status: 409 },
    );
  }
  if (resultat.code === 503) {
    return NextResponse.json(
      {
        message:
          'Base de données indisponible — la récompense n’a pas pu être accordée. Réessayez plus tard.',
      },
      { status: 503 },
    );
  }

  const { utilisateur } = resultat;

  // Score de vérité recalculé côté serveur (l'XP reste fixe à +50).
  const { set } = defiDuJour();
  const correction = corrigerSession(set, {
    qcm1: typeof corps.qcm1 === 'number' ? corps.qcm1 : undefined,
    qcm2: typeof corps.qcm2 === 'number' ? corps.qcm2 : undefined,
    ligne: typeof corps.ligne === 'number' ? corps.ligne : undefined,
  });

  return NextResponse.json({
    xpGagne: XP_DEFI_QUOTIDIEN,
    xpTotal: utilisateur.xp,
    rang: utilisateur.rank,
    streak: utilisateur.streak,
    score: correction.score,
    total: correction.total,
  });
}
