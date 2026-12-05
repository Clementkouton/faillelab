"use client";

// ============================================================
// CyberShaderArt — illustrations géométriques animées FailleLab
// - Aplats exclusifs : #1769FF, #111827, #FFFFFF (zéro dégradé)
// - Animations 100 % CSS (transform / opacity, GPU-friendly)
// - prefers-reduced-motion : toutes les animations sont coupées
// - Aucune image, aucune dépendance : SVG inline pur
// ============================================================

import { cn } from "@/lib/utils";

type Variante = "hero" | "carte" | "cta";

interface PropsCyberShaderArt {
  /** hero = panneaux latéraux du Hero, carte = tête des cartes du cycle, cta = fond du CTA final. */
  variante: Variante;
  /** Pour la variante « carte » : 0 Attaque, 1 Analyse, 2 Défense, 3 IA Groq. */
  figure?: number;
  /** Miroir horizontal (variété entre les deux côtés du Hero). */
  miroir?: boolean;
  className?: string;
}

const STYLES_CSA = `
@keyframes csa-rotation { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes csa-rotation-inverse { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
@keyframes csa-pulsation { 0%, 100% { opacity: 1; } 50% { opacity: 0.2; } }
@keyframes csa-balayage { 0% { transform: translateY(-60px); } 100% { transform: translateY(460px); } }
@keyframes csa-derive { 0%, 100% { transform: translate(0px, 0px); } 50% { transform: translate(8px, -10px); } }

.csa-rot { transform-box: fill-box; transform-origin: center; animation: csa-rotation 26s linear infinite; }
.csa-rot-inverse { transform-box: fill-box; transform-origin: center; animation: csa-rotation-inverse 34s linear infinite; }
.csa-rot-rapide { transform-box: fill-box; transform-origin: center; animation: csa-rotation 14s linear infinite; }
.csa-pulse { animation: csa-pulsation 2.8s ease-in-out infinite; }
.csa-scan { animation: csa-balayage 9s linear infinite; }
.csa-derive { animation: csa-derive 7s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .csa-rot, .csa-rot-inverse, .csa-rot-rapide, .csa-pulse, .csa-scan, .csa-derive {
    animation: none !important;
  }
}
`;

/** Petit hexagone régulier (path réutilisable) — utilisés en fonds et ornements. */
function Hexagone({
  cx,
  cy,
  r,
  classe,
  pointille = false,
  anim = "",
  epaisseur = 2,
  rotationDuree,
}: {
  cx: number;
  cy: number;
  r: number;
  classe: string;
  pointille?: boolean;
  anim?: string;
  epaisseur?: number;
  rotationDuree?: string;
}) {
  const points = Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
  }).join(" ");
  return (
    <polygon
      points={points}
      fill="none"
      strokeWidth={epaisseur}
      className={cn(classe, anim, "csa-rot")}
      strokeDasharray={pointille ? "7 9" : undefined}
      style={rotationDuree ? { animationDuration: rotationDuree } : undefined}
    />
  );
}

/** Anneau de points géométriques (décor grille). */
function GrillePoints({
  x,
  y,
  colonnes,
  lignes,
  pas,
  classe,
}: {
  x: number;
  y: number;
  colonnes: number;
  lignes: number;
  pas: number;
  classe: string;
}) {
  const points: React.ReactElement[] = [];
  for (let l = 0; l < lignes; l++) {
    for (let c = 0; c < colonnes; c++) {
      points.push(
        <circle key={`${l}-${c}`} cx={x + c * pas} cy={y + l * pas} r={2.4} className={classe} />,
      );
    }
  }
  return <g>{points}</g>;
}

// ------------------------------------------------------------
// Variante HERO — panneau vertical (côtés du Hero)
// ------------------------------------------------------------
function ArtHero({ miroir }: { miroir: boolean }) {
  return (
    <svg
      viewBox="0 0 340 440"
      className={cn("h-full w-full", miroir && "scale-x-[-1]")}
      aria-hidden="true"
      focusable="false"
    >
      {/* Équerres d'angle */}
      <path d="M14 44 V14 H44" fill="none" stroke="#1769FF" strokeWidth={3} />
      <path d="M296 14 H326 V44" fill="none" stroke="#1769FF" strokeWidth={3} />
      <path d="M14 396 V426 H44" fill="none" stroke="#1769FF" strokeWidth={3} />
      <path d="M296 426 H326 V396" fill="none" stroke="#1769FF" strokeWidth={3} />

      {/* Hexagones concentriques en rotation lente */}
      <Hexagone cx={170} cy={210} r={152} classe="stroke-[#1769FF]" pointille anim="" epaisseur={1.6} rotationDuree="44s" />
      <Hexagone cx={170} cy={210} r={116} classe="stroke-[#111827] dark:stroke-[#FFFFFF]" epaisseur={1.4} />
      <Hexagone cx={170} cy={210} r={80} classe="stroke-[#1769FF]" pointille epaisseur={1.6} rotationDuree="30s" />

      {/* Bouclier central en aplat */}
      <path
        d="M170 148 L216 165 V212 C216 246 196 268 170 278 C144 268 124 246 124 212 V165 Z"
        fill="#1769FF"
      />
      <path
        d="M170 160 L205 174 V212 C205 239 190 257 170 265 Z"
        fill="#111827"
        className="dark:fill-[#FFFFFF]"
      />
      <path d="M158 205 L167 214 L184 192" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />

      {/* Point en orbite */}
      <g className="csa-rot-rapide csa-rot">
        <circle cx={170} cy={58} r={6} fill="#1769FF" />
        <circle cx={170} cy={58} r={11} fill="none" stroke="#1769FF" strokeWidth={1.4} className="csa-pulse" />
      </g>
      <g className="csa-rot-inverse csa-rot">
        <circle cx={170} cy={362} r={5} fill="#111827" className="dark:fill-[#FFFFFF]" />
      </g>

      {/* Balayage vertical (ligne de scan) */}
      <g className="csa-scan">
        <rect x={168} y={0} width={4} height={44} fill="#1769FF" />
        <rect x={160} y={16} width={20} height={2} fill="#1769FF" />
      </g>

      {/* Grilles de points et carrés d'ornement */}
      <GrillePoints x={28} y={332} colonnes={6} lignes={4} pas={14} classe="fill-[#1769FF] csa-pulse" />
      <GrillePoints x={238} y={56} colonnes={4} lignes={3} pas={14} classe="fill-[#111827] dark:fill-[#FFFFFF]" />
      <rect x={54} y={90} width={10} height={10} fill="#1769FF" className="csa-derive" />
      <rect x={276} y={310} width={12} height={12} fill="#1769FF" className="csa-derive" />
      <rect x={302} y={118} width={8} height={8} fill="#111827" className="dark:fill-[#FFFFFF] csa-pulse" />
      <rect x={34} y={252} width={8} height={8} fill="#111827" className="dark:fill-[#FFFFFF] csa-pulse" />

      {/* Lignes de circuit */}
      <path d="M22 130 H86 V170" fill="none" stroke="#1769FF" strokeWidth={2} />
      <circle cx={86} cy={170} r={4} fill="#1769FF" className="csa-pulse" />
      <path d="M318 226 H262 V188" fill="none" stroke="#1769FF" strokeWidth={2} />
      <circle cx={262} cy={188} r={4} fill="#1769FF" className="csa-pulse" />
    </svg>
  );
}

// ------------------------------------------------------------
// Variante CARTE — tête des 4 cartes du cycle pédagogique
// ------------------------------------------------------------
function ArtCarte({ figure }: { figure: number }) {
  if (figure === 0) {
    // 0 — ATTAQUE : réticule de ciblage
    return (
      <svg viewBox="0 0 180 120" className="h-full w-full" aria-hidden="true" focusable="false">
        <circle cx={90} cy={60} r={40} fill="none" stroke="#1769FF" strokeWidth={2} strokeDasharray="6 7" className="csa-rot" />
        <circle cx={90} cy={60} r={26} fill="none" stroke="#111827" strokeWidth={1.6} className="dark:stroke-[#FFFFFF]" />
        <path d="M90 10 V28 M90 92 V110 M40 60 H58 M122 60 H140" stroke="#1769FF" strokeWidth={2.4} />
        <circle cx={90} cy={60} r={7} fill="#1769FF" className="csa-pulse" />
        <rect x={12} y={12} width={9} height={9} fill="#111827" className="dark:fill-[#FFFFFF]" />
        <rect x={159} y={99} width={9} height={9} fill="#1769FF" />
      </svg>
    );
  }
  if (figure === 1) {
    // 1 — ANALYSE : loupe sur une grille de données
    return (
      <svg viewBox="0 0 180 120" className="h-full w-full" aria-hidden="true" focusable="false">
        <rect x={14} y={20} width={64} height={80} fill="none" stroke="#111827" strokeWidth={1.6} className="dark:stroke-[#FFFFFF]" />
        <GrillePoints x={24} y={32} colonnes={4} lignes={5} pas={13} classe="fill-[#111827] dark:fill-[#FFFFFF]" />
        <rect x={20} y={62} width={52} height={11} fill="#1769FF" />
        <g className="csa-derive">
          <circle cx={112} cy={48} r={24} fill="none" stroke="#1769FF" strokeWidth={3} />
          <path d="M130 66 L154 92" stroke="#1769FF" strokeWidth={5} strokeLinecap="round" />
          <circle cx={112} cy={48} r={24} fill="none" stroke="#1769FF" strokeWidth={1.6} strokeDasharray="4 6" className="csa-rot-rapide csa-rot" />
        </g>
        <rect x={152} y={14} width={8} height={8} fill="#1769FF" className="csa-pulse" />
        <rect x={10} y={102} width={8} height={8} fill="#1769FF" className="csa-pulse" />
      </svg>
    );
  }
  if (figure === 2) {
    // 2 — DÉFENSE : bouclier validé
    return (
      <svg viewBox="0 0 180 120" className="h-full w-full" aria-hidden="true" focusable="false">
        <circle cx={90} cy={60} r={44} fill="none" stroke="#1769FF" strokeWidth={1.6} strokeDasharray="5 8" className="csa-rot-inverse csa-rot" />
        <path d="M90 16 L128 30 V62 C128 86 112 98 90 106 C68 98 52 86 52 62 V30 Z" fill="#1769FF" />
        <path d="M90 24 L120 36 V62 C120 81 108 91 90 98 Z" fill="#111827" className="dark:fill-[#FFFFFF]" />
        <path d="M78 60 L87 69 L104 48" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={16} y={86} width={9} height={9} fill="#1769FF" className="csa-pulse" />
        <rect x={155} y={22} width={9} height={9} fill="#1769FF" className="csa-pulse" />
      </svg>
    );
  }
  // 3 — IA GROQ : réseau de neurones géométrique
  return (
    <svg viewBox="0 0 180 120" className="h-full w-full" aria-hidden="true" focusable="false">
      <path d="M52 60 H74 M104 60 H128 M64 34 L84 52 M84 68 L64 86 M116 34 L96 52 M96 68 L116 86" stroke="#111827" strokeWidth={1.8} className="dark:stroke-[#FFFFFF]" />
      <circle cx={90} cy={60} r={13} fill="#1769FF" />
      <circle cx={90} cy={60} r={22} fill="none" stroke="#1769FF" strokeWidth={1.4} strokeDasharray="4 6" className="csa-rot" />
      <circle cx={52} cy={60} r={8} fill="#1769FF" className="csa-pulse" />
      <circle cx={128} cy={60} r={8} fill="#1769FF" className="csa-pulse" style={{ animationDelay: "0.7s" }} />
      <circle cx={58} cy={26} r={6} fill="#111827" className="dark:fill-[#FFFFFF] csa-pulse" style={{ animationDelay: "1.1s" }} />
      <circle cx={58} cy={94} r={6} fill="#111827" className="dark:fill-[#FFFFFF] csa-pulse" style={{ animationDelay: "1.5s" }} />
      <circle cx={122} cy={26} r={6} fill="#111827" className="dark:fill-[#FFFFFF] csa-pulse" style={{ animationDelay: "0.4s" }} />
      <circle cx={122} cy={94} r={6} fill="#111827" className="dark:fill-[#FFFFFF] csa-pulse" style={{ animationDelay: "1.9s" }} />
      <rect x={156} y={12} width={8} height={8} fill="#1769FF" className="csa-derive" />
      <rect x={16} y={100} width={8} height={8} fill="#1769FF" className="csa-derive" />
    </svg>
  );
}

// ------------------------------------------------------------
// Variante CTA — fond géométrique du bloc final
// ------------------------------------------------------------
function ArtCta() {
  return (
    <svg
      viewBox="0 0 900 320"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      {/* Le CTA est toujours sur fond #111827 → second aplat #FFFFFF direct. */}
      <Hexagone cx={90} cy={70} r={54} classe="stroke-[#1769FF]" pointille epaisseur={1.6} rotationDuree="40s" />
      <Hexagone cx={812} cy={252} r={64} classe="stroke-[#1769FF]" epaisseur={1.6} />
      <Hexagone cx={812} cy={252} r={36} classe="stroke-[#FFFFFF]" pointille epaisseur={1.4} rotationDuree="28s" />
      <Hexagone cx={700} cy={44} r={30} classe="stroke-[#FFFFFF]" epaisseur={1.4} rotationDuree="22s" />
      <Hexagone cx={170} cy={276} r={36} classe="stroke-[#1769FF]" epaisseur={1.6} />

      <path d="M40 240 H180 V210 M220 80 H320 M600 280 H760 V240" fill="none" stroke="#1769FF" strokeWidth={2} />
      <circle cx={180} cy={210} r={4} fill="#1769FF" className="csa-pulse" />
      <circle cx={320} cy={80} r={4} fill="#1769FF" className="csa-pulse" style={{ animationDelay: "0.9s" }} />
      <circle cx={760} cy={240} r={4} fill="#FFFFFF" className="csa-pulse" style={{ animationDelay: "1.6s" }} />

      <rect x={250} y={250} width={10} height={10} fill="#FFFFFF" className="csa-derive" />
      <rect x={640} y={60} width={12} height={12} fill="#1769FF" className="csa-derive" />
      <rect x={430} y={20} width={8} height={8} fill="#FFFFFF" className="csa-pulse" />
      <rect x={860} y={130} width={8} height={8} fill="#FFFFFF" className="csa-pulse" style={{ animationDelay: "0.6s" }} />
      <GrillePoints x={60} y={130} colonnes={5} lignes={3} pas={16} classe="fill-[#1769FF]" />
      <GrillePoints x={770} y={60} colonnes={4} lignes={3} pas={16} classe="fill-[#FFFFFF]" />
    </svg>
  );
}

// ------------------------------------------------------------
// Composant exporté
// ------------------------------------------------------------
export default function CyberShaderArt({ variante, figure = 0, miroir = false, className }: PropsCyberShaderArt) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        variante === "cta" ? "absolute inset-0 pointer-events-none" : "pointer-events-none select-none",
        className,
      )}
    >
      <style>{STYLES_CSA}</style>
      {variante === "hero" && <ArtHero miroir={miroir} />}
      {variante === "carte" && <ArtCarte figure={figure} />}
      {variante === "cta" && <ArtCta />}
    </div>
  );
}
