"use client";

// « Copier le badge Markdown GitHub » — génère le snippet d'insigne
// (shields.io, aplats aux couleurs FailleLab) et le copie dans le presse-papiers.

import { useState } from "react";
import { IconCopy, IconCircleCheck } from "@tabler/icons-react";

export default function BoutonBadgeMarkdown({
  identifiant,
  rang,
  xp,
}: {
  identifiant: string;
  rang: string;
  xp: number;
}) {
  const [copie, setCopie] = useState(false);

  const snippet = [
    `[![FailleLab — ${rang}](https://img.shields.io/badge/FailleLab-${encodeURIComponent(rang)}-1769FF?style=flat&labelColor=111827)](https://faillelab.fr/u/${identifiant})`,
    `[![FailleLab — ${xp} XP](https://img.shields.io/badge/XP-${xp}-10B981?style=flat&labelColor=111827)](https://faillelab.fr/u/${identifiant})`,
  ].join("\n");

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopie(true);
      setTimeout(() => setCopie(false), 2500);
    } catch {
      // Presse-papiers indisponible : le snippet reste affiché pour copie manuelle.
      window.prompt("Copiez ce badge Markdown :", snippet);
    }
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={copier}
        className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
      >
        {copie ? (
          <>
            <IconCircleCheck size={16} stroke={1.8} />
            Copié dans le presse-papiers !
          </>
        ) : (
          <>
            <IconCopy size={16} stroke={1.8} />
            Copier le badge Markdown GitHub
          </>
        )}
      </button>
      <pre className="text-[11px] font-mono bg-background border border-border rounded-md p-3 overflow-x-auto text-muted-foreground select-all">
        {snippet}
      </pre>
    </div>
  );
}
