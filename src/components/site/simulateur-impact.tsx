"use client";

// Simulateur d'impact AppSec — « Calculez votre montée en compétence ».
// Deux curseurs (taille de l'équipe, temps hebdomadaire) et trois indicateurs
// recalculés en direct. Modèle d'estimation transparent affiché sous les
// résultats : aucune promesse magique, des hypothèses lisibles.

import { useMemo, useState } from "react";
import {
  IconBug,
  IconClockHour4,
  IconTrophy,
  IconUsers,
  IconInfoCircle,
} from "@tabler/icons-react";

// Hypothèses du modèle (affichées à l'utilisateur) :
const SEMAINES_TRAVAILLEES = 46; // semaines ouvrées par an
const VULN_PAR_HEURE = 0.04;    // ≈ 1 vulnérabilité critique évitée / 25 h d'entraînement actif / dev
const HEURES_PARCOURS = 6;      // durée du parcours fondamental (6 labs + quiz)

function formatterDuree(minutes: number): string {
  const heures = Math.floor(minutes / 60);
  const reste = minutes % 60;
  if (heures === 0) return `${reste} min`;
  if (reste === 0) return `${heures} h`;
  return `${heures} h ${reste.toString().padStart(2, "0")}`;
}

export default function SimulateurImpact() {
  const [equipe, setEquipe] = useState(8);
  const [minutes, setMinutes] = useState(60);

  const resultats = useMemo(() => {
    const heuresSemaine = minutes / 60;
    const heuresCollectives = Math.round(equipe * heuresSemaine * SEMAINES_TRAVAILLEES);
    const vulnsEvitees = Math.max(1, Math.round(equipe * heuresSemaine * SEMAINES_TRAVAILLEES * VULN_PAR_HEURE));
    const semainesCertif = Math.max(1, Math.ceil(HEURES_PARCOURS / heuresSemaine));
    return { heuresCollectives, vulnsEvitees, semainesCertif };
  }, [equipe, minutes]);

  return (
    <div className="rounded-xl border border-border bg-background p-6 sm:p-8">
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Curseurs */}
        <div className="space-y-8">
          <div>
            <div className="flex items-center justify-between mb-3">
              <label htmlFor="curseur-equipe" className="flex items-center gap-2 text-sm font-semibold">
                <IconUsers size={18} stroke={1.8} className="text-primary" />
                Taille de l&apos;équipe
              </label>
              <output className="text-sm font-bold text-primary tabular-nums" aria-live="polite">
                {equipe} {equipe > 1 ? "devs" : "dev"}
              </output>
            </div>
            <input
              id="curseur-equipe"
              type="range"
              min={1}
              max={50}
              step={1}
              value={equipe}
              onChange={(e) => setEquipe(Number(e.target.value))}
              className="w-full h-2 cursor-pointer appearance-none rounded-md bg-surface border border-border accent-[#1769FF]"
              aria-valuetext={`${equipe} développeurs`}
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
              <span>1 dev</span>
              <span>50 devs</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label htmlFor="curseur-temps" className="flex items-center gap-2 text-sm font-semibold">
                <IconClockHour4 size={18} stroke={1.8} className="text-primary" />
                Temps par semaine
              </label>
              <output className="text-sm font-bold text-primary tabular-nums" aria-live="polite">
                {formatterDuree(minutes)}
              </output>
            </div>
            <input
              id="curseur-temps"
              type="range"
              min={15}
              max={180}
              step={15}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="w-full h-2 cursor-pointer appearance-none rounded-md bg-surface border border-border accent-[#1769FF]"
              aria-valuetext={formatterDuree(minutes)}
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
              <span>15 min</span>
              <span>3 h</span>
            </div>
          </div>

          <details className="text-xs text-muted-foreground leading-relaxed">
            <summary className="inline-flex items-center gap-1.5 cursor-pointer font-semibold hover:text-foreground transition-colors">
              <IconInfoCircle size={14} stroke={1.8} />
              Hypothèses du modèle d&apos;estimation
            </summary>
            <p className="mt-2 pl-1 border-l-2 border-primary/40 pl-3">
              46 semaines travaillées par an ; ≈ 1 vulnérabilité critique évitée toutes les 25 heures
              d&apos;entraînement actif par développeur ; parcours fondamental ≈ {HEURES_PARCOURS} h
              (6 labs attaque / analyse / défense + quiz). Modèle pédagogique conservateur — les
              gains réels dépendent du contexte de votre équipe.
            </p>
          </details>
        </div>

        {/* Résultats */}
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 content-start">
          <div className="rounded-lg border border-primary/40 bg-primary/5 p-5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <IconBug size={15} stroke={1.8} className="text-danger" />
              Vulnérabilités critiques évitées
            </p>
            <p className="mt-2 text-3xl font-extrabold text-primary tabular-nums" aria-live="polite">
              ≈ {resultats.vulnsEvitees}
              <span className="text-sm font-semibold text-muted-foreground"> / an</span>
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <IconClockHour4 size={15} stroke={1.8} className="text-primary" />
              Entraînement collectif
            </p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums">
              ≈ {resultats.heuresCollectives}
              <span className="text-sm font-semibold text-muted-foreground"> h / an</span>
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <IconTrophy size={15} stroke={1.8} className="text-[#F59E0B]" />
              Parcours fondamental (1 dev)
            </p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums" aria-live="polite">
              ≈ {resultats.semainesCertif}
              <span className="text-sm font-semibold text-muted-foreground">
                {" "}
                {resultats.semainesCertif > 1 ? "semaines" : "semaine"}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
