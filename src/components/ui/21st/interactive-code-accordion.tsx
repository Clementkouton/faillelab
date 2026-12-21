"use client";

// ============================================================
// InteractiveCodeAccordion — inspiré de « Interactive Image
// Accordion » (@minhxthanh), catalogue communautaire 21st.dev.
//
// Accordéon horizontal interactif : un clic sur un langage
// (Node.js, PHP, Python, Java) déploie instantanément sa carte
// (animation layout Framer Motion) pour comparer « Code vulnérable »
// vs « Code sécurisé » avec coloration syntaxique maison (HlCode).
//
// Panneaux repliés : bande verticale avec icône + nom (desktop) ou
// barre horizontale compacte (mobile). Aucune dégradé : aplats
// #111827 / #1F2937 et bordures fines.
// ============================================================

import { useState } from "react";
import { motion } from "framer-motion";
import { IconAlertTriangle, IconBrandNodejs, IconBrandPhp, IconBrandPython, IconCoffee, IconShieldCheck } from "@tabler/icons-react";
import HlCode from "@/components/code/hl-code";
import { cn } from "@/lib/utils";
import { LANGAGES_CODE, type LangageCode } from "./donnees-code-langages";

const ICONES_LANGAGE: Record<LangageCode, React.ComponentType<{ size?: number | string; stroke?: number; className?: string }>> = {
  nodejs: IconBrandNodejs,
  php: IconBrandPhp,
  python: IconBrandPython,
  java: IconCoffee,
};

export default function InteractiveCodeAccordion() {
  const [actif, setActif] = useState<LangageCode>("nodejs");

  return (
    <div
      className="flex max-lg:flex-col gap-2 lg:h-[560px]"
      role="tablist"
      aria-label="Comparer le code vulnérable et sécurisé par langage"
    >
      {LANGAGES_CODE.map(({ id, nom, sousTitre, vulnere, securise }) => {
        const deploye = actif === id;
        const Icone = ICONES_LANGAGE[id];

        return (
          <motion.section
            key={id}
            layout
            transition={{ layout: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
            className={cn(
              "overflow-hidden rounded-lg border bg-[#111827]",
              deploye ? "border-[#1769FF] shadow-sm" : "border-border",
              // Desktop : flex horizontal ; deployé prend ~70 % de largeur.
              deploye ? "lg:flex-[3.2]" : "lg:flex-[1]",
              // Mobile : hauteur proportionnelle (barre repliée / panneau).
              deploye ? "flex-[4]" : "flex-[0.85]",
            )}
          >
            <button
              type="button"
              role="tab"
              aria-selected={deploye}
              aria-controls={`panneau-code-${id}`}
              id={`onglet-code-${id}`}
              onClick={() => setActif(id)}
              className={cn(
                "flex items-center gap-3 px-4 py-3.5 text-left transition-colors shrink-0",
                deploye ? "bg-[#1F2937]" : "hover:bg-[#1F2937]",
              )}
            >
              <Icone
                size={22}
                stroke={1.6}
                className={deploye ? "text-[#1769FF]" : "text-[#9CA3AF]"}
              />
              <span className="flex flex-col">
                <span
                  className={cn(
                    "text-sm font-bold whitespace-nowrap",
                    deploye ? "text-white" : "text-[#9CA3AF]",
                  )}
                >
                  {nom}
                </span>
                {deploye && (
                  <span className="text-xs text-[#6B7280] font-medium whitespace-nowrap">
                    {sousTitre}
                  </span>
                )}
              </span>
            </button>

            {deploye && (
              <div
                id={`panneau-code-${id}`}
                role="tabpanel"
                aria-labelledby={`onglet-code-${id}`}
                className="grid gap-3 p-3 md:grid-cols-2"
              >
                <div className="rounded-md border border-[#EF4444]/60 overflow-hidden bg-[#111827]">
                  <p className="flex items-center gap-2 text-xs font-semibold text-[#EF4444] bg-[#EF4444]/10 px-3 py-2 border-b border-[#EF4444]/40">
                    <IconAlertTriangle size={14} stroke={1.8} />
                    Code vulnérable
                  </p>
                  <HlCode
                    code={vulnere}
                    langage={id}
                    lignesSurlignees={[{ ligne: 2, type: "vulnere" }]}
                  />
                </div>
                <div className="rounded-md border border-[#10B981]/60 overflow-hidden bg-[#111827]">
                  <p className="flex items-center gap-2 text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-3 py-2 border-b border-[#10B981]/40">
                    <IconShieldCheck size={14} stroke={1.8} />
                    Code sécurisé
                  </p>
                  <HlCode
                    code={securise}
                    langage={id}
                    lignesSurlignees={[{ ligne: 2, type: "succes" }]}
                  />
                </div>
              </div>
            )}
          </motion.section>
        );
      })}
    </div>
  );
}
