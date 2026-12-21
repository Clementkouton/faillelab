"use client";

// ============================================================
// Paywall doux FailleLab PRO — fiche détaillée du lab + encart de
// déblocage en 1 clic via Saspay. Affiché sur /dashboard/labs/[slug]
// quand le lab est avancé et que le compte n'est ni PRO ni ADMIN.
// Charte stricte : #1769FF / #1254CC / #111827 / #1F2937 / #F9FAFB,
// états #10B981 / #F59E0B / #EF4444 — zéro dégradé, icônes Tabler.
// ============================================================

import Link from "next/link";
import {
  IconArrowLeft,
  IconArrowRight,
  IconBolt,
  IconCheck,
  IconClock,
  IconCrown,
  IconFlask,
  IconShieldCheck,
  IconSparkles,
} from "@tabler/icons-react";
import ActionsAbonnement from "@/components/billing/actions-abonnement";

interface Props {
  lecon: {
    slug: string;
    title: string;
    category: string;
    difficulty: string;
    xpReward: number;
    estimatedMinutes: number;
    summary: string;
  };
  compteurGratuits: number;
}

const LIBELLE_NIVEAU: Record<string, string> = {
  DEBUTANT: "Débutant",
  INTERMEDIAIRE: "Intermédiaire",
  AVANCE: "Avancé",
};

const STYLE_NIVEAU: Record<string, string> = {
  DEBUTANT: "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/50",
  INTERMEDIAIRE: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/50",
  AVANCE: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/50",
};

export default function PaywallLab({ lecon, compteurGratuits }: Props) {
  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      {/* Retour à l'académie */}
      <Link
        href="/dashboard/labs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors duration-150"
      >
        <IconArrowLeft size={16} stroke={1.8} />
        Retour à l&apos;académie
      </Link>

      {/* Fiche détaillée du cours (accessible sans PRO) */}
      <article className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
            <IconFlask size={13} stroke={1.8} />
            {lecon.category}
          </span>
          <span
            className={`inline-flex rounded border px-2 py-0.5 text-xs font-bold ${
              STYLE_NIVEAU[lecon.difficulty] ?? STYLE_NIVEAU.INTERMEDIAIRE
            }`}
          >
            {LIBELLE_NIVEAU[lecon.difficulty] ?? lecon.difficulty}
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-[#1769FF]/50 bg-[#1769FF]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#1769FF]">
            <IconCrown size={11} stroke={2} />
            PRO
          </span>
        </div>

        <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight leading-tight">{lecon.title}</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">{lecon.summary}</p>

        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <IconBolt size={15} stroke={1.8} className="text-[#F59E0B]" />
            +{lecon.xpReward} XP
          </span>
          <span className="inline-flex items-center gap-1.5">
            <IconClock size={15} stroke={1.8} />
            {lecon.estimatedMinutes} min
          </span>
        </div>
      </article>

      {/* Encart de déblocage PRO (1 clic via Saspay) */}
      <section className="rounded-xl border border-[#1769FF] bg-white dark:bg-[#1F2937] p-6 sm:p-8 shadow-[0_4px_16px_rgba(23,105,255,0.12)]">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1769FF] text-white">
            <IconSparkles size={22} stroke={1.8} />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight leading-tight">
              Débloquez ce lab avec FailleLab PRO
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              Ce lab fait partie des 25 labs avancés réservés aux membres PRO. Les{" "}
              <strong className="text-foreground tabular-nums">{compteurGratuits} labs fondamentaux</strong> restent
              accessibles gratuitement sur votre compte.
            </p>
          </div>
        </div>

        <ul className="mt-5 grid gap-2.5 text-sm sm:grid-cols-2">
          {[
            "25 labs avancés jouables",
            "Tuteur IA Groq illimité",
            "Crise SOC Live",
            "Certificats vérifiables",
          ].map((avantage) => (
            <li key={avantage} className="flex items-start gap-2.5">
              <IconCheck size={16} stroke={2.2} className="text-[#1769FF] shrink-0 mt-0.5" />
              <span className="leading-relaxed">{avantage}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6">
          <ActionsAbonnement
            libelleAnnuel="Débloquer tout — 58 000 FCFA/an (-25 %)"
            libelleMensuel="Débloquer tout — 6 500 FCFA/mois"
          />
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <IconShieldCheck size={13} stroke={1.8} />
          Paiement sécurisé Saspay — MTN MoMo, Moov Money, Celtiis Cash, Orange Money, Wave, Visa / Mastercard.
          Activation instantanée, reçu par e-mail.
        </p>
      </section>

      {/* Alternative : labs gratuits */}
      <div className="rounded-xl border border-dashed border-border bg-surface p-5 text-center">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Pas encore prêt à passer PRO ?{" "}
          <Link
            href="/dashboard/labs"
            className="inline-flex items-center gap-1 font-semibold text-[#1769FF] hover:text-[#1254CC] transition-colors duration-150"
          >
            Continuez les 6 labs gratuits
            <IconArrowRight size={14} stroke={2} />
          </Link>
        </p>
      </div>
    </div>
  );
}