"use client";

// ============================================================
// Modale de paiement intégrée Saspay — sans quitter FailleLab.
// Parcours : récapitulatif de l'offre → widget de paiement intégré
// (iframe Saspay, ou simulation sandbox en démonstration) → attente
// de confirmation Mobile Money avec polling automatique toutes les
// 3 s (GET /api/billing/saspay/verify) + bouton « J'ai validé sur
// mon téléphone — Vérifier maintenant » → animation de succès verte
// (#10B981) et déverrouillage immédiat des modules PRO.
//
// Charte stricte : bleu #1769FF (hover #1254CC), succès #10B981,
// alerte #F59E0B, erreur #EF4444 — zéro dégradé, icônes Tabler.
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconCircleCheck,
  IconCircleX,
  IconDeviceMobile,
  IconExternalLink,
  IconLoader2,
  IconLock,
  IconRefresh,
  IconShieldCheck,
  IconX,
} from "@tabler/icons-react";
import type { PlanType } from "@/lib/subscription";
import { cn } from "@/lib/utils";

type Phase = "resume" | "chargement" | "paiement" | "succes" | "annule" | "erreur";

interface DonneesPaiement {
  reference: string;
  checkoutUrl: string;
  mode: "live" | "sandbox";
  montantAffiche: string;
  libelle: string;
}

interface Props {
  ouvert: boolean;
  surFermer: () => void;
  planType: PlanType;
  /** Libellé de l'offre affiché dans le récapitulatif (ex. « Abonnement annuel »). */
  libelleOffre?: string;
  /** Appelé quand le paiement est confirmé (rafraîchissement des données serveur). */
  surSucces?: () => void;
}

export default function SaspayCheckoutModal({ ouvert, surFermer, planType, libelleOffre, surSucces }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("resume");
  const [donnees, setDonnees] = useState<DonneesPaiement | null>(null);
  const [messageErreur, setMessageErreur] = useState<string>("");
  const [verificationEnCours, setVerificationEnCours] = useState(false);
  const referenceRef = useRef<string | null>(null);

  // Réinitialisation à chaque ouverture.
  useEffect(() => {
    if (ouvert) {
      setPhase("resume");
      setDonnees(null);
      setMessageErreur("");
      referenceRef.current = null;
    }
  }, [ouvert]);

  // Échap pour fermer (hors paiement en cours).
  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape" && phase !== "paiement") surFermer();
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [ouvert, phase, surFermer]);

  const verifierStatut = useCallback(
    async (silencieux: boolean) => {
      const reference = referenceRef.current;
      if (!reference) return;
      if (!silencieux) setVerificationEnCours(true);
      try {
        const reponse = await fetch(`/api/billing/saspay/verify?ref=${encodeURIComponent(reference)}`, {
          cache: "no-store",
        });
        const corps = await reponse.json();
        if (corps.status === "SUCCESS") {
          setPhase("succes");
          surSucces?.();
          router.refresh();
        } else if (corps.status === "CANCELLED" && !silencieux) {
          setPhase("annule");
        } else if (corps.status === "FAILED" && !silencieux) {
          setPhase("erreur");
          setMessageErreur("La transaction a été refusée par Saspay. Vous pouvez réessayer.");
        }
      } catch {
        // Erreur réseau ponctuelle : le polling continue.
      } finally {
        if (!silencieux) setVerificationEnCours(false);
      }
    },
    [router, surSucces]
  );

  // Polling automatique toutes les 3 s pendant la phase de paiement.
  useEffect(() => {
    if (phase !== "paiement") return;
    const minuteur = setInterval(() => void verifierStatut(true), 3000);
    return () => clearInterval(minuteur);
  }, [phase, verifierStatut]);

  const lancerPaiement = async () => {
    setPhase("chargement");
    setMessageErreur("");
    try {
      const reponse = await fetch("/api/billing/saspay/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planType }),
      });
      const corps = await reponse.json();
      if (!reponse.ok) {
        setMessageErreur(String(corps.message ?? "Le paiement n'a pas pu être initialisé."));
        setPhase("erreur");
        return;
      }
      referenceRef.current = corps.reference;
      setDonnees({
        reference: corps.reference,
        checkoutUrl: corps.checkoutUrl,
        mode: corps.mode,
        montantAffiche: corps.montantAffiche,
        libelle: libelleOffre ?? corps.libelle,
      });
      setPhase("paiement");
    } catch {
      setMessageErreur("Connexion impossible au serveur de paiement. Réessayez dans un instant.");
      setPhase("erreur");
    }
  };

  if (!ouvert) return null;

  const fermetureAutorisee = phase !== "paiement";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Paiement FailleLab PRO via Saspay">
      <button
        type="button"
        aria-label="Fermer la fenêtre de paiement"
        className="absolute inset-0 bg-black/60"
        onClick={fermetureAutorisee ? surFermer : undefined}
      />

      <div
        className={cn(
          "relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-xl border shadow-2xl",
          "bg-white text-[#111827] border-[#E5E7EB]",
          "dark:bg-[#1F2937] dark:text-[#F9FAFB] dark:border-[#374151]",
        )}
      >
        {/* En-tête */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E5E7EB] dark:border-[#374151]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#1769FF] text-white shrink-0">
              <IconShieldCheck size={20} stroke={1.8} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight">Paiement sécurisé — Saspay</p>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Mobile Money · Wave · Visa / Mastercard</p>
            </div>
          </div>
          <button
            type="button"
            onClick={surFermer}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E7EB] dark:border-[#374151] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white hover:bg-[#F9FAFB] dark:hover:bg-[#111827] transition-colors duration-150"
          >
            <IconX size={16} stroke={2} />
          </button>
        </div>

        <div className="p-5">
          {/* ---------- Phase : récapitulatif ---------- */}
          {phase === "resume" && (
            <div>
              <p className="text-sm leading-relaxed">
                Vous souscrivez à <strong>{libelleOffre ?? (planType === "PRO_YEARLY" ? "FailleLab PRO — Annuel (-25 %)" : "FailleLab PRO — Mensuel")}</strong>.
                Tous les modules PRO sont débloqués dès la confirmation du paiement.
              </p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {["31 labs complets", "Tuteur IA Groq illimité", "Crise SOC Live", "Générateur Config CSP", "Certificats vérifiables"].map(
                  (avantage) => (
                    <li key={avantage} className="flex items-center gap-2">
                      <IconCircleCheck size={16} stroke={1.8} className="text-[#10B981] shrink-0" />
                      <span>{avantage}</span>
                    </li>
                  )
                )}
              </ul>
              <button
                type="button"
                onClick={lancerPaiement}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-3 transition-colors duration-150"
              >
                Procéder au paiement
                <IconArrowRight size={16} stroke={2} />
              </button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                <IconLock size={12} stroke={1.8} />
                Transaction chiffrée · Référence générée à la confirmation
              </p>
            </div>
          )}

          {/* ---------- Phase : chargement ---------- */}
          {phase === "chargement" && (
            <div className="py-10 text-center">
              <IconLoader2 size={36} stroke={1.5} className="mx-auto animate-spin text-[#1769FF]" />
              <p className="mt-3 text-sm text-[#6B7280] dark:text-[#9CA3AF]">Initialisation de la session Saspay…</p>
            </div>
          )}

          {/* ---------- Phase : paiement ---------- */}
          {phase === "paiement" && donnees && (
            <div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#111827] px-3.5 py-2.5 text-xs">
                <span className="text-[#6B7280] dark:text-[#9CA3AF]">{donnees.libelle}</span>
                <span className="font-bold tabular-nums">{donnees.montantAffiche}</span>
              </div>

              <div className="mt-3 overflow-hidden rounded-lg border border-[#E5E7EB] dark:border-[#374151]">
                <iframe
                  src={donnees.checkoutUrl}
                  title="Module de paiement Saspay"
                  className="w-full h-[420px] bg-white"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation"
                />
              </div>

              <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-[#B45309] dark:text-[#FCD34D]">
                <IconDeviceMobile size={16} stroke={1.8} className="shrink-0" />
                <span>
                  En attente de confirmation sur votre téléphone… La vérification se fait automatiquement toutes les 3 secondes.
                </span>
              </div>

              <button
                type="button"
                onClick={() => void verifierStatut(false)}
                disabled={verificationEnCours}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#1769FF] text-[#1769FF] hover:bg-[#1769FF] hover:text-white text-sm font-semibold px-4 py-3 transition-colors duration-150 disabled:opacity-60"
              >
                {verificationEnCours ? <IconLoader2 size={16} stroke={1.8} className="animate-spin" /> : <IconRefresh size={16} stroke={1.8} />}
                J&apos;ai validé sur mon téléphone — Vérifier maintenant
              </button>

              {donnees.mode === "sandbox" && (
                <p className="mt-3 text-[11px] leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
                  Mode démonstration : le module affiché est la simulation FailleLab (aucun débit réel). Avec les clés Saspay de
                  production, c&apos;est le widget Saspay authentique qui s&apos;affiche ici.
                </p>
              )}
            </div>
          )}

          {/* ---------- Phase : succès ---------- */}
          {phase === "succes" && (
            <div className="py-8 text-center">
              <span className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-[#10B981]/10 border border-[#10B981]/40 animate-in zoom-in-75 duration-300">
                <IconCircleCheck size={44} stroke={1.6} className="text-[#10B981] animate-in zoom-in-50 duration-500" />
              </span>
              <h3 className="mt-4 text-lg font-bold tracking-tight text-[#10B981]">Abonnement PRO activé !</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
                Le paiement a été confirmé par Saspay. Tous les modules PRO sont débloqués immédiatement
                {donnees?.reference ? (
                  <>
                    {" "}— référence <span className="font-mono text-xs font-semibold">{donnees.reference}</span>
                  </>
                ) : null}
                . Un e-mail de confirmation avec votre reçu vous a été envoyé.
              </p>
              <div className="mt-5 flex flex-col sm:flex-row gap-2 justify-center">
                <Link
                  href="/dashboard/abonnement"
                  onClick={surFermer}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 transition-colors duration-150"
                >
                  Voir mon abonnement
                  <IconArrowRight size={16} stroke={2} />
                </Link>
                <button
                  type="button"
                  onClick={surFermer}
                  className="inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-[#374151] text-sm font-semibold px-4 py-2.5 hover:bg-[#F9FAFB] dark:hover:bg-[#111827] transition-colors duration-150"
                >
                  Continuer les labs
                </button>
              </div>
            </div>
          )}

          {/* ---------- Phase : annulé ---------- */}
          {phase === "annule" && (
            <div className="py-8 text-center">
              <IconCircleX size={44} stroke={1.6} className="mx-auto text-[#F59E0B]" />
              <h3 className="mt-3 text-base font-bold tracking-tight">Paiement annulé</h3>
              <p className="mt-2 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                Vous avez annulé la transaction avant confirmation. Aucun montant n&apos;a été débité.
              </p>
              <div className="mt-5 flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => setPhase("resume")}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 transition-colors duration-150"
                >
                  <IconRefresh size={16} stroke={1.8} />
                  Réessayer
                </button>
                <button
                  type="button"
                  onClick={surFermer}
                  className="inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-[#374151] text-sm font-semibold px-4 py-2.5 hover:bg-[#F9FAFB] dark:hover:bg-[#111827] transition-colors duration-150"
                >
                  Fermer
                </button>
              </div>
            </div>
          )}

          {/* ---------- Phase : erreur ---------- */}
          {(phase === "erreur" || (phase === "chargement" && Boolean(messageErreur))) && (
            <div className="py-8 text-center">
              <IconAlertTriangle size={44} stroke={1.6} className="mx-auto text-[#EF4444]" />
              <h3 className="mt-3 text-base font-bold tracking-tight">Paiement non finalisé</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">{messageErreur}</p>
              <div className="mt-5 flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => setPhase("resume")}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 transition-colors duration-150"
                >
                  <IconRefresh size={16} stroke={1.8} />
                  Réessayer
                </button>
                <button
                  type="button"
                  onClick={surFermer}
                  className="inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-[#374151] text-sm font-semibold px-4 py-2.5 hover:bg-[#F9FAFB] dark:hover:bg-[#111827] transition-colors duration-150"
                >
                  Fermer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Bouton autonome « Passer à FailleLab PRO » : gère l'ouverture de
// la modale. Invité → redirection vers /connexion avec retour planifié.
// ============================================================

export function BoutonPasserPro({
  planType,
  connecte,
  libelleOffre,
  children,
  className,
  redirection = "/tarifs",
}: {
  planType: PlanType;
  connecte: boolean;
  libelleOffre?: string;
  children: React.ReactNode;
  className?: string;
  redirection?: string;
}) {
  const [ouvert, setOuvert] = useState(false);

  if (!connecte) {
    return (
      <Link
        href={`/connexion?redirection=${encodeURIComponent(redirection)}`}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-3 transition-colors duration-150",
          className
        )}
      >
        {children}
        <IconArrowRight size={16} stroke={2} />
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-3 transition-colors duration-150",
          className
        )}
      >
        {children}
        <IconArrowRight size={16} stroke={2} />
      </button>
      <SaspayCheckoutModal
        ouvert={ouvert}
        surFermer={() => setOuvert(false)}
        planType={planType}
        libelleOffre={libelleOffre}
      />
    </>
  );
}