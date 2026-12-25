// Garde d'accès ADMIN pour les routes API /api/admin/**.
// Toute route d'administration DOIT appeler `exigerAdmin()` en première
// instruction : retour de session si ADMIN, sinon null (la route répond 401/403).

import { obtenirSession, type SessionUtilisateur } from './auth';
import { logSystemEvent, obtenirIp } from './logger';
import type { NextRequest } from 'next/server';

export interface GardeAdmin {
  session: SessionUtilisateur | null;
  /** Réponse d'erreur prête à renvoyer (null si accès accordé). */
  reponse: Response | null;
}

/**
 * Vérifie session + rôle ADMIN. Journalise toute tentative refusée
 * (niveau SECURITY) — visibilité immédiate dans /dashboard/admin/logs.
 */
export async function exigerAdmin(requete: NextRequest): Promise<GardeAdmin> {
  const session = await obtenirSession();

  if (!session) {
    return {
      session: null,
      reponse: Response.json({ message: 'Authentification requise.' }, { status: 401 }),
    };
  }

  if (session.role !== 'ADMIN') {
    await logSystemEvent({
      level: 'SECURITY',
      category: 'ADMIN_ACTION',
      message: `Accès admin refusé à ${session.email} sur ${requete.nextUrl.pathname}`,
      actorEmail: session.email,
      ipAddress: obtenirIp(requete),
      metadata: { chemin: requete.nextUrl.pathname, methode: requete.method },
    });
    return {
      session,
      reponse: Response.json({ message: 'Accès réservé aux administrateurs.' }, { status: 403 }),
    };
  }

  return { session, reponse: null };
}
