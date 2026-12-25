"use client";

// Bouton Soleil / Lune — bascule entre le Mode Clair (#FFFFFF) et le Mode
// Sombre (#111827) via next-themes. Icônes exclusivement IconSun / IconMoon,
// couleur d'accent #1769FF, zéro dégradé, bordure nette.

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { IconMoon, IconSun } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

interface PropsThemeToggle {
  /** Affiche le texte « Mode Clair » / « Mode Sombre » à côté de l'icône. */
  showLabel?: boolean;
  className?: string;
}

export default function ThemeToggle({ showLabel = false, className }: PropsThemeToggle) {
  const [monte, setMonte] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  // État « mounted » : évite toute erreur d'hydratation SSR (next-themes ne
  // connaît le thème réel qu'après le montage). Le bouton est invisible mais
  // occupe sa place jusqu'à ce que le thème soit résolu. setState est appelé
  // dans un callback rAF (et non synchronement dans l'effet) pour éviter le
  // rendu en cascade signalé par react-hooks/set-state-in-effect.
  useEffect(() => {
    const id = requestAnimationFrame(() => setMonte(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Mode sombre actif → Soleil (passer en clair). Mode clair actif → Lune
  // (passer en sombre). Le thème n'entre en compte qu'APRÈS le montage :
  // le premier rendu client reste identique au HTML serveur (Lune) même si
  // l'inline script de next-themes a déjà résolu le thème avant hydratation —
  // sinon erreur d'hydratation sur aria-label / title / icône.
  const sombreActif = monte && resolvedTheme === "dark";

  const basculer = () => {
    setTheme(sombreActif ? "light" : "dark");
  };

  const libelle = sombreActif ? "Passer en mode clair" : "Passer en mode sombre";

  return (
    <button
      type="button"
      onClick={basculer}
      aria-label={libelle}
      title={libelle}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-[#1769FF]",
        !monte && "invisible",
        className,
      )}
    >
      {sombreActif ? (
        <IconSun size={18} stroke={1.8} className="shrink-0 text-[#1769FF]" aria-hidden="true" />
      ) : (
        <IconMoon size={18} stroke={1.8} className="shrink-0 text-[#1769FF]" aria-hidden="true" />
      )}
      {showLabel && <span className="truncate">{sombreActif ? "Mode Clair" : "Mode Sombre"}</span>}
    </button>
  );
}
