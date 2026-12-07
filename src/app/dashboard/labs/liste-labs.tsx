"use client";

// Liste des labs de l'Académie — barre de contrôle interactive :
// onglets par Parcours Métiers, recherche instantanée, filtres niveau & statut,
// grille responsive pleine largeur (1 / 2 / 3 colonnes).

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  IconArrowRight,
  IconBolt,
  IconBrain,
  IconBrowser,
  IconCircleCheck,
  IconClock,
  IconCloud,
  IconCrown,
  IconFlask,
  IconKey,
  IconRoute,
  IconSearch,
  IconSql,
  IconX,
} from "@tabler/icons-react";
import { PARCOURS_META, type LeconCatalogue, type Niveau } from "@/lib/catalogue-cours";

// ---------------------------------------------------------------------------
// Données d'entrée (sérialisées depuis le serveur)
// ---------------------------------------------------------------------------

interface ProgresLecon {
  lessonId: string;
  currentStep: number;
  completed: boolean;
  quizScore: number | null;
}

interface Props {
  lecons: LeconCatalogue[];
  progres: ProgresLecon[];
  /** Recherche préremplie (deep-link depuis la topbar Ctrl+K : /dashboard/labs?q=…). */
  rechercheInitiale?: string;
}

// ---------------------------------------------------------------------------
// Constantes d'affichage
// ---------------------------------------------------------------------------

/** Badges de difficulté : couleurs imposées par la charte. */
const NIVEAU_META: Record<Niveau, { label: string; classes: string }> = {
  DEBUTANT: {
    label: "Débutant",
    classes: "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/50",
  },
  INTERMEDIAIRE: {
    label: "Intermédiaire",
    classes: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/50",
  },
  AVANCE: {
    label: "Avancé",
    classes: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/50",
  },
};

/** Icône thématique par Parcours Métiers. */
const ICONES_PARCOURS: Record<string, typeof IconSql> = Object.fromEntries(
  PARCOURS_META.map((p) => [
    p.category,
    [IconSql, IconBrowser, IconKey, IconCloud, IconBrain][p.numero - 1] ?? IconFlask,
  ]),
);

/** Les 6 labs fondateurs — marqués GRATUIT pour un parcours logique. */
const SLUGS_FONDATEURS = new Set([
  "sqli-auth-bypass",
  "xss-reflected-stored",
  "csrf-bank-transfer",
  "idor-access-control",
  "weak-password-hashing",
  "llm-prompt-injection",
]);

type FiltreNiveau = "tous" | Niveau;
type FiltreStatut = "tous" | "a-faire" | "en-cours" | "termines";

const NIVEAUX: { valeur: FiltreNiveau; label: string }[] = [
  { valeur: "tous", label: "Tous" },
  { valeur: "DEBUTANT", label: "Débutant" },
  { valeur: "INTERMEDIAIRE", label: "Intermédiaire" },
  { valeur: "AVANCE", label: "Avancé" },
];

const STATUTS: { valeur: FiltreStatut; label: string }[] = [
  { valeur: "tous", label: "Tous" },
  { valeur: "a-faire", label: "À faire" },
  { valeur: "en-cours", label: "En cours" },
  { valeur: "termines", label: "Terminés" },
];

// ---------------------------------------------------------------------------
// Composant principal
// ---------------------------------------------------------------------------

export default function ListeLabs({ lecons, progres, rechercheInitiale = "" }: Props) {
  const [ongletActif, setOngletActif] = useState<string>("tous");
  const [recherche, setRecherche] = useState(rechercheInitiale);
  const [niveau, setNiveau] = useState<FiltreNiveau>("tous");
  const [statut, setStatut] = useState<FiltreStatut>("tous");

  const progresParLecon = useMemo(() => {
    const map = new Map<string, ProgresLecon>();
    progres.forEach((p) => map.set(p.lessonId, p));
    return map;
  }, [progres]);

  const totalTermine = useMemo(
    () => progres.filter((p) => p.completed).length,
    [progres],
  );

  // Regroupement par Parcours Métiers (ordre du cursus) — les anciennes
  // catégories isolées (XSS, CSRF, Autorisations…) sont réalignées sur les
  // 5 grands parcours via la catégorie du catalogue.
  const sections = useMemo(() => {
    const parCategory = new Map<string, LeconCatalogue[]>();
    lecons.forEach((lecon) => {
      const liste = parCategory.get(lecon.category) ?? [];
      liste.push(lecon);
      parCategory.set(lecon.category, liste);
    });
    const ordonnees = PARCOURS_META.filter((p) => parCategory.has(p.category)).map((p) => ({
      cle: p.category,
      numero: p.numero,
      nomCourt: p.nomCourt,
      lecons: parCategory.get(p.category)!,
    }));
    // Sécurité : catégories hors cursus (ne devrait pas arriver).
    parCategory.forEach((liste, category) => {
      if (!PARCOURS_META.some((p) => p.category === category)) {
        ordonnees.push({
          cle: category,
          numero: ordonnees.length + 1,
          nomCourt: category,
          lecons: liste,
        });
      }
    });
    return ordonnees;
  }, [lecons]);

  const compteParOnglet = useMemo(() => {
    const comptes = new Map<string, number>();
    comptes.set("tous", lecons.length);
    sections.forEach((s) => comptes.set(s.cle, s.lecons.length));
    return comptes;
  }, [lecons.length, sections]);

  // Filtrage : onglet + recherche + niveau + statut.
  const filtreTexte = recherche.trim().toLowerCase();
  const correspondFiltres = useMemo(() => {
    return (lecon: LeconCatalogue) => {
      if (ongletActif !== "tous" && lecon.category !== ongletActif) return false;
      if (niveau !== "tous" && lecon.difficulty !== niveau) return false;
      const p = lecon.id ? progresParLecon.get(lecon.id) : undefined;
      if (statut === "termines" && !p?.completed) return false;
      if (statut === "en-cours" && (!p || p.completed)) return false;
      if (statut === "a-faire" && p) return false;
      if (filtreTexte) {
        const cible = `${lecon.title} ${lecon.summary} ${lecon.slug}`.toLowerCase();
        if (!cible.includes(filtreTexte)) return false;
      }
      return true;
    };
  }, [ongletActif, niveau, statut, filtreTexte, progresParLecon]);

  const sectionsFiltrees = useMemo(
    () =>
      sections
        .map((s) => ({ ...s, leconsVisibles: s.lecons.filter(correspondFiltres) }))
        .filter((s) => s.leconsVisibles.length > 0),
    [sections, correspondFiltres],
  );

  const nbResultats = sectionsFiltrees.reduce((acc, s) => acc + s.leconsVisibles.length, 0);

  const reinitialiserFiltres = () => {
    setRecherche("");
    setNiveau("tous");
    setStatut("tous");
    setOngletActif("tous");
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8">
      {/* ------------------------------------------------ En-tête */}
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Académie — Cours &amp; Labs
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          {lecons.length} labs répartis en {sections.length} Parcours Métiers. Chaque lab suit le
          cycle complet : attaque sur un faux site, analyse sous le capot, correction dans votre
          langage, quiz et fiche mémo. Le tuteur IA Groq vous accompagne à chaque étape.
        </p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted-foreground">
          <IconRoute size={14} stroke={1.8} className="text-primary" />
          Progression globale : {totalTermine}/{lecons.length} labs terminés
        </p>
      </header>

      {/* --------------------------------------- Barre de contrôle */}
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 space-y-4">
        {/* Onglets Parcours Métiers */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Parcours Métiers">
          <BoutonOnglet
            actif={ongletActif === "tous"}
            onClick={() => setOngletActif("tous")}
            label={`Tous les labs (${compteParOnglet.get("tous") ?? 0})`}
          />
          {sections.map((s) => (
            <BoutonOnglet
              key={s.cle}
              actif={ongletActif === s.cle}
              onClick={() => setOngletActif(s.cle)}
              label={`${s.nomCourt} (${compteParOnglet.get(s.cle) ?? 0})`}
            />
          ))}
        </div>

        {/* Recherche + filtres rapides */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <label className="relative flex-1 min-w-56 sm:min-w-64">
            <IconSearch
              size={15}
              stroke={1.8}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <input
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher un lab (SQL, XSS, JWT…)"
              aria-label="Rechercher un lab"
              className="w-full rounded-md border border-border bg-background py-2 pl-9 pr-8 text-sm outline-none focus:border-primary transition-colors placeholder:text-muted-foreground"
            />
            {recherche && (
              <button
                type="button"
                onClick={() => setRecherche("")}
                aria-label="Effacer la recherche"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <IconX size={14} stroke={2} />
              </button>
            )}
          </label>

          <select
            value={niveau}
            onChange={(e) => setNiveau(e.target.value as FiltreNiveau)}
            aria-label="Filtrer par niveau"
            className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary transition-colors cursor-pointer"
          >
            {NIVEAUX.map((n) => (
              <option key={n.valeur} value={n.valeur}>
                Niveau : {n.label}
              </option>
            ))}
          </select>

          <select
            value={statut}
            onChange={(e) => setStatut(e.target.value as FiltreStatut)}
            aria-label="Filtrer par statut"
            className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary transition-colors cursor-pointer"
          >
            {STATUTS.map((s) => (
              <option key={s.valeur} value={s.valeur}>
                Statut : {s.label}
              </option>
            ))}
          </select>

          <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
            {nbResultats} lab{nbResultats > 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* ------------------------------------------- Grilles par parcours */}
      {nbResultats === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center">
          <IconSearch size={28} stroke={1.5} className="mx-auto text-muted-foreground mb-3" />
          <p className="font-bold">Aucun lab ne correspond à votre recherche</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Essayez un autre mot-clé ou réinitialisez les filtres.
          </p>
          <button
            type="button"
            onClick={reinitialiserFiltres}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-[#1254CC] transition-colors"
          >
            <IconX size={14} stroke={2} />
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        sectionsFiltrees.map(({ cle, numero, nomCourt, leconsVisibles }) => {
          const termines = leconsVisibles.filter((l) =>
            l.id ? progresParLecon.get(l.id)?.completed : false,
          ).length;
          const pourcent = leconsVisibles.length
            ? Math.round((termines / leconsVisibles.length) * 100)
            : 0;
          return (
            <section key={cle} aria-labelledby={`parcours-${numero}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2
                  id={`parcours-${numero}`}
                  className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-white">
                    {numero}
                  </span>
                  {nomCourt}
                </h2>
                <span className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                  {termines}/{leconsVisibles.length} complété{termines > 1 ? "s" : ""}
                  <span className="h-1.5 w-24 overflow-hidden rounded-full bg-border">
                    <span
                      className="block h-full bg-primary transition-all"
                      style={{ width: `${pourcent}%` }}
                    />
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {leconsVisibles.map((lecon) => (
                  <CarteLab
                    key={lecon.slug}
                    lecon={lecon}
                    progres={lecon.id ? progresParLecon.get(lecon.id) : undefined}
                  />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sous-composants
// ---------------------------------------------------------------------------

function BoutonOnglet({ actif, onClick, label }: { actif: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={actif}
      onClick={onClick}
      className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
        actif
          ? "bg-primary text-white"
          : "border border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function CarteLab({ lecon, progres }: { lecon: LeconCatalogue; progres?: ProgresLecon }) {
  const Icone = ICONES_PARCOURS[lecon.category] ?? IconFlask;
  const niveauMeta = NIVEAU_META[lecon.difficulty] ?? NIVEAU_META.DEBUTANT;
  const estFondateur = SLUGS_FONDATEURS.has(lecon.slug);

  // Correction du bug « Terminé · 0% » : un quiz parfait (0 faute) ou sans
  // score enregistré affiche 100 %, jamais 0 %.
  const scoreAffiche =
    progres?.quizScore !== null && progres?.quizScore !== undefined && progres.quizScore > 0
      ? progres.quizScore
      : 100;

  return (
    <Link
      href={`/dashboard/labs/${lecon.slug}`}
      className="group flex flex-col justify-between h-full rounded-xl border border-border bg-surface p-5 hover:border-primary hover:shadow-md transition-all"
    >
      {/* Haut : numéro + badges */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          Lab {lecon.order}
        </span>
        <span className="flex items-center gap-1.5">
          {estFondateur ? (
            <span className="inline-flex items-center rounded border border-[#10B981]/50 bg-[#10B981]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#10B981]">
              GRATUIT
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 rounded border border-[#1769FF]/50 bg-[#1769FF]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#1769FF]">
              <IconCrown size={11} stroke={2} />
              PRO
            </span>
          )}
          <span className={`text-xs font-bold px-2 py-0.5 rounded border ${niveauMeta.classes}`}>
            {niveauMeta.label}
          </span>
        </span>
      </div>

      {/* Corps : icône thématique + titre + description */}
      <div className="flex-1">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#1769FF]/10 text-[#1769FF] mb-3">
          <Icone size={20} stroke={1.7} />
        </div>
        <h3 className="text-base font-bold leading-snug line-clamp-2 min-h-[2.75rem] group-hover:text-primary transition-colors">
          {lecon.title}
        </h3>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed line-clamp-3 min-h-[3.9rem]">
          {lecon.summary}
        </p>
      </div>

      {/* Bas : XP / durée + action */}
      <div className="border-t border-border pt-4 mt-4 flex items-center justify-between gap-2">
        <span className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-semibold">
            <IconBolt size={13} stroke={1.8} />
            +{lecon.xpReward} XP
          </span>
          <span className="inline-flex items-center gap-1">
            <IconClock size={13} stroke={1.8} />
            {lecon.estimatedMinutes} min
          </span>
        </span>

        {progres?.completed ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-[#10B981]/50 bg-[#10B981]/10 px-2 py-1 text-xs font-bold text-[#10B981] whitespace-nowrap">
            <IconCircleCheck size={14} stroke={2} />
            Terminé — {scoreAffiche}%
          </span>
        ) : progres ? (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-primary whitespace-nowrap">
            Continuer (Étape {progres.currentStep}/5)
            <IconArrowRight size={14} stroke={2} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-primary whitespace-nowrap">
            Commencer
            <IconArrowRight size={14} stroke={2} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        )}
      </div>
    </Link>
  );
}
