"use client";

// Arbre de compétences FailleLab — Skill Tree interactif (style roadmap.sh /
// HackTheBox Academy). 5 branches verticales reliées, défilement horizontal
// propre sur desktop, tiroir latéral d'aperçu au clic sur un nœud.
// Charte : #1769FF (accent), #111827 (fond premium), ZÉRO dégradé,
// uniquement @tabler/icons-react.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  IconBolt,
  IconBrain,
  IconBrowser,
  IconCheck,
  IconCircleCheck,
  IconClock,
  IconCloud,
  IconCrown,
  IconFlask,
  IconKey,
  IconLock,
  IconSql,
  IconTarget,
  IconTrophy,
  IconX,
} from "@tabler/icons-react";
import { PARCOURS_META } from "@/lib/catalogue-cours";

// ---------------------------------------------------------------------------
// Types & constantes
// ---------------------------------------------------------------------------

export interface NoeudLecon {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  xpReward: number;
  estimatedMinutes: number;
  order: number;
  summary: string;
  terminee: boolean;
  demarree: boolean;
  etape: number | null;
  fondateur: boolean;
}

interface Etat extends NoeudLecon {
  etat: "terminee" | "demarree" | "debloquee" | "verrouillee";
}

/** Badges de niveau en français (majuscule + accents), jamais coupés. */
const NIVEAU_FR: Record<string, { label: string; classes: string }> = {
  DEBUTANT: { label: "Débutant", classes: "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/50" },
  INTERMEDIAIRE: { label: "Intermédiaire", classes: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/50" },
  AVANCE: { label: "Avancé", classes: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/50" },
};

const ICONES_PARCOURS: Record<string, typeof IconSql> = Object.fromEntries(
  PARCOURS_META.map((p) => [
    p.category,
    [IconSql, IconBrowser, IconKey, IconCloud, IconBrain][p.numero - 1] ?? IconFlask,
  ]),
);

/** Compétences techniques acquises par branche (affichées dans le tiroir). */
const COMPETENCES_PAR_BRANCHE: Record<string, string[]> = {
  "Injections & Fondamentaux": [
    "Requêtes préparées (parameterized queries)",
    "Validation en liste blanche des entrées",
    "Principe du moindre privilège SQL",
    "OWASP A03:2021 – Injection · CWE-89, CWE-78, CWE-611",
  ],
  "Sécurité Frontend & Navigateur": [
    "Échappement contextuel & sanitisation HTML",
    "Content Security Policy (CSP) anti-XSS",
    "Cookies SameSite & jetons anti-CSRF",
    "OWASP A03/A05:2021 · CWE-79, CWE-352, CWE-1021",
  ],
  "Authentification & Contrôle d'Accès": [
    "Hachage robuste (Argon2id / bcrypt)",
    "Sessions sécurisées & régénération d'identifiant",
    "Contrôle d'accès serveur (RBAC, ownership)",
    "OWASP A07:2021 · CWE-287, CWE-620, CWE-639",
  ],
  "API, Fichiers & Cloud": [
    "Neutralisation des chemins & allowlist de fichiers",
    "Sanitisation des uploads & vérification du type",
    "Rate limiting & durcissement de la logique métier",
    "OWASP A01:2021 · CWE-22, CWE-434, CWE-918",
  ],
  "Sécurité IA & LLM": [
    "Cloisonnement des instructions système (prompt wall)",
    "Filtrage & échappement des sorties du modèle",
    "Human-in-the-loop et quotas sur les agents",
    "OWASP Top 10 LLM · CWE-74, CWE-400, CWE-200",
  ],
};

interface Props {
  noeuds: NoeudLecon[];
  rangActuel: string;
  rangSuivant: string | null;
  xpUtilisateur: number;
}

// ---------------------------------------------------------------------------
// Composant principal
// ---------------------------------------------------------------------------

export default function ArbreCompetences({ noeuds, rangActuel, rangSuivant, xpUtilisateur }: Props) {
  const [noeudOuvert, setNoeudOuvert] = useState<Etat | null>(null);

  // Regroupement par parcours dans l'ordre du cursus.
  const branches = useMemo(() => {
    const parcours: { cle: string; nomCourt: string; noeuds: Etat[] }[] = [];
    noeuds.forEach((n) => {
      let branche = parcours.find((p) => p.cle === n.category);
      if (!branche) {
        const meta = PARCOURS_META.find((m) => m.category === n.category);
        branche = { cle: n.category, nomCourt: meta?.nomCourt ?? n.category, noeuds: [] };
        parcours.push(branche);
      }
      branche.noeuds.push({ ...n, etat: "debloquee" });
    });
    // Tri des branches selon l'ordre officiel du cursus.
    parcours.sort(
      (a, b) =>
        (PARCOURS_META.find((m) => m.category === a.cle)?.numero ?? 99) -
        (PARCOURS_META.find((m) => m.category === b.cle)?.numero ?? 99),
    );

    // Déblocage progressif : le nœud i d'une branche s'ouvre quand le nœud i-1 est terminé.
    parcours.forEach((branche) => {
      branche.noeuds.forEach((n, i) => {
        if (n.terminee) n.etat = "terminee";
        else if (n.demarree) n.etat = "demarree";
        else {
          const precedente = i === 0 ? null : branche.noeuds[i - 1];
          n.etat = !precedente || precedente.terminee ? "debloquee" : "verrouillee";
        }
      });
    });
    return parcours;
  }, [noeuds]);

  // Statistiques dynamiques calculées depuis les leçons réellement affichées.
  const totalTermine = noeuds.filter((n) => n.terminee).length;
  const xpAcquise = noeuds.filter((n) => n.terminee).reduce((acc, l) => acc + l.xpReward, 0);
  const xpTotale = noeuds.reduce((acc, l) => acc + l.xpReward, 0);
  const pourcentGlobal = noeuds.length ? Math.round((totalTermine / noeuds.length) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* ------------------------------------ En-tête statistiques premium */}
      <div className="rounded-xl bg-[#111827] text-white border border-[#374151] p-6">
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1769FF]/10 text-[#1769FF]">
              <IconTarget size={22} stroke={1.7} />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Nœuds maîtrisés
              </p>
              <p className="mt-1 text-2xl font-extrabold leading-none">
                {totalTermine}
                <span className="text-base font-semibold text-[#9CA3AF]">/{noeuds.length}</span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1769FF]/10 text-[#1769FF]">
              <IconBolt size={22} stroke={1.7} />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                XP cumulées
              </p>
              <p className="mt-1 text-2xl font-extrabold leading-none">
                {xpAcquise}
                <span className="text-base font-semibold text-[#9CA3AF]">
                  /{xpTotale} XP
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1769FF]/10 text-[#1769FF]">
              <IconTrophy size={22} stroke={1.7} />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Prochain rang
              </p>
              <p className="mt-1 text-sm font-bold leading-snug">
                {rangSuivant ? (
                  <>
                    <span className="text-[#9CA3AF] line-through decoration-[#374151]">{rangActuel}</span>
                    <span className="mx-1.5 text-[#1769FF]">→</span>
                    {rangSuivant}
                  </>
                ) : (
                  rangActuel + " — rang maximal"
                )}
              </p>
              <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                {xpUtilisateur} XP acquis sur le compte
              </p>
            </div>
          </div>
        </div>

        {/* Barre de progression nette #1769FF */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#9CA3AF]">
            <span>Progression de l&apos;arbre</span>
            <span className="text-white">{pourcentGlobal}%</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#374151]" role="progressbar" aria-valuenow={pourcentGlobal} aria-valuemin={0} aria-valuemax={100}>
            <div
              className="h-full rounded-full bg-[#1769FF] transition-all"
              style={{ width: `${pourcentGlobal}%` }}
            />
          </div>
        </div>
      </div>

      {/* --------------------- 5 branches verticales connectées (scroll X) */}
      <div className="overflow-x-auto pb-6" role="list" aria-label="Branches de l'arbre de compétences">
        <div className="flex gap-6 w-max min-w-full">
          {branches.map((branche, bi) => {
            const terminees = branche.noeuds.filter((n) => n.etat === "terminee").length;
            const pourcent = branche.noeuds.length
              ? Math.round((terminees / branche.noeuds.length) * 100)
              : 0;
            const Icone = ICONES_PARCOURS[branche.cle] ?? IconFlask;
            const meta = PARCOURS_META.find((m) => m.category === branche.cle);
            return (
              <section
                key={branche.cle}
                aria-label={`Branche ${(meta?.numero ?? bi + 1)} — ${branche.cle}`}
                className="min-w-[300px] w-[300px] shrink-0 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#1F2937] shadow-xs p-5"
              >
                {/* En-tête de branche */}
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1769FF]/10 text-[#1769FF]">
                    <Icone size={20} stroke={1.7} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Branche {meta?.numero ?? bi + 1}
                    </p>
                    <h2 className="text-sm font-extrabold leading-tight line-clamp-2" title={branche.cle}>
                      {branche.nomCourt}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${
                      terminees === branche.noeuds.length
                        ? "bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/50"
                        : "bg-[#1769FF]/10 text-[#1769FF] border border-[#1769FF]/50"
                    }`}
                  >
                    {terminees}/{branche.noeuds.length}
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <div
                    className={`h-full rounded-full transition-all ${terminees === branche.noeuds.length ? "bg-[#10B981]" : "bg-[#1769FF]"}`}
                    style={{ width: `${pourcent}%` }}
                  />
                </div>

                {/* Nœuds reliés verticalement par une ligne de connexion centrale */}
                <ol className="mt-5">
                  {branche.noeuds.map((n, i) => {
                    const lesDeuxTerminees = n.terminee && branche.noeuds[i - 1]?.terminee;
                    return (
                      <li key={n.id} className="relative">
                        {i > 0 && (
                          <span
                            aria-hidden="true"
                            className={`absolute -top-3 left-1/2 h-6 w-0.5 -translate-x-1/2 ${
                              lesDeuxTerminees ? "bg-[#10B981]" : "bg-gray-200 dark:bg-gray-700"
                            }`}
                          />
                        )}
                        <CarteNoeud noeud={n} surOuvrir={() => setNoeudOuvert(n)} />
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      </div>

      {/* -------------------------------------------- Tiroir latéral (drawer) */}
      {noeudOuvert && (
        <TiroirNoeud noeud={noeudOuvert} surFermer={() => setNoeudOuvert(null)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Carte nœud
// ---------------------------------------------------------------------------

function CarteNoeud({ noeud, surOuvrir }: { noeud: Etat; surOuvrir: () => void }) {
  const niveau = NIVEAU_FR[noeud.difficulty] ?? NIVEAU_FR.DEBUTANT;
  const terminee = noeud.etat === "terminee";
  const verrouillee = noeud.etat === "verrouillee";
  const demarree = noeud.etat === "demarree";

  return (
    <button
      type="button"
      onClick={surOuvrir}
      aria-label={`Aperçu du lab ${noeud.order} : ${noeud.title}`}
      className={`group w-full rounded-lg p-4 text-left transition-all ${
        terminee
          ? "border-2 border-[#10B981] bg-[#10B981]/5 hover:bg-[#10B981]/10"
          : demarree || noeud.etat === "debloquee"
            ? "border-2 border-[#1769FF] bg-[#1769FF]/5 hover:bg-[#1769FF]/10"
            : "border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 opacity-60 hover:opacity-80"
      } ${verrouillee ? "cursor-not-allowed" : "cursor-pointer"}`}
    >
      {/* Ligne 1 : numéro + badges */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
          Lab {noeud.order}
        </span>
        <span className="flex items-center gap-1.5 min-w-0">
          {noeud.fondateur ? (
            <span className="rounded-full border border-[#10B981]/50 bg-[#10B981]/10 px-2 py-0.5 text-[9px] font-bold text-[#10B981] whitespace-nowrap">
              GRATUIT
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-[#1769FF]/50 bg-[#1769FF]/10 px-2 py-0.5 text-[9px] font-bold text-[#1769FF] whitespace-nowrap">
              <IconCrown size={9} stroke={2} />
              PRO
            </span>
          )}
          <span
            className={`rounded-full border px-2 py-0.5 text-[9px] font-bold whitespace-nowrap ${niveau.classes}`}
          >
            {niveau.label}
          </span>
        </span>
      </div>

      {/* Ligne 2 : icône état + titre */}
      <div className="mt-2.5 flex items-start gap-2.5">
        <span
          className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
            terminee
              ? "border-[#10B981] bg-[#10B981] text-white"
              : noeud.etat === "verrouillee"
                ? "border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500"
                : "border-[#1769FF] bg-[#1769FF] text-white"
          }`}
        >
          {terminee ? (
            <IconCheck size={15} stroke={2.4} />
          ) : noeud.etat === "verrouillee" ? (
            <IconLock size={13} stroke={1.8} />
          ) : (
            <IconFlask size={14} stroke={1.8} />
          )}
        </span>
        <span
          className={`text-xs font-bold leading-snug line-clamp-2 ${
            terminee ? "text-[#10B981]" : noeud.etat === "verrouillee" ? "text-muted-foreground" : "text-foreground"
          }`}
        >
          {noeud.title}
        </span>
      </div>

      {/* Ligne 3 : XP / durée + badge d'état */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-200 dark:border-gray-700 pt-2.5">
        <span className="flex items-center gap-2.5 text-[10px] text-muted-foreground whitespace-nowrap">
          <span className="inline-flex items-center gap-0.5 font-semibold">
            <IconBolt size={10} stroke={1.8} />
            {noeud.xpReward} XP
          </span>
          <span className="inline-flex items-center gap-0.5">
            <IconClock size={10} stroke={1.8} />
            {noeud.estimatedMinutes} min
          </span>
        </span>
        {terminee ? (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#10B981]/10 px-2 py-0.5 text-[10px] font-bold text-[#10B981] whitespace-nowrap">
            <IconCircleCheck size={11} stroke={2} />
            100%
          </span>
        ) : demarree ? (
          <span className="rounded-full bg-[#1769FF]/10 px-2 py-0.5 text-[10px] font-bold text-[#1769FF] whitespace-nowrap">
            Étape {noeud.etape ?? 1}/5
          </span>
        ) : noeud.etat === "debloquee" ? (
          <span className="rounded-full bg-[#1769FF]/10 px-2 py-0.5 text-[10px] font-bold text-[#1769FF] whitespace-nowrap">
            Disponible
          </span>
        ) : (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-gray-200 dark:bg-gray-700 px-2 py-0.5 text-[10px] font-bold text-muted-foreground whitespace-nowrap">
            <IconLock size={9} stroke={2} />
            Verrouillé
          </span>
        )}
      </div>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Tiroir latéral d'aperçu (slide-over)
// ---------------------------------------------------------------------------

function TiroirNoeud({ noeud, surFermer }: { noeud: Etat; surFermer: () => void }) {
  const niveau = NIVEAU_FR[noeud.difficulty] ?? NIVEAU_FR.DEBUTANT;
  const competences = COMPETENCES_PAR_BRANCHE[noeud.category] ?? [];
  const verrouillee = noeud.etat === "verrouillee";

  // Fermeture au clavier (Échap) + blocage du scroll d'arrière-plan.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") surFermer();
    };
    window.addEventListener("keydown", surTouche);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", surTouche);
      document.body.style.overflow = "";
    };
  }, [surFermer]);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Aperçu : ${noeud.title}`}>
      {/* Voile d'arrière-plan */}
      <button
        type="button"
        aria-label="Fermer l'aperçu"
        onClick={surFermer}
        className="absolute inset-0 bg-black/60 transition-opacity"
      />

      {/* Panneau latéral */}
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md overflow-y-auto bg-white dark:bg-[#1F2937] border-l border-gray-200 dark:border-gray-800 shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-[#1F2937] px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground truncate">
            {noeud.category}
          </p>
          <button
            type="button"
            onClick={surFermer}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-gray-200 dark:border-gray-700 text-muted-foreground hover:text-foreground hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <IconX size={16} stroke={1.8} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-gray-200 dark:border-gray-700 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">
                Lab {noeud.order}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${niveau.classes}`}>
                {niveau.label}
              </span>
              {noeud.fondateur ? (
                <span className="rounded-full border border-[#10B981]/50 bg-[#10B981]/10 px-2.5 py-0.5 text-xs font-semibold text-[#10B981] whitespace-nowrap">
                  GRATUIT
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-[#1769FF]/50 bg-[#1769FF]/10 px-2.5 py-0.5 text-xs font-semibold text-[#1769FF] whitespace-nowrap">
                  <IconCrown size={11} stroke={2} />
                  PRO
                </span>
              )}
            </div>
            <h2 className="mt-3 text-lg font-extrabold leading-snug">{noeud.title}</h2>
          </div>

          {/* Résumé complet de la faille */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Résumé du scénario
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">{noeud.summary}</p>
          </div>

          {/* Compétences techniques apprises */}
          {competences.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Compétences techniques apprises
              </p>
              <ul className="space-y-2">
                {competences.map((c) => (
                  <li key={c} className="flex items-start gap-2 text-sm">
                    <IconCheck size={15} stroke={2.2} className="mt-0.5 shrink-0 text-[#1769FF]" />
                    <span className="leading-snug">{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Niveau / durée / XP */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Niveau</p>
              <p className={`mt-1 text-xs font-bold whitespace-nowrap ${niveau.classes.split(" ")[1]}`}>{niveau.label}</p>
            </div>
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Durée</p>
              <p className="mt-1 text-xs font-bold whitespace-nowrap">{noeud.estimatedMinutes} min</p>
            </div>
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">XP</p>
              <p className="mt-1 text-xs font-bold whitespace-nowrap text-[#1769FF]">+{noeud.xpReward} XP</p>
            </div>
          </div>

          {/* Bouton d'action principal */}
          {verrouillee ? (
            <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-4 text-center">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                <IconLock size={15} stroke={1.8} />
                Terminez le lab précédent de la branche pour débloquer ce nœud.
              </p>
            </div>
          ) : (
            <Link
              href={`/dashboard/labs/${noeud.slug}`}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1769FF] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#1254CC] transition-colors"
              onClick={surFermer}
            >
              {noeud.terminee || noeud.etat === "demarree" ? "Reprendre ce laboratoire" : "Démarrer ce laboratoire"}
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
