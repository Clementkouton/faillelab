"use client";

// Navigation secondaire du panneau d'administration (onglets horizontaux).
// Numérotation alignée sur la feuille de route admin (modules 7 à 10).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconTool, IconFileStack, IconHeartRateMonitor, IconDatabase, IconLayoutDashboard } from "@tabler/icons-react";

const ONGLETS = [
  { numero: null, label: "Vue d'ensemble", href: "/dashboard/admin", icone: IconLayoutDashboard },
  { numero: "7", label: "Maintenance & contrôles", href: "/dashboard/admin/maintenance", icone: IconTool },
  { numero: "8", label: "Journal d'audit & logs", href: "/dashboard/admin/logs", icone: IconFileStack },
  { numero: "9", label: "Santé de l'infrastructure", href: "/dashboard/admin/sante", icone: IconHeartRateMonitor },
  { numero: "10", label: "Opérations BDD & e-mails", href: "/dashboard/admin/operations", icone: IconDatabase },
];

export default function NavAdmin() {
  const chemin = usePathname();

  return (
    <nav
      aria-label="Navigation de l'administration"
      className="flex flex-wrap gap-2 border-b border-[#374151] pb-4"
    >
      {ONGLETS.map((onglet) => {
        const actif = chemin === onglet.href;
        const Icone = onglet.icone;
        return (
          <Link
            key={onglet.href}
            href={onglet.href}
            aria-current={actif ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
              actif
                ? "bg-[#1769FF] text-white"
                : "bg-[#1F2937] text-[#9CA3AF] hover:text-white border border-[#374151]"
            }`}
          >
            <Icone size={17} stroke={1.8} className="shrink-0" />
            {onglet.numero && (
              <span
                className={`text-[10px] font-bold rounded px-1.5 py-0.5 ${
                  actif ? "bg-[#1254CC] text-white" : "bg-[#111827] text-[#6B7280]"
                }`}
              >
                {onglet.numero}
              </span>
            )}
            <span className="hidden sm:inline">{onglet.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
