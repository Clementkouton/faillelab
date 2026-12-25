// Vue d'ensemble du panneau d'administration : accès rapide aux 4 modules
// d'exploitation (7-10) avec état courant de la configuration système.

import Link from "next/link";
import { IconTool, IconFileStack, IconHeartRateMonitor, IconDatabase, IconChevronRight, IconShieldLock } from "@tabler/icons-react";
import { lireConfigSysteme } from "@/lib/system-config";

export const metadata = { title: "Administration — FailleLab" };

export default async function PageAdmin() {
  const config = await lireConfigSysteme();

  const modules = [
    {
      numero: "7",
      titre: "Mode Maintenance & contrôles à chaud",
      description:
        "Interrupteur général de maintenance, inscriptions, coupe-circuit IA Groq, quota gratuit, bannière globale.",
      href: "/dashboard/admin/maintenance",
      icone: IconTool,
      etat: config.maintenanceMode
        ? { texte: "Maintenance ACTIVE", couleur: "#F59E0B" }
        : { texte: "Site ouvert", couleur: "#10B981" },
    },
    {
      numero: "8",
      titre: "Journal d'audit & logs en temps réel",
      description:
        "Console filtrable (AUTH, BILLING_SASPAY, AI_GROQ, ADMIN_ACTION), export JSON/CSV, purge > 30 jours.",
      href: "/dashboard/admin/logs",
      icone: IconFileStack,
      etat: { texte: "Collecte continue", couleur: "#1769FF" },
    },
    {
      numero: "9",
      titre: "Santé de l'infrastructure & diagnostics",
      description:
        "Neon PostgreSQL, API Groq, passerelle Saspay, SMTP Gmail — latences en direct + e-mail de test.",
      href: "/dashboard/admin/sante",
      icone: IconHeartRateMonitor,
      etat: { texte: "Sondes temps réel", couleur: "#1769FF" },
    },
    {
      numero: "10",
      titre: "Opérations BDD & diffusion e-mail",
      description:
        "Synchronisation des 31 cours (seed 1 clic), sauvegarde JSON complète, newsletter ciblée (Tous / PRO / Gratuit).",
      href: "/dashboard/admin/operations",
      icone: IconDatabase,
      etat: { texte: "Prêt", couleur: "#10B981" },
    },
  ];

  return (
    <div className="space-y-6">
      {/* État système global */}
      <div className="rounded-xl border border-[#374151] bg-[#1F2937] p-5 flex flex-wrap items-center gap-4">
        <span className="w-11 h-11 rounded-lg bg-[#111827] border border-[#374151] flex items-center justify-center shrink-0">
          <IconShieldLock size={22} stroke={1.7} className="text-[#1769FF]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">État courant de la plateforme</p>
          <p className="text-xs text-[#9CA3AF] mt-0.5">
            Quota IA gratuit : <strong className="text-white">{config.freeDailyAiQuota}/jour</strong> ·
            Assistant IA :{" "}
            <strong style={{ color: config.aiAssistantEnabled ? "#10B981" : "#EF4444" }}>
              {config.aiAssistantEnabled ? "activé" : "coupé"}
            </strong>{" "}
            · Inscriptions :{" "}
            <strong style={{ color: config.registrationsOpen ? "#10B981" : "#F59E0B" }}>
              {config.registrationsOpen ? "ouvertes" : "suspendues"}
            </strong>
          </p>
        </div>
        <span
          className="text-xs font-bold rounded-full px-3 py-1.5 border"
          style={{
            color: config.maintenanceMode ? "#F59E0B" : "#10B981",
            borderColor: config.maintenanceMode ? "#F59E0B" : "#10B981",
            background: config.maintenanceMode ? "rgba(245,158,11,0.1)" : "rgba(16,185,129,0.1)",
          }}
        >
          {config.maintenanceMode ? "Maintenance active" : "Site opérationnel"}
        </span>
      </div>

      {/* Les 4 modules */}
      <div className="grid gap-4 md:grid-cols-2">
        {modules.map((module) => {
          const Icone = module.icone;
          return (
            <Link
              key={module.href}
              href={module.href}
              className="group rounded-xl border border-[#374151] bg-[#1F2937] p-5 transition-colors hover:border-[#1769FF]"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="w-11 h-11 rounded-lg bg-[#111827] border border-[#374151] flex items-center justify-center shrink-0">
                  <Icone size={22} stroke={1.7} className="text-[#1769FF]" />
                </span>
                <span
                  className="text-[10px] font-bold rounded-full px-2.5 py-1 border"
                  style={{
                    color: module.etat.couleur,
                    borderColor: module.etat.couleur,
                    background: "rgba(17,24,39,0.6)",
                  }}
                >
                  {module.etat.texte}
                </span>
              </div>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-[#6B7280]">
                Module {module.numero}
              </p>
              <h2 className="mt-1 text-base font-semibold text-white group-hover:text-[#1769FF] transition-colors">
                {module.titre}
              </h2>
              <p className="mt-2 text-xs text-[#9CA3AF] leading-relaxed">{module.description}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1769FF]">
                Ouvrir le module
                <IconChevronRight size={14} stroke={2} />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
