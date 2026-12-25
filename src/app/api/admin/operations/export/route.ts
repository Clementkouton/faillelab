// GET /api/admin/operations/export — sauvegarde JSON complète des données
// métier (utilisateurs, progressions, abonnements, certificats, transactions).
// Les mots de passe hachés et les secrets sont EXCLUS de l'export.

import { NextRequest, NextResponse } from 'next/server';
import { exigerAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { logSystemEvent, obtenirIp } from '@/lib/logger';

export const maxDuration = 120;

export async function GET(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const [utilisateurs, progressions, abonnements, certificats, transactions] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true, name: true, email: true, username: true, role: true, plan: true,
        proExpiresAt: true, xp: true, rank: true, streak: true, preferredLang: true,
        isPublicProfile: true, hallOfFame: true, emailVerified: true, createdAt: true,
        // passwordHash volontairement EXCLU (sécurité).
      },
    }),
    prisma.userProgress.findMany(),
    prisma.subscription.findMany(),
    prisma.certificate.findMany(),
    prisma.paymentTransaction.findMany({
      select: {
        id: true, reference: true, userId: true, planType: true, amount: true,
        currency: true, status: true, paymentMethod: true, createdAt: true, updatedAt: true,
        // rawPayload exclu (volume + données externes).
      },
    }),
  ]);

  const exportation = {
    plateforme: 'FailleLab',
    generePar: garde.session!.email,
    genereLe: new Date().toISOString(),
    tableaux: {
      utilisateurs,
      progressions,
      abonnements,
      certificats,
      transactions,
    },
    totaux: {
      utilisateurs: utilisateurs.length,
      progressions: progressions.length,
      abonnements: abonnements.length,
      certificats: certificats.length,
      transactions: transactions.length,
    },
  };

  await logSystemEvent({
    level: 'ADMIN',
    category: 'ADMIN_ACTION',
    message: `Export JSON des données (${utilisateurs.length} utilisateurs, ${progressions.length} progressions, ${abonnements.length} abonnements, ${certificats.length} certificats)`,
    actorEmail: garde.session!.email,
    ipAddress: obtenirIp(requete),
    metadata: { chemin: '/api/admin/operations/export', totaux: exportation.totaux },
  });

  const horodatage = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return new Response(JSON.stringify(exportation, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="faillelab-sauvegarde-${horodatage}.json"`,
    },
  });
}
