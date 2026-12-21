"use client";

// Bouton d'impression du certificat — ouvre le dialogue d'impression du
// navigateur (le CSS @media print masque la navigation et garde la carte).
import { IconPrinter } from "@tabler/icons-react";

export default function BoutonImprimer() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
    >
      <IconPrinter size={16} stroke={1.8} />
      Imprimer / Enregistrer en PDF
    </button>
  );
}
