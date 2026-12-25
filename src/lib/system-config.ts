// Configuration système à chaud (singleton SystemConfig id = "global").
// Pilotée depuis /dashboard/admin/maintenance : mode maintenance, inscriptions,
// coupe-circuit IA Groq, quota IA gratuit, bannière globale.
// Toutes les lectures sont résilientes : si la table n'existe pas encore
// (déploiement avant `prisma db push`) ou si la base est injoignable, les
// valeurs par défaut du schéma sont utilisées — jamais d'erreur fatale.

import { prisma } from './prisma';
import { essayer } from './db-securise';

/** Valeurs par défaut — miroir exact des @default du modèle SystemConfig. */
export const CONFIG_DEFAUT = {
  maintenanceMode: false,
  maintenanceMessage:
    'FailleLab est actuellement en maintenance technique pour déployer de nouveaux laboratoires. Retour prévu dans quelques minutes.',
  maintenanceEndTime: null as Date | null,
  registrationsOpen: true,
  aiAssistantEnabled: true,
  freeDailyAiQuota: 5,
  globalBannerText: null as string | null,
  globalBannerActive: false,
  updatedAt: null as Date | null,
};

export type ConfigSysteme = typeof CONFIG_DEFAUT;

/**
 * Lit la configuration système (singleton « global »).
 * Ne lève jamais : en cas d'indisponibilité, les valeurs par défaut s'appliquent
 * (site ouvert, IA activée, quota 5/jour) — comportement dégradé sûr.
 */
export async function lireConfigSysteme(): Promise<ConfigSysteme> {
  const config = await essayer(
    () => prisma.systemConfig.findUnique({ where: { id: 'global' } }),
    null
  );
  if (!config) return { ...CONFIG_DEFAUT };
  return {
    maintenanceMode: config.maintenanceMode,
    maintenanceMessage: config.maintenanceMessage || CONFIG_DEFAUT.maintenanceMessage,
    maintenanceEndTime: config.maintenanceEndTime,
    registrationsOpen: config.registrationsOpen,
    aiAssistantEnabled: config.aiAssistantEnabled,
    freeDailyAiQuota: config.freeDailyAiQuota > 0 ? config.freeDailyAiQuota : 5,
    globalBannerText: config.globalBannerText,
    globalBannerActive: config.globalBannerActive && Boolean(config.globalBannerText),
    updatedAt: config.updatedAt,
  };
}

/**
 * Crée le singleton si absent puis applique une mise à jour partielle.
 * Réservé aux routes admin (session ADMIN vérifiée en amont).
 */
export async function majConfigSysteme(
  modifications: Partial<Omit<ConfigSysteme, 'updatedAt'>>
): Promise<ConfigSysteme> {
  const enregistre = await prisma.systemConfig.upsert({
    where: { id: 'global' },
    update: modifications,
    // updatedAt (@updatedAt) ne peut PAS être fourni à la création : les
    // défauts sont passés sans ce champ.
    create: (() => {
      const { updatedAt: _ignore, ...defauts } = CONFIG_DEFAUT;
      return { id: 'global', ...defauts, ...modifications };
    })(),
  });
  return {
    maintenanceMode: enregistre.maintenanceMode,
    maintenanceMessage: enregistre.maintenanceMessage,
    maintenanceEndTime: enregistre.maintenanceEndTime,
    registrationsOpen: enregistre.registrationsOpen,
    aiAssistantEnabled: enregistre.aiAssistantEnabled,
    freeDailyAiQuota: enregistre.freeDailyAiQuota,
    globalBannerText: enregistre.globalBannerText,
    globalBannerActive: enregistre.globalBannerActive && Boolean(enregistre.globalBannerText),
    updatedAt: enregistre.updatedAt,
  };
}

/** Le tuteur IA Groq est-il utilisable par ce compte ? (ADMIN toujours autorisé) */
export function iaAutorisee(
  config: ConfigSysteme,
  role: 'USER' | 'ADMIN'
): boolean {
  return config.aiAssistantEnabled || role === 'ADMIN';
}
