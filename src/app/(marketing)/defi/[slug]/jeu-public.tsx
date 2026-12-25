"use client";

// Jeu public d'un défi communautaire : lignes cliquables, feedback rouge
// (erreur, indice disponible) ou vert (trouvé, explication affichée) et
// compteurs participants / taux de réussite rafraîchis après chaque essai.

import { useState } from "react";
import Link from "next/link";
import { HlCode } from "@/components/code/hl-code";
import {
  IconTargetArrow,
  IconCircleCheck,
  IconCircleX,
  IconLoader2,
  IconBulb,
  IconUsers,
  IconShare,
  IconCopy,
  IconFlask,
  IconRefresh,
} from "@tabler/icons-react";

interface ReponseJeu {
  correct: boolean;
  ligneVulnerable: number;
  explication: string | null;
  indice: string;
  participants: number;
  tauxReussite: number | null;
  message?: string;
}

export default function JeuPublicDefi({
  defi,
}: {
  defi: {
    slug: string;
    titre: string;
    langage: string;
    code: string;
    indice: string;
    participants: number;
    tauxReussite: number | null;
    auteur: string;
  };
}) {
  const [selection, setSelection] = useState<number | null>(null);
  const [reponse, setReponse] = useState<ReponseJeu | null>(null);
  const [indiceVisible, setIndiceVisible] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);

  const jouer = async (ligne: number) => {
    if (enCours || reponse?.correct) return;
    setSelection(ligne);
    setEnCours(true);
    setErreur(null);
    try {
      const r = await fetch(`/api/custom-challenges/${defi.slug}/play`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ligne }),
      });
      const d = (await r.json()) as ReponseJeu;
      if (!r.ok) {
        setErreur(d.message ?? "Tentative impossible pour le moment.");
        return;
      }
      setReponse(d);
      if (!d.correct) setIndiceVisible(false);
    } catch {
      setErreur("Réseau indisponible — réessayez.");
    } finally {
      setEnCours(false);
    }
  };

  const partager = async () => {
    const url = typeof window !== "undefined" ? window.location.href : `/defi/${defi.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: defi.titre, url });
        return;
      }
    } catch {
      // partage natif annulé : on copie le lien
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      // presse-papiers indisponible
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#1769FF]">
            <IconFlask size={14} stroke={1.8} />
            Défi communautaire — {defi.langage}
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">{defi.titre}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Créé par <span className="font-semibold">{defi.auteur}</span> · Cliquez sur la ligne
            vulnérable de l&apos;extrait ci-dessous.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1769FF]/40 bg-[#1769FF]/10 px-3 py-1.5 text-xs font-bold text-[#1769FF]">
            <IconUsers size={13} stroke={1.8} />
            {reponse?.participants ?? defi.participants} essais
          </span>
          {(reponse?.tauxReussite ?? defi.tauxReussite) !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/10 px-3 py-1.5 text-xs font-bold text-[#10B981]">
              <IconTargetArrow size={13} stroke={1.8} />
              {reponse?.tauxReussite ?? defi.tauxReussite} % de réussite
            </span>
          )}
          <button
            type="button"
            onClick={partager}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1769FF] px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-[#1254CC] transition-colors"
          >
            {copie ? <IconCopy size={13} stroke={1.8} /> : <IconShare size={13} stroke={1.8} />}
            {copie ? "Lien copié" : "Partager"}
          </button>
        </div>
      </header>

      {/* Code cliquable */}
      <div>
        <HlCode
          code={defi.code}
          langage={defi.langage}
          numerosDeLigne
          ligneCliquable={selection}
          surClicLigne={jouer}
        />
        <p className="mt-2 text-[11px] text-muted-foreground">
          {reponse?.correct
            ? "Défi résolu — rechargez la page pour le rejouer (les essais continuent de compter pour l'auteur)."
            : "Un seul essai comptabilisé par clic. La ligne exacte doit être désignée."}
        </p>
      </div>

      {/* Feedback */}
      {enCours && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <IconLoader2 size={16} className="animate-spin text-[#1769FF]" />
          Vérification de la ligne {selection}…
        </p>
      )}

      {erreur && (
        <div className="rounded-lg border border-[#EF4444]/50 bg-[#EF4444]/10 p-4 text-sm text-[#EF4444]">
          {erreur}
        </div>
      )}

      {reponse && !reponse.correct && !enCours && (
        <div className="rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 p-5">
          <p className="flex items-center gap-2 font-bold text-[#EF4444]">
            <IconCircleX size={18} stroke={1.8} />
            La ligne {selection} n&apos;est pas la faille.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {!indiceVisible ? (
              <button
                type="button"
                onClick={() => setIndiceVisible(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-3.5 py-2 text-xs font-bold text-[#F59E0B] hover:bg-[#F59E0B]/20 transition-colors"
              >
                <IconBulb size={14} stroke={1.8} />
                Afficher l&apos;indice
              </button>
            ) : (
              <p className="text-sm text-foreground dark:text-[#E5E7EB]">
                <span className="font-bold text-[#F59E0B]">Indice :</span> {reponse.indice}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setSelection(null);
                setReponse(null);
                setIndiceVisible(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3.5 py-2 text-xs font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-background/40 transition-colors"
            >
              <IconRefresh size={14} stroke={1.8} />
              Réessayer
            </button>
          </div>
        </div>
      )}

      {reponse?.correct && !enCours && (
        <div className="rounded-xl border border-[#10B981] bg-[#10B981]/10 p-5">
          <p className="flex items-center gap-2 font-bold text-[#10B981] text-lg">
            <IconCircleCheck size={22} stroke={1.8} />
            Bien joué ! La ligne {reponse.ligneVulnerable} est la faille.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-foreground dark:text-[#E5E7EB]">
            <span className="font-bold">Explication de la correction :</span> {reponse.explication}
          </p>
        </div>
      )}

      {/* Appel à l'action */}
      <div className="rounded-xl border border-border bg-surface p-5 dark:border-[#374151] dark:bg-[#1F2937]">
        <p className="text-sm font-semibold">Ce défi vous a plu ?</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Créez un compte gratuit sur FailleLab pour accumuler de l&apos;XP, tenir votre série de
          jours actifs et publier vos propres énigmes de revue de code.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href="/inscription"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1769FF] px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-[#1254CC] transition-colors"
          >
            Créer mon compte
          </Link>
          <Link
            href="/dashboard/defis-communaute"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-xs font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#1F2937] transition-colors"
          >
            Défis communautaires
          </Link>
        </div>
      </div>
    </div>
  );
}
