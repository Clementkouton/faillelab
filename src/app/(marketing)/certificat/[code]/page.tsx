import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import LogoMarque from "@/components/logo";
import BoutonImprimer from "@/components/site/bouton-imprimer";
import FormulaireCodeCertificat from "@/components/site/formulaire-code-certificat";
import { IconCircleCheck, IconShieldCheck, IconAlertTriangle } from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Vérification de certificat",
  robots: { index: true, follow: true },
};

// Code de démonstration, PERMANENT et sans base de données : permet de tester
// le rendu du certificat et son impression à tout moment.
const CODE_DEMO = "FL-DEMO-2026";

interface InformationsCertificat {
  code: string;
  titulaire: string;
  parcours: string;
  rang: string;
  xp: number;
  delivreLe: string;
  demonstration: boolean;
}

async function chargerCertificat(code: string): Promise<InformationsCertificat | null> {
  if (code === CODE_DEMO) {
    return {
      code: CODE_DEMO,
      titulaire: "Marie Dupont",
      parcours: "Parcours Fondamental — OWASP Top 10",
      rang: "Chasseur de Bugs",
      xp: 1240,
      delivreLe: new Date("2026-01-12").toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      demonstration: true,
    };
  }

  try {
    const certificat = await prisma.certificate.findUnique({
      where: { certificateCode: code },
      include: { user: { select: { name: true, rank: true, xp: true, createdAt: true } } },
    });
    if (!certificat) return null;
    return {
      code: certificat.certificateCode,
      titulaire: certificat.user.name,
      parcours: certificat.title,
      rang: certificat.user.rank,
      xp: certificat.user.xp,
      delivreLe: new Date(certificat.issuedAt).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      demonstration: false,
    };
  } catch {
    // Base indisponible : renvoyer null déclenche l'écran de re-vérification.
    return null;
  }
}

export default async function PageCertificatPublic({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const codeNormalise = decodeURIComponent(code).trim().toUpperCase();
  const certificat = await chargerCertificat(codeNormalise);

  /* ---------- Certificat introuvable / base indisponible ---------- */
  if (!certificat) {
    return (
      <div className="bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center gap-6">
          <div className="w-full max-w-md text-center rounded-xl border-2 border-danger/50 bg-danger/5 p-8">
            <IconAlertTriangle size={34} stroke={1.6} className="text-danger mx-auto mb-3" />
            <p className="text-danger font-extrabold text-lg">Certificat introuvable</p>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Le code « {codeNormalise} » ne correspond à aucun certificat délivré par FailleLab,
              ou le service de vérification est momentanément indisponible.
            </p>
          </div>
          <div className="w-full max-w-md rounded-xl border border-border bg-background p-6 flex flex-col items-center gap-4">
            <p className="text-sm font-semibold">Re-vérifier un certificat</p>
            <FormulaireCodeCertificat codeInitial={codeNormalise} />
            <p className="text-xs text-muted-foreground text-center">
              Le code permanent de démonstration{" "}
              <code className="font-mono font-semibold text-foreground">FL-DEMO-2026</code> est
              toujours disponible pour tester le rendu.
            </p>
          </div>
          <Link href="/" className="text-sm font-semibold text-primary hover:underline">
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  /* ---------- Certificat vérifié ---------- */
  return (
    <div className="bg-surface border-b border-border">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 flex flex-col items-center">
        {/* Badge de vérification (masqué à l'impression) */}
        <div className="pas-a-imprimer w-full max-w-2xl flex items-center justify-between mb-8 gap-4 flex-wrap">
          <p className="inline-flex items-center gap-2 rounded-full border border-success/50 bg-success/10 text-success text-sm font-bold px-4 py-2">
            <IconShieldCheck size={18} stroke={1.8} />
            Certificat Officiel Vérifié
          </p>
          <div className="flex items-center gap-2">
            <BoutonImprimer />
            <Link
              href="/certificat/verifier"
              className="inline-flex items-center text-sm font-semibold px-3 py-2.5 rounded-md border border-border text-foreground hover:bg-background transition-colors"
            >
              Vérifier un autre code
            </Link>
          </div>
        </div>

        {/* Carte du certificat */}
        <article className="zone-impression w-full max-w-2xl bg-white text-[#111827] rounded-xl border border-[#E5E7EB] shadow-sm px-6 py-10 sm:px-12 sm:py-14 relative overflow-hidden">
          {/* Tampon géométrique décoratif — aplats #1769FF uniquement */}
          <svg
            className="absolute -right-10 -top-10 opacity-90"
            width="180"
            height="180"
            viewBox="0 0 180 180"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="130" cy="50" r="58" stroke="#1769FF" strokeWidth="2" fill="none" />
            <circle cx="130" cy="50" r="42" stroke="#1769FF" strokeWidth="6" fill="none" />
            <path d="M110 50 L125 65 L152 38" stroke="#1769FF" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="30" y="110" width="26" height="26" fill="#1769FF" opacity="0.9" />
            <rect x="66" y="130" width="14" height="14" fill="#1769FF" opacity="0.55" />
          </svg>

          <header className="flex items-center gap-3">
            <LogoMarque surSombre={false} taille={40} />
          </header>

          <p className="mt-8 text-xs font-bold tracking-[0.2em] uppercase text-[#6B7280]">
            {certificat.demonstration
              ? "Certificat de démonstration — permanence du service de vérification"
              : "Certificat de réussite"}
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
            {certificat.parcours}
          </h1>

          <p className="mt-6 text-sm text-[#6B7280]">Délivré à</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#1769FF]">{certificat.titulaire}</p>

          <dl className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Rang atteint</dt>
              <dd className="mt-0.5 font-semibold">{certificat.rang}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Points XP cumulés</dt>
              <dd className="mt-0.5 font-semibold">{certificat.xp} XP</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Délivré le</dt>
              <dd className="mt-0.5 font-semibold">{certificat.delivreLe}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Identifiant unique</dt>
              <dd className="mt-0.5 font-mono font-semibold">{certificat.code}</dd>
            </div>
          </dl>

          <footer className="mt-10 pt-6 border-t border-[#E5E7EB] flex items-start gap-3">
            <IconCircleCheck size={22} stroke={1.8} className="text-success shrink-0 mt-0.5" />
            <p className="text-xs text-[#6B7280] leading-relaxed">
              Ce certificat atteste la complétion des labs interactifs du parcours et la réussite des
              quiz associés. Son authenticité peut être vérifiée publiquement à l&apos;adresse
              faillelab.fr/certificat/{certificat.code} — service de vérification en ligne, sans
              inscription.
            </p>
          </footer>
        </article>

        {/* Note permanente pour la démonstration (masquée à l'impression) */}
        {certificat.demonstration && (
          <p className="pas-a-imprimer mt-6 text-xs text-muted-foreground max-w-2xl text-center leading-relaxed">
            Ce certificat de démonstration est servi sans base de données : il illustre le rendu
            public, l&apos;impression PDF et l&apos;espace de vérification. Les certificats réels sont
            émis après complétion des 6 labs du parcours fondamental.
          </p>
        )}
      </div>
    </div>
  );
}
