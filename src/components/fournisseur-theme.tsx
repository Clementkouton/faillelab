"use client";

// Gestionnaire de thème Clair (#FFFFFF) / Sombre (#111827) — sans dépendance.
// Lit l'état réel (classe CSS posée par le script inline du layout) via
// useSyncExternalStore : aucun décalage d'hydratation ni cascade de rendus.

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";

type Theme = "clair" | "sombre";

interface ContexteTheme {
  theme: Theme;
  basculer: () => void;
}

const Contexte = createContext<ContexteTheme>({ theme: "sombre", basculer: () => {} });

export function useTheme(): ContexteTheme {
  return useContext(Contexte);
}

const NOM_evenement = "faillelab-theme";

function souscrire(notifier: () => void): () => void {
  window.addEventListener(NOM_evenement, notifier);
  window.addEventListener("storage", notifier);
  return () => {
    window.removeEventListener(NOM_evenement, notifier);
    window.removeEventListener("storage", notifier);
  };
}

function lireTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "sombre" : "clair";
}

function ecrireTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "sombre");
  try {
    localStorage.setItem("faillelab-theme", theme);
  } catch {
    // Stockage indisponible : le thème reste appliqué pour la session.
  }
  window.dispatchEvent(new Event(NOM_evenement));
}

export default function FournisseurTheme({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(souscrire, lireTheme, () => "sombre" as Theme);

  const basculer = useCallback(() => {
    ecrireTheme(lireTheme() === "sombre" ? "clair" : "sombre");
  }, []);

  return <Contexte.Provider value={{ theme, basculer }}>{children}</Contexte.Provider>;
}
