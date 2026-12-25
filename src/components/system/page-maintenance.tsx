"use client";

// Page de maintenance dédiée — affichée à TOUS les visiteurs et aux
// utilisateurs non-ADMIN quand maintenanceMode est activé depuis
// /dashboard/admin/maintenance. Les administrateurs ne la voient jamais
// (bandeau orange d'avertissement à la place).

import { useEffect, useMemo, useState } from "react";
import { IconTool, IconClockHour4 } from "@tabler/icons-react";
import LogoMarque from "@/components/logo";

function decompteRestant(cible: number) {
  const reste = Math.max(0, cible - Date.now());
  const secondes = Math.floor(reste / 1000);
  return {
    jours: Math.floor(secondes / 86400),
    heures: Math.floor((secondes % 86400) / 3600),
    minutes: Math.floor((secondes % 3600) / 60),
    secondes: secondes % 60,
    termine: reste <= 0,
  };
}

export default function PageMaintenance({
  message,
  endTime,
}: {
  message: string;
  endTime: string | null;
}) {
  const cible = useMemo(() => (endTime ? new Date(endTime).getTime() : null), [endTime]);
  const [restant, setRestant] = useState(() => (cible ? decompteRestant(cible) : null));

  useEffect(() => {
    if (!cible) return;
    const minuteur = setInterval(() => setRestant(decompteRestant(cible)), 1000);
    return () => clearInterval(minuteur);
  }, [cible]);

  const unites = restant
    ? [
        { valeur: restant.jours, libelle: "jours" },
        { valeur: restant.heures, libelle: "heures" },
        { valeur: restant.minutes, libelle: "min" },
        { valeur: restant.secondes, libelle: "sec" },
      ]
    : [];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#111827] text-white px-4 text-center">
      <div className="flex items-center gap-2 mb-10">
        <LogoMarque surSombre avecTexte taille={36} />
      </div>

      <span className="w-20 h-20 rounded-2xl bg-[#1F2937] border border-[#374151] flex items-center justify-center mb-8">
        <IconTool size={40} stroke={1.6} className="text-[#1769FF]" />
      </span>

      <h1 className="text-2xl sm:text-3xl font-bold mb-4">Maintenance technique</h1>
      <p className="max-w-xl text-[#9CA3AF] leading-relaxed">{message}</p>

      {cible && restant && !restant.termine && (
        <div className="mt-10 flex items-center gap-3">
          <IconClockHour4 size={20} stroke={1.8} className="text-[#1769FF] shrink-0" />
          {unites.map((unite) => (
            <div
              key={unite.libelle}
              className="min-w-[64px] rounded-lg bg-[#1F2937] border border-[#374151] px-3 py-2"
            >
              <div className="text-xl font-bold tabular-nums text-[#1769FF]">
                {String(unite.valeur).padStart(2, "0")}
              </div>
              <div className="text-[10px] uppercase tracking-widest text-[#6B7280]">
                {unite.libelle}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mt-12 text-xs text-[#6B7280]">
        Comprenez les failles. Blindez votre code.
      </p>
    </div>
  );
}
