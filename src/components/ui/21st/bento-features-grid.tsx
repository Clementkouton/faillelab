"use client";

// ============================================================
// BentoFeaturesGrid — inspiré de « Features 8 » et « Animate Card
// Animation » (@moazamtrade), catalogue communautaire 21st.dev.
//
// Grille Bento asymétrique (cartes 2/3 + 1/3) présentant le cycle
// pédagogique FailleLab et les outils SecOps. Micro-animations
// tactiles Framer Motion au survol : élévation douce + bordure
// #1769FF. Aplats francs, bordures fines, aucune dégradé.
// ============================================================

import { motion } from "framer-motion";
import {
  IconArrowRight,
  IconBrandOpenai,
  IconCertificate,
  IconCode,
  IconFlask2,
  IconTool,
  IconTrophy,
} from "@tabler/icons-react";
import Link from "next/link";

interface CarteBento {
  /** Emprise dans la grille : 2 = deux tiers, 1 = un tiers. */
  emprise: 1 | 2;
  icone: React.ComponentType<{ size?: number | string; stroke?: number; className?: string }>;
  titre: string;
  description: string;
  /** Surimet ultra-compact affiché dans la carte pleine largeur. */
  etapes?: { label: string; couleur: string }[];
  href?: string;
  lienLabel?: string;
  teinte?: "primary" | "danger" | "warning" | "success";
}

const CARTES: CarteBento[] = [
  {
    emprise: 2,
    icone: IconFlask2,
    titre: "Le cycle pédagogique FailleLab",
    description:
      "Chaque lab suit le même rituel éprouvé, inspiré des méthodologies Red Team / Blue Team : vous attaquez, vous comprenez, vous corrigez — un tuteur IA valide chaque étape.",
    etapes: [
      { label: "1. Attaque — Red Team", couleur: "text-[#EF4444]" },
      { label: "2. Sous le capot", couleur: "text-[#F59E0B]" },
      { label: "3. Défense — Blue Team", couleur: "text-[#1769FF]" },
      { label: "4. Tuteur IA Groq", couleur: "text-[#10B981]" },
    ],
  },
  {
    emprise: 1,
    icone: IconTrophy,
    titre: "31 labs, XP et rangs",
    description:
      "Progressez sur 5 parcours métiers, gagnez des XP à chaque faille maîtrisée et gravissez les rangs de Script Kiddie à Architecte SecOps.",
  },
  {
    emprise: 1,
    icone: IconBrandOpenai,
    titre: "Tuteur IA Groq en direct",
    description:
      "Indices à 3 niveaux, explication de vos payloads et audit de votre correctif en temps réel par llama-3.3-70b.",
  },
  {
    emprise: 2,
    icone: IconTool,
    titre: "Outils SecOps & IA réutilisables",
    description:
      "Au-delà des labs : des outils d'audit réels et des modes de jeu réflexes pour ancrer les automatismes du développeur sécurisé.",
    etapes: [
      { label: "Auditeur de code express", couleur: "text-[#1769FF]" },
      { label: "Revue de code chronométrée", couleur: "text-[#1769FF]" },
      { label: "JWT, Hash & SHA-256", couleur: "text-[#1769FF]" },
      { label: "Analyseur de dépendances", couleur: "text-[#1769FF]" },
    ],
  },
  {
    emprise: 2,
    icone: IconCode,
    titre: "Monaco Editor : corrigez du vrai code",
    description:
      "Panneau Blue Team avec éditeur Monaco (thème clair/sombre), tests automatisés qui valident votre correctif et inspecteur HTTP DevTools pour voir chaque requête.",
  },
  {
    emprise: 1,
    icone: IconCertificate,
    titre: "Certificats vérifiables",
    description:
      "Certificat imprimable en PDF avec lien public de vérification pour les recruteurs.",
    href: "/certificat/verifier",
    lienLabel: "Vérifier un certificat",
  },
];

const TEINTES_ICONE: Record<NonNullable<CarteBento["teinte"]>, string> = {
  primary: "text-[#1769FF]",
  danger: "text-[#EF4444]",
  warning: "text-[#F59E0B]",
  success: "text-[#10B981]",
};

// Teinte par défaut = primaire, sauf cartes explicites du cycle.
const TEINTE_PAR_INDEX = ["danger", "warning", "primary", "success"] as const;

export default function BentoFeaturesGrid() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {CARTES.map((carte, i) => {
        const Icone = carte.icone;
        const teinte =
          carte.teinte ?? (carte.etapes ? undefined : TEINTE_PAR_INDEX[i % 4]);

        return (
          <motion.div
            key={carte.titre}
            initial={false}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className={`group relative flex flex-col rounded-lg border border-border bg-background p-6 transition-colors hover:border-[#1769FF] ${
              carte.emprise === 2 ? "md:col-span-2" : ""
            }`}
          >
            <span className="mb-4 inline-flex w-11 h-11 shrink-0 rounded-md bg-[#1769FF]/10 border border-[#1769FF]/30 items-center justify-center transition-colors group-hover:bg-[#1769FF]">
              <Icone
                size={22}
                stroke={1.7}
                className={`transition-colors ${
                  teinte ? TEINTES_ICONE[teinte] : "text-[#1769FF]"
                } group-hover:text-white`}
              />
            </span>

            <h3 className="font-bold leading-snug mb-2">{carte.titre}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed flex-1">
              {carte.description}
            </p>

            {carte.etapes && (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {carte.etapes.map((etape) => (
                  <li
                    key={etape.label}
                    className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold"
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full bg-current ${etape.couleur}`}
                      aria-hidden="true"
                    />
                    <span className={etape.couleur}>{etape.label}</span>
                  </li>
                ))}
              </ul>
            )}

            {carte.href && (
              <Link
                href={carte.href}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1769FF] hover:underline"
              >
                {carte.lienLabel}
                <IconArrowRight size={15} stroke={2} />
              </Link>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

