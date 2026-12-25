// Module 7 — /dashboard/admin/maintenance : interrupteur général de
// maintenance + contrôles à chaud (inscriptions, IA Groq, quota, bannière).
// Toutes les mutations passent par PATCH /api/admin/system-config.

import { lireConfigSysteme } from "@/lib/system-config";
import PanneauMaintenance from "@/components/admin/panneau-maintenance";

export const metadata = { title: "Maintenance & contrôles — Admin FailleLab" };

export default async function PageMaintenanceAdmin() {
  const config = await lireConfigSysteme();

  return (
    <PanneauMaintenance
      config={{
        maintenanceMode: config.maintenanceMode,
        maintenanceMessage: config.maintenanceMessage,
        maintenanceEndTime: config.maintenanceEndTime?.toISOString() ?? null,
        registrationsOpen: config.registrationsOpen,
        aiAssistantEnabled: config.aiAssistantEnabled,
        freeDailyAiQuota: config.freeDailyAiQuota,
        globalBannerText: config.globalBannerText,
        globalBannerActive: config.globalBannerActive,
      }}
    />
  );
}
