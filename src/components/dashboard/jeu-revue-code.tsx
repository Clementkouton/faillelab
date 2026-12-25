"use client";

// Mode Revue de Code : jeu réflexe chronométré — trouvez la ligne vulnérable.
// Les défis proviennent de /api/revue-de-code (seed : 5 défis).

import { useCallback, useEffect, useRef, useState } from "react";
import HlCode from "@/components/code/hl-code";
import {
  IconGauge,
  IconClock,
  IconBolt,
  IconCircleCheck,
  IconCircleX,
  IconArrowRight,
  IconTrophy,
  IconLoader2,
  IconRefresh,
} from "@tabler/icons-react";

interface Defi {
  id: string;
  title: string;
  language: string;
  code: string;
  difficulty: string;
  xpReward: number;
  nombreDeLignes: number;
}

interface Resultat {
  correct: boolean;
  ligneVulnerable: number;
  explanation: string;
  xpGagne: number;
}

export default function JeuRevueCode() {
  const [defis, setDefis] = useState<Defi[]>([]);
  const [index, setIndex] = useState(0);
  const [charge, setCharge] = useState(true);
  const [selection, setSelection] = useState<number | null>(null);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [temps, setTemps] = useState(0);
  const [pointsTotaux, setPointsTotaux] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const minuteurRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const debutRef = useRef(0);

  const charger = useCallback(async () => {
    setCharge(true);
    try {
      const reponse = await fetch("/api/revue-de-code");
      const donnees = await reponse.json();
      setDefis(donnees.defis ?? []);
    } catch {
      setDefis([]);
    } finally {
      setCharge(false);
    }
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  useEffect(() => {
    if (!enCours || resultat) return;
    minuteurRef.current = setInterval(() => {
      setTemps(Math.floor((Date.now() - debutRef.current) / 1000));
    }, 500);
    return () => {
      if (minuteurRef.current) clearInterval(minuteurRef.current);
    };
  }, [enCours, resultat, index]);

  const defi = defis[index];

  const commencer = () => {
    setSelection(null);
    setResultat(null);
    setTemps(0);
    debutRef.current = Date.now();
    setEnCours(true);
  };

  const cliquerLigne = async (ligne: number) => {
    if (!enCours || resultat || !defi) return;
    setSelection(ligne);
    const duree = Math.floor((Date.now() - debutRef.current) / 1000);
    try {
      const reponse = await fetch("/api/revue-de-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defiId: defi.id, ligne, duree }),
      });
      const donnees = (await reponse.json()) as Resultat;
      setResultat(donnees);
      setPointsTotaux((p) => p + (donnees.correct ? donnees.xpGagne : 0));
    } catch {
      setResultat(null);
    }
  };

  const suivant = () => {
    if (index + 1 < defis.length) {
      setIndex((i) => i + 1);
      commencer();
    } else {
      setEnCours(false);
      setIndex(0);
      commencer();
    }
  };

  if (charge) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
        <IconLoader2 size={18} className="animate-spin" />
        Chargement des défis…
      </p>
    );
  }

  if (!defi) {
    return (
      <p className="text-sm text-muted-foreground py-12 text-center">
        Aucun défi disponible : lancez <code className="font-mono text-primary">npx prisma db seed</code> pour
        installer les 5 défis pré-remplis.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {/* Tableau de score */}
      <div className="grid grid-cols-3 gap-3 max-w-md">
        <div className="rounded-lg border border-border bg-surface p-3.5 text-center">
          <p className="text-[11px] text-muted-foreground">Défi</p>
          <p className="font-extrabold text-lg">{index + 1}/{defis.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-3.5 text-center">
          <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
            <IconClock size={12} stroke={1.8} />
            Temps
          </p>
          <p className={`font-extrabold text-lg tabular-nums ${temps > 45 ? "text-danger" : ""}`}>{temps}s</p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-3.5 text-center">
          <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
            <IconBolt size={12} stroke={1.8} />
            XP gagnés
          </p>
          <p className="font-extrabold text-lg text-success">+{pointsTotaux}</p>
        </div>
      </div>

      {/* En-tête du défi */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold flex items-center gap-2">
            <IconGauge size={19} stroke={1.7} className="text-primary" />
            {defi.title}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Fichier <span className="font-mono">{defi.language}</span> · {defi.nombreDeLignes} lignes ·
            <span className="font-semibold text-success"> +{defi.xpReward} XP</span> (+40 % bonus si &lt; 20 s)
          </p>
        </div>
        {!enCours && (
          <button
            type="button"
            onClick={commencer}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-4 py-2.5 rounded-md text-sm transition-colors"
          >
            <IconRefresh size={15} stroke={1.8} />
            {resultat ? "Défi suivant" : "Lancer le chrono"}
          </button>
        )}
      </div>

      {/* Consigne */}
      {enCours && !resultat && (
        <p className="text-sm font-medium text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/40 rounded-md px-4 py-3">
          Cliquez sur le numéro de la ligne contenant la faille de sécurité. Chrono en cours…
        </p>
      )}

      {/* Code cliquable */}
      <HlCode
        code={defi.code}
        langage={defi.language}
        numerosDeLigne
        ligneCliquable={enCours && !resultat ? selection : null}
        surClicLigne={enCours && !resultat ? cliquerLigne : undefined}
        lignesSurlignees={
          resultat
            ? [{ ligne: resultat.ligneVulnerable, type: resultat.correct ? ("succes" as const) : ("vulnere" as const) }]
            : undefined
        }
      />

      {/* Résultat */}
      {resultat && (
        <div
          className={`rounded-lg border p-5 ${
            resultat.correct ? "border-success bg-success/10" : "border-danger bg-danger/10"
          }`}
        >
          <p className={`flex items-center gap-2 font-extrabold mb-1.5 ${resultat.correct ? "text-success" : "text-danger"}`}>
            {resultat.correct ? <IconCircleCheck size={20} stroke={1.8} /> : <IconCircleX size={20} stroke={1.8} />}
            {resultat.correct
              ? `Trouvé en ${temps}s — ligne ${resultat.ligneVulnerable} ! +${resultat.xpGagne} XP`
              : `Raté — la faille est à la ligne ${resultat.ligneVulnerable}.`}
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">{resultat.explanation}</p>
          <button
            type="button"
            onClick={suivant}
            className="mt-4 inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-4 py-2.5 rounded-md text-sm transition-colors"
          >
            {index + 1 < defis.length ? "Défi suivant" : "Recommencer la série"}
            <IconArrowRight size={15} stroke={2} />
          </button>
        </div>
      )}

      {/* Aperçu des règles */}
      <div className="rounded-lg border border-border bg-surface p-5 text-sm text-muted-foreground leading-relaxed">
        <h3 className="flex items-center gap-2 font-bold text-foreground mb-2">
          <IconTrophy size={16} stroke={1.8} className="text-[#F59E0B]" />
          Règles du jeu
        </h3>
        <ul className="list-disc pl-5 space-y-1">
          <li>Chaque fichier de 25 à 40 lignes contient exactement une faille de sécurité.</li>
          <li>Cliquez sur son numéro de ligne : une réponse rapide rapporte un bonus d&apos;XP.</li>
          <li>Après chaque réponse, l&apos;explication complète est révélée ligne concernée surlignée.</li>
        </ul>
      </div>
    </div>
  );
}
