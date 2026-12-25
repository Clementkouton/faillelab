// POST /api/admin/operations/sync-courses — synchronise les 31 cours
// (5 parcours) + les 5 défis de revue de code en base Neon, en 1 clic,
// sans terminal. Même logique idempotente (upsert par slug) que le seed
// postbuild : la progression des utilisateurs est conservée.

import { NextRequest, NextResponse } from 'next/server';
import { exigerAdmin } from '@/lib/admin-guard';
import { logSystemEvent, obtenirIp } from '@/lib/logger';
import { synchroniserCours } from '@/lib/seed-cours';

export const maxDuration = 300; // Neon + upserts massifs : durée généreuse.

export async function POST(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  try {
    const resultat = await synchroniserCours();

    await logSystemEvent({
      level: 'ADMIN',
      category: 'ADMIN_ACTION',
      message: `Synchronisation du catalogue : ${resultat.lecons} cours, ${resultat.defis} défis de revue`,
      actorEmail: garde.session!.email,
      ipAddress: obtenirIp(requete),
      metadata: { chemin: '/api/admin/operations/sync-courses', ...resultat },
    });

    return NextResponse.json({
      ok: true,
      message: `Synchronisation terminée : ${resultat.lecons} cours et ${resultat.defis} défis de revue à jour.`,
      ...resultat,
    });
  } catch (erreur) {
    const detail = erreur instanceof Error ? erreur.message : 'Erreur inconnue';

    await logSystemEvent({
      level: 'ERROR',
      category: 'ADMIN_ACTION',
      message: `Échec de la synchronisation du catalogue : ${detail}`,
      actorEmail: garde.session!.email,
      ipAddress: obtenirIp(requete),
      metadata: { chemin: '/api/admin/operations/sync-courses' },
    });

    return NextResponse.json(
      { message: `Synchronisation échouée : ${detail}` },
      { status: 500 }
    );
  }
}
