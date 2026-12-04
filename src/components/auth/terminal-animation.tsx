"use client";

// Terminal stylisé montrant une attaque bloquée en temps réel (boucle animée).

import { useEffect, useRef, useState } from "react";
import { IconTerminal2 } from "@tabler/icons-react";

type Ligne = { texte: string; ton: "neutre" | "attaque" | "succes" | "info" };

const SCENARIO: Ligne[] = [
  { texte: "faillelab-sentinel --mode surveillance", ton: "neutre" },
  { texte: "Connexion depuis 198.51.100.42 (simulation)…", ton: "info" },
  { texte: "POST /api/auth  payload=\"' OR '1'='1\"", ton: "attaque" },
  { texte: "REQUÊTE PRÉPARÉE DÉTECTÉE → analyse du payload…", ton: "info" },
  { texte: "ATTAQUE BLOQUÉE : valeur traitée comme donnée ✓", ton: "succes" },
  { texte: "Registre de sécurité mis à jour (incident #2041)", ton: "neutre" },
  { texte: "Aucune session ouverte. Le code a tenu.", ton: "succes" },
  { texte: "", ton: "neutre" },
];

const CLASSES_TON: Record<Ligne["ton"], string> = {
  neutre: "text-[#9CA3AF]",
  info: "text-[#93C5FD]",
  attaque: "text-[#FCA5A5]",
  succes: "text-[#6EE7B7]",
};

export default function TerminalAnimation() {
  const [lignes, setLignes] = useState<Ligne[]>([SCENARIO[0]]);
  const indexRef = useRef(1);
  const conteneurRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const i = indexRef.current;
      setLignes((prev) => {
        const suivant = SCENARIO[i % SCENARIO.length];
        const maj = [...prev, suivant];
        return maj.length > SCENARIO.length + 1 ? [suivant] : maj;
      });
      indexRef.current += 1;
    }, 850);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    conteneurRef.current?.scrollTo({ top: conteneurRef.current.scrollHeight });
  }, [lignes]);

  return (
    <div className="rounded-lg border border-[#374151] overflow-hidden bg-[#0B1220]">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#374151] bg-[#1F2937]">
        <IconTerminal2 size={15} stroke={1.8} className="text-[#1769FF]" />
        <span className="text-xs font-semibold text-[#9CA3AF] font-mono">sentinel@faillelab — défense en direct</span>
        <span className="ml-auto flex items-center gap-1.5 text-[10px] font-bold text-[#6EE7B7]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" aria-hidden="true" />
          ACTIF
        </span>
      </div>
      <div ref={conteneurRef} className="p-4 font-mono text-xs leading-relaxed h-48 overflow-hidden" aria-hidden="true">
        {lignes.map((ligne, idx) => (
          <p key={idx} className={CLASSES_TON[ligne.ton]}>
            {ligne.texte || "\u00A0"}
          </p>
        ))}
        <p className="text-[#1769FF] animate-pulse">▍</p>
      </div>
    </div>
  );
}
