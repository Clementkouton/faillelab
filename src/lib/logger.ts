// Journal d'événements système (table SystemLog) — sécurité & exploitation.
// `logSystemEvent` ne lève JAMAIS d'exception : un échec de journalisation
// (base injoignable, table absente avant db push) ne doit jamais casser la
// requête métier appelante. Miroir systématique dans la console serveur.

import { prisma } from './prisma';

export type NiveauLog = 'INFO' | 'WARNING' | 'ERROR' | 'SECURITY' | 'ADMIN';
export type CategorieLog = 'AUTH' | 'BILLING_SASPAY' | 'AI_GROQ' | 'ADMIN_ACTION' | 'SYSTEM';

export interface EvenementSysteme {
  level: NiveauLog;
  category: CategorieLog;
  message: string;
  actorEmail?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, unknown> | null;
}

const PREFIXE_CONSOLE: Record<NiveauLog, string> = {
  INFO: '[log:INFO]',
  WARNING: '[log:WARNING]',
  ERROR: '[log:ERROR]',
  SECURITY: '[log:SECURITY]',
  ADMIN: '[log:ADMIN]',
};

/**
 * Enregistre un événement dans SystemLog (journal d'audit consultable dans
 * /dashboard/admin/logs). Fire-and-forget : les erreurs sont avalées.
 */
export async function logSystemEvent(evenement: EvenementSysteme): Promise<void> {
  const ligne = `${PREFIXE_CONSOLE[evenement.level]}[${evenement.category}] ${evenement.message}`;
  if (evenement.level === 'ERROR' || evenement.level === 'SECURITY') {
    console.error(ligne, evenement.metadata ?? '');
  } else {
    console.log(ligne, evenement.metadata ?? '');
  }

  try {
    await prisma.systemLog.create({
      data: {
        level: evenement.level,
        category: evenement.category,
        message: evenement.message.slice(0, 2000),
        actorEmail: evenement.actorEmail ?? null,
        ipAddress: evenement.ipAddress ?? null,
        metadata: (evenement.metadata ?? undefined) as never,
      },
    });
  } catch (erreur) {
    // Avalé volontairement : la journalisation ne doit jamais faire échouer
    // la requête métier (connexion, webhook, action admin…).
    console.warn(
      '[logger] Écriture SystemLog impossible :',
      erreur instanceof Error ? erreur.message : erreur
    );
  }
}

/** Extrait l'adresse IP réelle (reverse-proxy Vercel → x-forwarded-for). */
export function obtenirIp(requete: { headers: Headers }): string | null {
  const transferees = requete.headers.get('x-forwarded-for');
  if (transferees) {
    const premiere = transferees.split(',')[0]?.trim();
    if (premiere) return premiere.slice(0, 64);
  }
  return requete.headers.get('x-real-ip')?.slice(0, 64) ?? null;
}
