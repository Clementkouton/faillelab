"use client";

// ============================================================
// PricingCards21st — inspiré de « Pricing » (@Codehagen), catalogue
// communautaire 21st.dev.
//
// Cartes de tarification comparatives avec bascule Mensuel / Annuel
// (-25 %) animée via layoutId Framer Motion (pastille fluide),
// mise en avant de l'offre FailleLab PRO (paiement Saspay) par une
// bordure 2px solid #1769FF, et tableau comparatif détaillé.
// Aplats francs uniquement : aucune dégradé.
// ============================================================

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  IconCircleCheck,
  IconCircleX,
  IconCreditCard,
  IconFlame,
  IconSchool,
} from "@tabler/icons-react";
import { BoutonPasserPro } from "@/components/billing/saspay-checkout-modal";
import { cn } from "@/lib/utils";

type Periode = "mensuel" | "annuel";
type PlanType = "PRO_MONTHLY" | "PRO_YEARLY";

const PRIX_PRO_MENSUEL = 6500;
const PRIX_PRO_ANNUEL = 58000;
/** 58 000 / 12 ≈ 4 833 FCFA par mois. */
const PRIX_PRO_MENSUEL_EQUIVALENT = Math.round(PRIX_PRO_ANNUEL / 12);

interface Comparaison {
  critere: string;
  gratuit: boolean | string;
  pro: boolean | string;
  equipe: boolean | string;
}

const COMPARAISON: Comparaison[] = [
  { critere: "Labs de cybersécurité", gratuit: "6 fondamentaux", pro: "31 labs complets", equipe: "31 labs + parcours dédiés" },
  { critere: "Tuteur IA Groq", gratuit: "5 requêtes / jour", pro: true, equipe: true },
  { critere: "Défi Quotidien", gratuit: true, pro: true, equipe: true },
  { critere: "Crise SOC Live", gratuit: false, pro: true, equipe: true },
  { critere: "Auditeur de code & revue express", gratuit: false, pro: true, equipe: true },
  { critere: "Générateur Config CSP & analyseur de dépendances", gratuit: false, pro: true, equipe: true },
  { critere: "Certificats vérifiables", gratuit: false, pro: true, equipe: true },
  { critere: "Classes & Promos illimitées", gratuit: false, pro: false, equipe: true },
  { critere: "Export CSV des notes & codes d'invitation", gratuit: false, pro: false, equipe: true },
];

function CelluleComparaison({ valeur }: { valeur: boolean | string }) {
  if (valeur === true) {
    return (
      <span className="inline-flex items-center justify-center">
        <IconCircleCheck size={18} stroke={1.8} className="text-[#10B981]" />
        <span className="sr-only">Inclus</span>
      </span>
    );
  }
  if (valeur === false) {
    return (
      <span className="inline-flex items-center justify-center">
        <IconCircleX size={18} stroke={1.8} className="text-[#EF4444] opacity-60" />
        <span className="sr-only">Non inclus</span>
      </span>
    );
  }
  return <span className="text-xs font-semibold">{valeur}</span>;
}

export default function PricingCards21st({ connecte }: { connecte: boolean }) {
  const [periode, setPeriode] = useState<Periode>("mensuel");
  const planType: PlanType = periode === "annuel" ? "PRO_YEARLY" : "PRO_MONTHLY";

  return (
    <div>
      {/* Bascule Mensuel / Annuel avec pastille animée layoutId */}
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Période de facturation"
          className="inline-flex items-center rounded-lg border border-border bg-white dark:bg-[#1F2937] p-1"
        >
          {(["mensuel", "annuel"] as const).map((valeur) => (
            <button
              key={valeur}
              type="button"
              role="tab"
              aria-selected={periode === valeur}
              onClick={() => setPeriode(valeur)}
              className={cn(
                "relative rounded-md px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-2",
                periode === valeur
                  ? "text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {periode === valeur && (
                <motion.span
                  layoutId="pastille-periode-pricing"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  className="absolute inset-0 rounded-md bg-[#1769FF]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">
                {valeur === "mensuel" ? "Mensuel" : "Annuel"}
              </span>
              {valeur === "annuel" && (
                <span
                  className={cn(
                    "relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                    periode === "annuel" ? "bg-white/20 text-white" : "bg-[#10B981]/15 text-[#10B981]",
                  )}
                >
                  -25 %
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Cartes de tarification */}
      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {/* --- Carte 1 : Découverte --- */}
        <div className="rounded-xl border border-border bg-white dark:bg-[#1F2937] p-6 flex flex-col">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F9FAFB] dark:bg-[#111827] border border-border">
              <IconFlame size={20} stroke={1.8} className="text-[#F59E0B]" />
            </span>
            <h2 className="text-base font-bold tracking-tight">Découverte</h2>
          </div>
          <div className="mt-5 flex items-baseline gap-1.5">
            <span className="text-4xl font-bold tracking-tight">0</span>
            <span className="text-sm font-semibold text-muted-foreground">FCFA</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Pour toujours. Aucune carte bancaire, aucun essai limité.
          </p>
          <ul className="mt-5 space-y-2.5 text-sm flex-1">
            {["6 labs fondamentaux", "5 requêtes IA Groq / jour", "Défi Quotidien"].map((avantage) => (
              <li key={avantage} className="flex items-start gap-2.5">
                <IconCircleCheck size={17} stroke={1.8} className="text-[#10B981] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{avantage}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/inscription"
            className="mt-6 inline-flex items-center justify-center rounded-lg border border-border text-sm font-semibold px-4 py-3 hover:bg-surface transition-colors"
          >
            Commencer gratuitement
          </Link>
        </div>

        {/* --- Carte 2 : FailleLab PRO (Saspay) — bordure 2px #1769FF --- */}
        <div className="relative rounded-xl border-2 border-[#1769FF] bg-white dark:bg-[#1F2937] p-6 flex flex-col shadow-[0_4px_16px_rgba(23,105,255,0.12)]">
          <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-[#1769FF] text-white text-xs font-bold px-3 py-1 whitespace-nowrap">
            <IconCreditCard size={13} stroke={2} />
            Recommandé — via Saspay
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#1769FF]/10 border border-[#1769FF]/30">
              <IconCreditCard size={20} stroke={1.8} className="text-[#1769FF]" />
            </span>
            <h2 className="text-base font-bold tracking-tight">FailleLab PRO</h2>
          </div>
          <div className="mt-5 flex items-baseline gap-1.5">
            <span className="text-4xl font-bold tracking-tight tabular-nums">
              {(periode === "annuel" ? PRIX_PRO_MENSUEL_EQUIVALENT : PRIX_PRO_MENSUEL).toLocaleString("fr-FR")}
            </span>
            <span className="text-sm font-semibold text-muted-foreground">FCFA / mois</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {periode === "annuel"
              ? "Facturé 58 000 FCFA une fois par an — soit -25 % par rapport au mensuel."
              : "Facturé 6 500 FCFA chaque mois, résiliable à tout moment."}
          </p>
          <ul className="mt-5 space-y-2.5 text-sm flex-1">
            {[
              "31 labs complets (25 labs avancés en plus des 6 gratuits)",
              "Tuteur IA Groq illimité",
              "Crise SOC Live",
              "Générateur Config CSP",
              "Certificats vérifiables",
            ].map((avantage) => (
              <li key={avantage} className="flex items-start gap-2.5">
                <IconCircleCheck size={17} stroke={1.8} className="text-[#10B981] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{avantage}</span>
              </li>
            ))}
          </ul>
          <BoutonPasserPro
            planType={planType}
            connecte={connecte}
            libelleOffre={periode === "annuel" ? "FailleLab PRO — Annuel (-25 %)" : "FailleLab PRO — Mensuel"}
            className="mt-6 w-full"
          >
            Payer avec Saspay (Mobile Money / Carte)
          </BoutonPasserPro>
        </div>

        {/* --- Carte 3 : Équipe & École --- */}
        <div className="rounded-xl border border-[#1F2937] bg-[#111827] text-white p-6 flex flex-col">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#1F2937] text-[#F9FAFB]">
              <IconSchool size={20} stroke={1.8} />
            </span>
            <h2 className="text-base font-bold tracking-tight">Équipe &amp; École</h2>
          </div>
          <div className="mt-5 flex items-baseline gap-1.5">
            <span className="text-4xl font-bold tracking-tight">Sur devis</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
            Pour les écoles, bootcamps et équipes R&amp;D qui forment plusieurs apprenants.
          </p>
          <ul className="mt-5 space-y-2.5 text-sm flex-1">
            {["Classes & Promos illimitées", "Export CSV des notes", "Codes d'invitation par promotion"].map((avantage) => (
              <li key={avantage} className="flex items-start gap-2.5">
                <IconCircleCheck size={17} stroke={1.8} className="text-[#10B981] shrink-0 mt-0.5" />
                <span className="leading-relaxed text-[#E5E7EB]">{avantage}</span>
              </li>
            ))}
          </ul>
          <Link
            href={connecte ? "/dashboard/classes" : "/connexion?redirection=%2Fdashboard%2Fclasses"}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-3 transition-colors"
          >
            Demander un devis
          </Link>
        </div>
      </div>

      {/* Tableau comparatif détaillé */}
      <div className="mt-12 overflow-x-auto rounded-xl border border-border bg-white dark:bg-[#1F2937]">
        <table className="w-full min-w-[560px] text-sm">
          <caption className="sr-only">
            Comparaison détaillée des offres Découverte, FailleLab PRO et Équipe &amp; École
          </caption>
          <thead>
            <tr className="border-b border-border bg-surface">
              <th scope="col" className="text-left font-semibold px-4 py-3.5">
                Comparatif détaillé
              </th>
              <th scope="col" className="text-center font-semibold px-4 py-3.5 w-36">
                Découverte
              </th>
              <th scope="col" className="text-center font-semibold px-4 py-3.5 w-36 text-[#1769FF]">
                PRO
              </th>
              <th scope="col" className="text-center font-semibold px-4 py-3.5 w-36">
                Équipe
              </th>
            </tr>
          </thead>
          <tbody>
            {COMPARAISON.map(({ critere, gratuit, pro, equipe }, i) => (
              <tr key={critere} className={cn("border-b border-border last:border-0", i % 2 === 1 && "bg-[#F9FAFB] dark:bg-transparent")}>
                <th scope="row" className="text-left font-medium px-4 py-3">
                  {critere}
                </th>
                <td className="text-center px-4 py-3"><CelluleComparaison valeur={gratuit} /></td>
                <td className="text-center px-4 py-3 bg-[#1769FF]/[0.04]"><CelluleComparaison valeur={pro} /></td>
                <td className="text-center px-4 py-3"><CelluleComparaison valeur={equipe} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
