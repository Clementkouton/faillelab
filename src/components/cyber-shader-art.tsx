"use client";

// CyberShaderArt — décor géométrique animé de la charte FailleLab (style
// Sounder : grille technique balayée par une onde diagonale).
//
// Contraintes de la charte, respectées strictement :
//   • uniquement 3 couleurs plates : #1769FF, #111827, #FFFFFF ;
//   • zéro dégradé, zéro flou, zéro ombre portée ;
//   • animation suspendue si l'utilisateur préfère un mouvement réduit
//     (prefers-reduced-motion) ou si le décor sort de la fenêtre ;
//   • rendu déterministe (graine fixe) : aucune différence serveur/client.

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

type Variante = "hero" | "carte" | "cta";

// CONTRAT DE POSITIONNEMENT : la classe de base contient `relative` uniquement
// comme valeur par défaut (usage « dans le flux », ex. bandeau de carte).
// `cn()` (tailwind-merge) supprime `relative` dès que l'appelant passe
// `absolute` : le décor devient alors un arrière-plan positionné par rapport
// au premier parent `relative`, sans jamais créer d'espace dans le flux.
const BLEU = "#1769FF";
const ENCRE = "#111827";
const BLANC = "#FFFFFF";

const PARAMS: Record<Variante, { cellule: number; vitesse: number; densite: number }> = {
  hero: { cellule: 18, vitesse: 0.00042, densite: 0.15 },
  carte: { cellule: 9, vitesse: 0.00058, densite: 0.18 },
  cta: { cellule: 13, vitesse: 0.00034, densite: 0.16 },
};

// Générateur pseudo-aléatoire déterministe (mulberry32) : le motif de chaque
// cellule ne dépend que de ses coordonnées, jamais de l'horloge du serveur.
function aleaDeterministe(germe: number) {
  return function () {
    germe = (germe + 0x6d2b79f5) | 0;
    let t = Math.imul(germe ^ (germe >>> 15), 1 | germe);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type TypeCellule = "eteinte" | "bleue" | "accent" | "point";

interface Cellule {
  type: TypeCellule;
  phase: number;
}

function construireGrille(cols: number, rows: number, cellule: number, densite: number): Cellule[] {
  const grille: Cellule[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const rnd = aleaDeterministe((col * 73856093) ^ (row * 19349663) ^ (cellule * 83492791))();
      // Lattice de points discrets (structure technique permanente).
      if (col % 6 === 0 && row % 6 === 0) {
        grille.push({ type: "point", phase: 0 });
        continue;
      }
      if (rnd < densite) {
        grille.push({ type: "bleue", phase: (col + row) * 0.42 });
      } else if (rnd < densite + 0.05) {
        grille.push({ type: "accent", phase: (col + row) * 0.42 + 1.6 });
      } else {
        grille.push({ type: "eteinte", phase: 0 });
      }
    }
  }
  return grille;
}

export default function CyberShaderArt({
  variante = "hero",
  className = "",
}: {
  variante?: Variante;
  className?: string;
}) {
  const refCanvas = useRef<HTMLCanvasElement | null>(null);
  const idUnique = useId();

  useEffect(() => {
    const canvas = refCanvas.current;
    if (!canvas) return;
    const contexte = canvas.getContext("2d");
    if (!contexte) return;

    const { cellule, vitesse, densite } = PARAMS[variante];
    const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let grille: Cellule[] = [];
    let largeur = 0;
    let hauteur = 0;
    let visible = true;
    let requeteAnimation = 0;
    let dernierTemps = 0;

    const dessiner = (temps: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;

      if (w !== largeur || h !== hauteur) {
        largeur = w;
        hauteur = h;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        contexte.setTransform(dpr, 0, 0, dpr, 0, 0);
        grille = construireGrille(Math.ceil(w / cellule), Math.ceil(h / cellule), cellule, densite);
      }

      contexte.clearRect(0, 0, w, h);

      // Couleur secondaire : blanc sur fond sombre, encre sur fond clair.
      // Le panneau « cta » vit toujours sur #111827 → blanc systématique.
      const estSombre =
        variante === "cta" ? true : document.documentElement.classList.contains("dark");
      const secondaire = estSombre ? BLANC : ENCRE;

      const cols = Math.ceil(w / cellule);
      const progression = temps * vitesse;

      for (let i = 0; i < grille.length; i++) {
        const cell = grille[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = col * cellule;
        const y = row * cellule;

        if (cell.type === "eteinte") continue;

        if (cell.type === "point") {
          contexte.fillStyle = secondaire;
          contexte.fillRect(x + cellule / 2 - 1, y + cellule / 2 - 1, 2, 2);
          continue;
        }

        // Onde diagonale : les cellules s'allument quand la vague les traverse.
        const intensite = Math.sin(progression * 2 * Math.PI + cell.phase);
        const seuil = cell.type === "accent" ? 0.72 : 0.18;
        if (intensite < seuil) continue;

        contexte.fillStyle = cell.type === "accent" ? secondaire : BLEU;
        const taille = cellule * (cell.type === "accent" ? 0.34 : 0.52);
        const marge = (cellule - taille) / 2;
        contexte.fillRect(x + marge, y + marge, taille, taille);
      }

      // Carrés géométriques outline en rotation lente (variante hero).
      if (variante === "hero") {
        contexte.strokeStyle = secondaire;
        contexte.lineWidth = 1;
        const bases = [0.22, 0.5, 0.78];
        for (let b = 0; b < bases.length; b++) {
          const taille = 34 + b * 10;
          const cx = w * bases[b];
          const cy = h * (0.3 + b * 0.22);
          contexte.save();
          contexte.translate(cx, cy);
          contexte.rotate(progression * (0.35 + b * 0.14) + b);
          contexte.strokeRect(-taille / 2, -taille / 2, taille, taille);
          contexte.restore();
        }
      }
    };

    const boucle = (temps: number) => {
      // Plafonne à ~30 i/s : décor décoratif, pas besoin de 60 i/s.
      if (temps - dernierTemps >= 32) {
        dernierTemps = temps;
        dessiner(temps);
      }
      if (visible) {
        requeteAnimation = requestAnimationFrame(boucle);
      }
    };

    const demarrer = () => {
      cancelAnimationFrame(requeteAnimation);
      if (mouvementReduit) {
        dessiner(1200); // Image fixe, aucune boucle d'animation.
      } else if (visible) {
        requeteAnimation = requestAnimationFrame(boucle);
      }
    };

    const observateur = new IntersectionObserver(
      (entrees) => {
        visible = entrees[0]?.isIntersecting ?? true;
        demarrer();
      },
      { threshold: 0.02 },
    );
    observateur.observe(canvas);

    const surVisibility = () => {
      visible = !document.hidden;
      demarrer();
    };
    document.addEventListener("visibilitychange", surVisibility);

    const observateurRedimension = new ResizeObserver(() => {
      dernierTemps = 0;
      dessiner(performance.now());
    });
    observateurRedimension.observe(canvas);

    demarrer();

    return () => {
      cancelAnimationFrame(requeteAnimation);
      observateur.disconnect();
      observateurRedimension.disconnect();
      document.removeEventListener("visibilitychange", surVisibility);
    };
  }, [variante]);

  return (
    <div
      aria-hidden="true"
      data-cyber-art={idUnique}
      className={cn("pointer-events-none relative overflow-hidden", className)}
    >
      <canvas ref={refCanvas} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
