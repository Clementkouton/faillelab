// Bandeau orange d'avertissement réservé aux ADMIN quand le mode maintenance
// est actif : « Mode maintenance actif — Visible uniquement par les
// administrateurs ». Affiché en haut du site et du dashboard pour l'équipe.

import { IconAlertTriangle } from "@tabler/icons-react";

export default function BandeauMaintenanceAdmin() {
  return (
    <div
      role="alert"
      className="bg-[#F59E0B] text-[#111827] px-4 py-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 text-center"
    >
      <IconAlertTriangle size={16} stroke={2} className="shrink-0" aria-hidden="true" />
      Mode maintenance actif — Visible uniquement par les administrateurs
    </div>
  );
}
