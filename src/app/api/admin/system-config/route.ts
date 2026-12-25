// GET  /api/admin/system-config — lecture de la configuration à chaud.
// PATCH /api/admin/system-config — mise à jour (maintenance, inscriptions,
// IA Groq, quota, bannière globale). Réservé ADMIN, action journalisée.

import { NextRequest, NextResponse } from 'next/server';
import { exigerAdmin } from '@/lib/admin-guard';
import { lireConfigSysteme, majConfigSysteme, type ConfigSysteme } from '@/lib/system-config';
import { logSystemEvent, obtenirIp } from '@/lib/logger';
import { z } from 'zod';

const schemaPatch = z
  .object({
    maintenanceMode: z.boolean().optional(),
    maintenanceMessage: z.string().max(500).optional(),
    maintenanceEndTime: z.string().datetime({ offset: true }).nullable().optional(),
    registrationsOpen: z.boolean().optional(),
    aiAssistantEnabled: z.boolean().optional(),
    freeDailyAiQuota: z.number().int().min(0).max(1000).optional(),
    globalBannerText: z.string().max(200).nullable().optional(),
    globalBannerActive: z.boolean().optional(),
  })
  .strict();

export async function GET(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const config = await lireConfigSysteme();
  return NextResponse.json({ config });
}

export async function PATCH(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const analyse = schemaPatch.safeParse(await requete.json().catch(() => null));
  if (!analyse.success) {
    return NextResponse.json(
      { message: 'Champs invalides : booléens, texte ≤ 500 car., quota entier 0-1000 attendus.' },
      { status: 400 }
    );
  }

  const champs = analyse.data;
  const modifications: Partial<Omit<ConfigSysteme, 'updatedAt'>> = {};

  if (champs.maintenanceMode !== undefined) modifications.maintenanceMode = champs.maintenanceMode;
  if (champs.maintenanceMessage !== undefined)
    modifications.maintenanceMessage = champs.maintenanceMessage;
  if (champs.maintenanceEndTime !== undefined)
    modifications.maintenanceEndTime = champs.maintenanceEndTime
      ? new Date(champs.maintenanceEndTime)
      : null;
  if (champs.registrationsOpen !== undefined)
    modifications.registrationsOpen = champs.registrationsOpen;
  if (champs.aiAssistantEnabled !== undefined)
    modifications.aiAssistantEnabled = champs.aiAssistantEnabled;
  if (champs.freeDailyAiQuota !== undefined)
    modifications.freeDailyAiQuota = champs.freeDailyAiQuota;
  if (champs.globalBannerText !== undefined)
    modifications.globalBannerText = champs.globalBannerText?.trim() || null;
  if (champs.globalBannerActive !== undefined)
    modifications.globalBannerActive = champs.globalBannerActive;

  if (Object.keys(modifications).length === 0) {
    return NextResponse.json({ message: 'Aucune modification fournie.' }, { status: 400 });
  }

  const config = await majConfigSysteme(modifications);

  await logSystemEvent({
    level: 'ADMIN',
    category: 'ADMIN_ACTION',
    message: `Configuration système mise à jour : ${Object.keys(modifications).join(', ')}`,
    actorEmail: garde.session!.email,
    ipAddress: obtenirIp(requete),
    metadata: {
      chemin: '/api/admin/system-config',
      modifications: champs,
    },
  });

  return NextResponse.json({ config });
}
