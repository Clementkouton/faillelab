"use client";

// Arbre de compétences FailleLab : 5 branches (Parcours Métiers), 31 nœuds
// débloqués progressivement — un nœud s'ouvre quand le précédent de sa branche
// est complété. Chaque nœud mène au lab correspondant.

import Link from "next/link";
import { useMemo } from "react";
import {
  IconCircleCheck,
  IconFlask,
  IconLock,
  IconBolt,
  IconClock,
  IconCrown,
} from "@tabler/icons-react";

export interface NoeudLecon {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  xpReward: number;
  estimatedMinutes: number;
  order: number;
  terminee: boolean;
  demarree: boolean;
  quizScore: number | null;
  fondateur: boolean;
}

interface NoeudCalcule extends NoeudLecon {
  etat: "terminee" | "demarree" | "debloquee" | "verrouillee";
}

const COULEUR_DIFFICULTE: Record<string, string> = {
  DEBUTANT: "text-success",
  INTERMEDIAIRE: "text-[#F59E0B]",
  AVANCE: "text-danger",
};

export default function ArbreCompetences({ noeuds }: { noeuds: NoeudLecon[] }) {
  // Regroupement par parcours dans l'ordre du cursus (les nœuds arrivent triés par `order`).
  const branches = useMemo(() => {
    const parcours: { nom: string; noeuds: NoeudCalcule[] }[] = [];
    noeuds.forEach((n) => {
      let branche = parcours.find((p) => p.nom === n.category);
      if (!branche) {
        branche = { nom: n.category, noeuds: [] };
        parcours.push(branche);
      }
      branche.noeuds.push({ ...n, etat: "debloquee" });
    });

    // Déblocage progressif : le nœud i d'une branche s'ouvre quand le nœud i-1 est terminé.
    parcours.forEach((branche) => {
      branche.noeuds.forEach((n, i) => {
        if (n.terminee) {
          n.etat = "terminee";
        } else if (n.demarree) {
          n.etat = "demarree";
        } else {
          const precedente = i === 0 ? null : branche.noeuds[i - 1];
          n.etat = !precedente || precedente.terminee ? "debloquee" : "verrouillee";
        }
      });
    });

    return parcours;
  }, [noeuds]);

  const totalTermine = noeuds.filter((n) => n.terminee).length;
  const xpAcquise = noeuds.filter((n) => n.terminee).reduce((s, n) => s + n.xpReward, 0);
  const xpTotale = noeuds.reduce((s, n) => s + n.xpReward, 0);

  return (
    <div className="space-y-8">
      {/* En-tête de progression */}
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold">
              {totalTermine}/{noeuds.length} nœuds complétés
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {xpAcquise} XP acquises sur {xpTotale} XP disponibles — terminez un lab pour
              débloquer le suivant dans sa branche.
            </p>
          </div>
          <div className="h-2.5 w-48 overflow-hidden rounded-full bg-border">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${noeuds.length ? Math.round((totalTermine / noeuds.length) * 100) : 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Les 5 branches de l'arbre */}
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-5">
        {branches.map((branche, bi) => {
          const terminees = branche.noeuds.filter((n) => n.etat === "terminee").length;
          return (
            <section
              key={branche.nom}
              className="rounded-xl border border-border bg-surface p-4"
              aria-label={`Branche ${bi + 1} — ${branche.nom}`}
            >
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">
                    {bi + 1}
                  </span>
                  <h2 className="text-sm font-bold leading-tight">{branche.nom}</h2>
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    terminees === branche.noeuds.length ? "text-success" : "text-muted-foreground"
                  }`}
                >
                  {terminees}/{branche.noeuds.length}
                </span>
              </div>

              <ol className="relative">
                {branche.noeuds.map((n, i) => {
                  const corps = (
                    <>
                      <span
                        className={`relative z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                          n.etat === "terminee"
                            ? "border-success bg-success text-white"
                            : n.etat === "demarree"
                              ? "border-primary bg-primary text-white"
                              : n.etat === "debloquee"
                                ? "border-primary bg-surface text-primary"
                                : "border-border bg-border/50 text-muted-foreground"
                        }`}
                      >
                        {n.etat === "terminee" ? (
                          <IconCircleCheck size={20} stroke={1.8} />
                        ) : n.etat === "verrouillee" ? (
                          <IconLock size={16} stroke={1.8} />
                        ) : (
                          <IconFlask size={18} stroke={1.8} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            Lab {n.order}
                          </span>
                          {!n.fondateur && (
                            <span className="inline-flex items-center gap-0.5 rounded border border-[#1769FF]/50 bg-[#1769FF]/10 px-1 py-px text-[9px] font-bold text-[#1769FF]">
                              <IconCrown size={9} stroke={2} />
                              PRO
                            </span>
                          )}
                          <span className={`text-[10px] font-bold ${COULEUR_DIFFICULTE[n.difficulty] ?? ""}`}>
                            {n.difficulty.toLowerCase()}
                          </span>
                        </span>
                        <span
                          className={`mt-0.5 block text-xs font-semibold leading-snug ${
                            n.etat === "terminee"
                              ? "text-success"
                              : n.etat === "verrouillee"
                                ? "text-muted-foreground/50"
                                : "text-foreground"
                          }`}
                        >
                          {n.title}
                        </span>
                        <span className="mt-1 flex items-center gap-2.5 text-[10px] text-muted-foreground">
                          <span className="inline-flex items-center gap-0.5">
                            <IconBolt size={10} stroke={1.8} />
                            {n.xpReward} XP
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <IconClock size={10} stroke={1.8} />
                            {n.estimatedMinutes} min
                          </span>
                          {n.etat === "terminee" && n.quizScore !== null && (
                            <span className="font-bold text-success">{n.quizScore}%</span>
                          )}
                          {n.etat === "verrouillee" && <span>à débloquer</span>}
                        </span>
                      </span>
                    </>
                  );

                  const bloque = n.etat === "verrouillee";
                  return (
                    <li key={n.id} className="relative">
                      {/* Ligne de connexion verticale entre les nœuds de la branche */}
                      {i > 0 && (
                        <span
                          aria-hidden="true"
                          className={`absolute -top-2 left-[19px] h-4 w-0.5 ${
                            branche.noeuds[i - 1].terminee ? "bg-success/60" : "bg-border"
                          }`}
                        />
                      )}
                      {bloque ? (
                        <div
                          className="flex items-start gap-3 rounded-lg border border-transparent px-2 py-2 opacity-60"
                          title="Terminez le lab précédent pour débloquer ce nœud"
                        >
                          {corps}
                        </div>
                      ) : (
                        <Link
                          href={`/dashboard/labs/${n.slug}`}
                          className="flex items-start gap-3 rounded-lg border border-transparent px-2 py-2 hover:border-primary/40 hover:bg-background transition-colors"
                        >
                          {corps}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
