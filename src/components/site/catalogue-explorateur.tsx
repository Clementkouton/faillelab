"use client";

// Explorateur du catalogue : recherche instantanée + filtres difficulté et
// catégorie. Totalement client — aucun aller-retour réseau pendant le filtrage.

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORIES_CATALOGUE,
  ETIQUETTES_DIFFICULTE,
  COULEURS_DIFFICULTE,
  type ModuleCatalogue,
  type Niveau,
} from "@/components/site/donnees-catalogue";
import {
  IconSearch,
  IconArrowRight,
  IconSchool,
  IconCertificate,
  IconShieldHalf,
  IconBulb,
  IconLock,
  IconX,
} from "@tabler/icons-react";

const NIVEAUX: (Niveau | "TOUS")[] = ["TOUS", "DEBUTANT", "INTERMEDIAIRE", "AVANCE"];

export default function CatalogueExplorateur({ modules }: { modules: ModuleCatalogue[] }) {
  const [recherche, setRecherche] = useState("");
  const [niveau, setNiveau] = useState<Niveau | "TOUS">("TOUS");
  const [categorie, setCategorie] = useState<string>("Tous");

  const resultats = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return modules.filter((m) => {
      if (niveau !== "TOUS" && m.difficulte !== niveau) return false;
      if (categorie !== "Tous" && m.categorie !== categorie) return false;
      if (q) {
        const paille = `${m.titre} ${m.resume} ${m.categorie} ${m.competences.join(" ")}`.toLowerCase();
        if (!paille.includes(q)) return false;
      }
      return true;
    });
  }, [modules, recherche, niveau, categorie]);

  const filtresActifs = recherche !== "" || niveau !== "TOUS" || categorie !== "Tous";

  const reinitialiser = () => {
    setRecherche("");
    setNiveau("TOUS");
    setCategorie("Tous");
  };

  return (
    <div>
      {/* Barre de recherche + filtres */}
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 mb-8">
        <div className="relative">
          <IconSearch size={18} stroke={1.8} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher un lab, une technique, une compétence…"
            aria-label="Rechercher dans le catalogue"
            className="w-full bg-background border border-border rounded-md pl-10 pr-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mr-1">
            Difficulté
          </span>
          {NIVEAUX.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNiveau(n)}
              aria-pressed={niveau === n}
              className={`text-xs font-semibold px-3 py-1.5 rounded-md border transition-colors ${
                niveau === n
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground hover:border-primary/50"
              }`}
            >
              {n === "TOUS" ? "Tous" : ETIQUETTES_DIFFICULTE[n]}
            </button>
          ))}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mr-1">
            Catégorie
          </span>
          {CATEGORIES_CATALOGUE.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategorie(c)}
              aria-pressed={categorie === c}
              className={`text-xs font-semibold px-3 py-1.5 rounded-md border transition-colors ${
                categorie === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground hover:border-primary/50"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Compteur + reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          <strong className="text-foreground">{resultats.length}</strong>{" "}
          {resultats.length > 1 ? "modules affichés" : "module affiché"} sur {modules.length}
        </p>
        {filtresActifs && (
          <button
            type="button"
            onClick={reinitialiser}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <IconX size={15} stroke={2} />
            Réinitialiser les filtres
          </button>
        )}
      </div>

      {/* Grille */}
      {resultats.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-10 text-center">
          <p className="font-bold">Aucun module ne correspond à votre recherche.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Essayez un autre mot-clé, ou réinitialisez les filtres pour revoir les {modules.length} modules.
          </p>
          <button
            type="button"
            onClick={reinitialiser}
            className="mt-5 inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-5 py-2.5 rounded-md transition-colors"
          >
            Voir tout le catalogue
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resultats.map((m) => (
            <article
              key={m.slug}
              className="flex flex-col rounded-lg border border-border bg-surface p-5 hover:border-primary transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {m.categorie}
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded border ${COULEURS_DIFFICULTE[m.difficulte]}`}>
                  {ETIQUETTES_DIFFICULTE[m.difficulte]}
                </span>
              </div>

              <h2 className="font-bold leading-snug">{m.titre}</h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{m.resume}</p>

              <div className="mt-4 space-y-3 text-sm">
                <p className="flex items-start gap-2 text-muted-foreground leading-relaxed">
                  <IconSchool size={16} stroke={1.8} className="text-primary shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-foreground text-xs uppercase tracking-wide">Prérequis :</strong>{" "}
                    {m.prerequis}
                  </span>
                </p>
                <div className="flex items-start gap-2">
                  <IconCertificate size={16} stroke={1.8} className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-foreground text-xs uppercase tracking-wide font-semibold mb-1">
                      Compétences visées
                    </p>
                    <ul className="space-y-1 text-xs text-muted-foreground leading-relaxed">
                      {m.competences.map((c) => (
                        <li key={c} className="flex items-start gap-1.5">
                          <span className="text-success font-bold shrink-0" aria-hidden="true">✓</span>
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border flex items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <IconShieldHalf size={14} stroke={1.8} />
                  +{m.xp} XP
                </span>
                <span className="inline-flex items-center gap-1">
                  <IconBulb size={14} stroke={1.8} />
                  {m.minutes} min
                </span>
                {!m.disponible && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F59E0B]">
                    <IconLock size={13} stroke={1.8} />
                    Parcours membre
                  </span>
                )}
              </div>

              {m.disponible ? (
                <Link
                  href={`/dashboard/labs/${m.slug}`}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
                >
                  Lancer le lab
                  <IconArrowRight size={15} stroke={2} />
                </Link>
              ) : (
                <Link
                  href="/inscription"
                  className="mt-4 inline-flex items-center justify-center gap-1.5 border border-primary text-primary hover:bg-primary/10 text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
                >
                  Débloquer avec un compte
                  <IconArrowRight size={15} stroke={2} />
                </Link>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
