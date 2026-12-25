// ============================================================
// Abonnements FailleLab PRO — paywall doux & quotas IA.
// - Offres & tarifs (FCFA/XOF) : PRO mensuel 6 500, annuel 58 000.
// - 6 labs fondamentaux gratuits, les autres réservés PRO/ADMIN.
// - Quota tuteur IA Groq : 5 requêtes/jour pour le plan gratuit,
//   illimité pour les membres PRO.
// - Activation d'abonnement après confirmation Saspay (webhook et
//   vérification manuelle) : idempotence stricte garantie.
// ============================================================

import { prisma } from './prisma';
import { lireConfigSysteme } from './system-config';

// ------------------------------------------------------------
// Offres & montants
// ------------------------------------------------------------

export type PlanType = 'PRO_MONTHLY' | 'PRO_YEARLY';

export interface OffrePro {
  planType: PlanType;
  libelle: string;
  montantFcfa: number;
  /** Durée de validité ajoutée en jours (30 mensuel, 365 annuel). */
  dureeJours: number;
}

export const OFFRES: Record<PlanType, OffrePro> = {
  PRO_MONTHLY: {
    planType: 'PRO_MONTHLY',
    libelle: 'FailleLab PRO — Mensuel',
    montantFcfa: 6500,
    dureeJours: 30,
  },
  PRO_YEARLY: {
    planType: 'PRO_YEARLY',
    libelle: 'FailleLab PRO — Annuel (-25 %)',
    montantFcfa: 58000,
    dureeJours: 365,
  },
};

export function estOffreValide(planType: string): planType is PlanType {
  return planType === 'PRO_MONTHLY' || planType === 'PRO_YEARLY';
}

/** Formate un montant FCFA avec des espaces insécables simples (déterministe). */
export function formaterFcfa(montant: number): string {
  return `${String(montant).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

/** Libellés lisibles des moyens de paiement Saspay (historique & e-mails). */
export const METHODES_PAIEMENT: Record<string, string> = {
  MTN_MOMO: 'MTN MoMo',
  MOOV_MONEY: 'Moov Money',
  CELTIIS_CASH: 'Celtiis Cash',
  ORANGE_MONEY: 'Orange Money',
  WAVE: 'Wave',
  CARD: 'Carte bancaire',
  SANDBOX: 'Simulation sandbox',
};

export function libelleMethode(methode: string | null | undefined): string {
  if (!methode) return '—';
  return METHODES_PAIEMENT[methode] ?? methode;
}

// ------------------------------------------------------------
// Paywall : labs gratuits & statut PRO
// ------------------------------------------------------------

/** Les 6 labs fondamentaux accessibles à tous les comptes (gratuits). */
export const LABS_GRATUITS: ReadonlySet<string> = new Set([
  'sqli-auth-bypass',
  'xss-reflected-stored',
  'csrf-bank-transfer',
  'idor-access-control',
  'weak-password-hashing',
  'llm-prompt-injection',
]);

export function laboratoireGratuit(slug: string): boolean {
  return LABS_GRATUITS.has(slug);
}

/** Champs minimums pour évaluer le statut PRO. */
export interface ProfilAbonnement {
  role: 'USER' | 'ADMIN';
  plan: string;
  proExpiresAt: Date | null;
}

/** Un compte a accès PRO s'il est ADMIN, plan PRO avec date valide, ou TEAM. */
export function estProActif(utilisateur: ProfilAbonnement | null | undefined): boolean {
  if (!utilisateur) return false;
  if (utilisateur.role === 'ADMIN') return true;
  if (utilisateur.plan === 'TEAM') return true;
  if (utilisateur.plan !== 'PRO') return false;
  return Boolean(utilisateur.proExpiresAt && utilisateur.proExpiresAt.getTime() > Date.now());
}

/** Jours restants avant expiration du plan PRO (0 si absent/expiré). */
export function joursRestantsPro(proExpiresAt: Date | null | undefined): number {
  if (!proExpiresAt) return 0;
  const reste = proExpiresAt.getTime() - Date.now();
  return reste > 0 ? Math.ceil(reste / (1000 * 60 * 60 * 24)) : 0;
}

// ------------------------------------------------------------
// Quota IA Groq (5 requêtes/jour pour le plan gratuit)
// ------------------------------------------------------------

export const QUOTA_IA_GRATUIT_JOUR = 5;

export interface EtatQuotaIa {
  /** false = quota du jour épuisé OU assistant IA désactivé (desactive). */
  autorise: boolean;
  /** Nombre de requêtes déjà consommées aujourd'hui. */
  utilise: number;
  /** Limite du jour (null = illimité pour ce compte). */
  limite: number | null;
  /** true = coupe-circuit « aiAssistantEnabled » actif (réponse 503 attendue). */
  desactive?: boolean;
}

function cleDuJour(date: Date): string {
  return date.toISOString().slice(0, 10); // journée UTC
}

/** Lit l'état du quota SANS le consommer (affichage compteur / UI). */
export async function lireQuotaIa(userId: string): Promise<EtatQuotaIa> {
  const [utilisateur, config] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, plan: true, proExpiresAt: true, dailyAiUsageCount: true, lastAiUsageReset: true },
    }),
    lireConfigSysteme(),
  ]);
  if (!utilisateur) return { autorise: false, utilise: 0, limite: config.freeDailyAiQuota };
  if (estProActif(utilisateur)) {
    return { autorise: true, utilise: utilisateur.dailyAiUsageCount, limite: null };
  }
  if (!config.aiAssistantEnabled && utilisateur.role !== 'ADMIN') {
    return { autorise: false, utilise: utilisateur.dailyAiUsageCount, limite: null, desactive: true };
  }
  const aujourdhui = cleDuJour(new Date());
  const compte =
    cleDuJour(utilisateur.lastAiUsageReset) === aujourdhui ? utilisateur.dailyAiUsageCount : 0;
  return {
    autorise: compte < config.freeDailyAiQuota,
    utilise: compte,
    limite: config.freeDailyAiQuota,
  };
}

/**
 * Consomme 1 requête IA (compteur quotidien remis à zéro à chaque nouvelle
 * journée UTC). À appeler AVANT de streamer la réponse Groq.
 */
export async function consommerQuotaIa(userId: string): Promise<EtatQuotaIa> {
  const [utilisateur, config] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, plan: true, proExpiresAt: true, dailyAiUsageCount: true, lastAiUsageReset: true },
    }),
    lireConfigSysteme(),
  ]);
  if (!utilisateur) return { autorise: false, utilise: 0, limite: config.freeDailyAiQuota };

  if (estProActif(utilisateur)) {
    return { autorise: true, utilise: utilisateur.dailyAiUsageCount, limite: null };
  }

  // Coupe-circuit d'urgence piloté à chaud depuis /dashboard/admin/maintenance
  // (les ADMIN restent autorisés pour diagnostiquer la plateforme).
  if (!config.aiAssistantEnabled && utilisateur.role !== 'ADMIN') {
    return { autorise: false, utilise: utilisateur.dailyAiUsageCount, limite: null, desactive: true };
  }

  const maintenant = new Date();
  const aujourdhui = cleDuJour(maintenant);
  const comptePrecedent =
    cleDuJour(utilisateur.lastAiUsageReset) === aujourdhui ? utilisateur.dailyAiUsageCount : 0;

  if (comptePrecedent >= config.freeDailyAiQuota) {
    return { autorise: false, utilise: comptePrecedent, limite: config.freeDailyAiQuota };
  }

  const maj = await prisma.user.update({
    where: { id: userId },
    data: { dailyAiUsageCount: comptePrecedent + 1, lastAiUsageReset: maintenant },
    select: { dailyAiUsageCount: true },
  });
  return { autorise: true, utilise: maj.dailyAiUsageCount, limite: config.freeDailyAiQuota };
}

// ------------------------------------------------------------
// Activation d'abonnement (webhook Saspay & vérification manuelle)
// Idempotence stricte : une transaction déjà SUCCESS ne prolonge
// jamais deux fois l'abonnement.
// ------------------------------------------------------------

export interface ConfirmationPaiement {
  reference: string;
  saspayTransactionId?: string | null;
  paymentMethod?: string | null;
  rawPayload?: unknown;
}

export type ResultatActivation =
  | { statut: 'ACTIVE'; planType: string; proExpiresAt: Date }
  | { statut: 'DEJA_TRAITE'; planType: string | null; proExpiresAt: Date | null }
  | { statut: 'INTROUVABLE' };

/** Applique la prolongation du plan PRO pour une transaction confirmée. */
export async function activerAbonnement(confirmation: ConfirmationPaiement): Promise<ResultatActivation> {
  const transaction = await prisma.paymentTransaction.findUnique({
    where: { reference: confirmation.reference },
    select: { id: true, userId: true, planType: true, status: true },
  });
  if (!transaction) return { statut: 'INTROUVABLE' };

  // Idempotence : paiement déjà validé précédemment (webhook + verify concurrents).
  if (transaction.status === 'SUCCESS') {
    const existante = await prisma.subscription.findUnique({
      where: { transactionId: transaction.id },
      select: { endsAt: true, planType: true },
    });
    const utilisateur = await prisma.user.findUnique({
      where: { id: transaction.userId },
      select: { proExpiresAt: true },
    });
    return {
      statut: 'DEJA_TRAITE',
      planType: existante?.planType ?? transaction.planType,
      proExpiresAt: utilisateur?.proExpiresAt ?? existante?.endsAt ?? null,
    };
  }

  const offre = estOffreValide(transaction.planType) ? OFFRES[transaction.planType] : null;
  if (!offre) return { statut: 'INTROUVABLE' };

  const utilisateur = await prisma.user.findUnique({
    where: { id: transaction.userId },
    select: { proExpiresAt: true },
  });

  const maintenant = new Date();
  const baseRenouvellement =
    utilisateur?.proExpiresAt && utilisateur.proExpiresAt.getTime() > maintenant.getTime()
      ? utilisateur.proExpiresAt
      : maintenant;
  const finValidite = new Date(baseRenouvellement.getTime() + offre.dureeJours * 24 * 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.paymentTransaction.update({
      where: { id: transaction.id },
      data: {
        status: 'SUCCESS',
        saspayTransactionId: confirmation.saspayTransactionId ?? undefined,
        paymentMethod: confirmation.paymentMethod ?? undefined,
        rawPayload: confirmation.rawPayload === undefined ? undefined : (confirmation.rawPayload as never),
      },
    }),
    prisma.user.update({
      where: { id: transaction.userId },
      data: { plan: 'PRO', proExpiresAt: finValidite },
    }),
    prisma.subscription.upsert({
      where: { transactionId: transaction.id },
      update: { status: 'ACTIVE', endsAt: finValidite },
      create: {
        userId: transaction.userId,
        transactionId: transaction.id,
        planType: transaction.planType,
        status: 'ACTIVE',
        startsAt: maintenant,
        endsAt: finValidite,
      },
    }),
  ]);

  return { statut: 'ACTIVE', planType: transaction.planType, proExpiresAt: finValidite };
}

/** Marque une transaction comme échouée ou annulée (webhook Saspay). */
export async function marquerTransaction(
  reference: string,
  status: 'FAILED' | 'CANCELLED',
  rawPayload?: unknown
): Promise<boolean> {
  const existante = await prisma.paymentTransaction.findUnique({
    where: { reference },
    select: { status: true },
  });
  if (!existante || existante.status === 'SUCCESS') return false;
  await prisma.paymentTransaction.update({
    where: { reference },
    data: {
      status,
      rawPayload: rawPayload === undefined ? undefined : (rawPayload as never),
    },
  });
  return true;
}
