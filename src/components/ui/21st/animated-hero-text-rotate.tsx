"use client";

// ============================================================
// AnimatedHeroTextRotate — inspiré de « Text Rotate » (@danielpetho)
// et « Animated Hero » du catalogue communautaire 21st.dev.
//
// Titre Hero compact (aucun espace vide au-dessus) : les termes
// techniques tournent en boucle via Framer Motion (AnimatePresence,
// mode popLayout) et sont encadrés d'une bordure #1769FF sur aplat
// translucide — zéro dégradé, zéro néon flou.
//
// Accessibilité : liste complète restituée en sr-only, rotation
// désactivée si prefers-reduced-motion.
// ============================================================

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/** Termes techniques par défaut — encadrés en #1769FF. */
export const TERMES_TECHNIQUES = [
  "Injections SQL",
  "Failles XSS",
  "Attaque SSRF",
  "Prompt Injection",
  "Failles JWT",
] as const;

interface AnimatedHeroTextRotateProps {
  termes?: readonly string[];
  /** Durée d'affichage d'un terme avant rotation (ms). */
  intervalleMs?: number;
  className?: string;
}

export default function AnimatedHeroTextRotate({
  termes = TERMES_TECHNIQUES,
  intervalleMs = 2600,
  className,
}: AnimatedHeroTextRotateProps) {
  const [index, setIndex] = useState(0);
  const mouvementReduit = useReducedMotion();

  useEffect(() => {
    if (termes.length <= 1 || mouvementReduit) return;
    const horloge = window.setInterval(
      () => setIndex((i) => (i + 1) % termes.length),
      intervalleMs,
    );
    return () => window.clearInterval(horloge);
  }, [termes, intervalleMs, mouvementReduit]);

  return (
    <span className={className}>
      {/* Restitution complète pour les lecteurs d'écran : le terme animé
          est décoratif (aria-hidden) pour éviter une annonce en boucle. */}
      <span className="sr-only">
        {termes.map((t) => `« ${t} »`).join(", ")}
      </span>
      <span
        aria-hidden="true"
        className="inline-flex items-center overflow-visible align-baseline"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={termes[index]}
            initial={mouvementReduit ? false : { y: "110%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={mouvementReduit ? undefined : { y: "-110%", opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center whitespace-nowrap rounded-md border-2 border-[#1769FF] bg-[#1769FF]/10 px-3 py-0.5 mx-1.5 text-[#1769FF]"
          >
            {termes[index]}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}
