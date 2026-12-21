"use client";

// ============================================================
// LogoCloudMarquee — inspiré de « Logo Cloud 2 » (@sshahaider),
// catalogue communautaire 21st.dev.
//
// Bandeau défilant infini sobre : aplat #F9FAFB (clair) / #111827
// (sombre), bordures fines 1px, aucune masque de dégradé. Pause au
// survol et au focus clavier ; images réduites si l'utilisateur
// refuse les animations (prefers-reduced-motion, voir globals.css).
// Icônes exclusivement @tabler/icons-react.
// ============================================================

import {
  IconBrandNodejs,
  IconBrandPhp,
  IconBrandPython,
  IconCoffee,
  IconCpu,
  IconDatabase,
  IconShieldLock,
  IconWallet,
} from "@tabler/icons-react";

interface LogoItem {
  nom: string;
  icone: React.ComponentType<{ size?: number | string; stroke?: number; className?: string }>;
}

/** Standards et technologies supportés par FailleLab. */
export const LOGOS_MARQUEE: LogoItem[] = [
  { nom: "OWASP Top 10", icone: IconShieldLock },
  { nom: "Node.js", icone: IconBrandNodejs },
  { nom: "PHP / Laravel", icone: IconBrandPhp },
  { nom: "Python", icone: IconBrandPython },
  { nom: "Java", icone: IconCoffee },
  { nom: "Groq IA", icone: IconCpu },
  { nom: "Saspay", icone: IconWallet },
  { nom: "PostgreSQL", icone: IconDatabase },
];

export default function LogoCloudMarquee() {
  return (
    <section
      aria-label="Standards et technologies couverts par FailleLab"
      className="marquee-suspension border-b border-border bg-surface py-5 overflow-hidden"
    >
      {/* Deux copies identiques du flux pour une boucle sans couture :
          translateX(-50%) correspond exactement à une période du contenu. */}
      <div className="anime-marquee flex w-max items-center gap-12 px-6">
        {[0, 1].map((copie) => (
          <div
            key={copie}
            aria-hidden={copie === 1 ? "true" : undefined}
            className="flex items-center gap-12"
          >
            {LOGOS_MARQUEE.map(({ nom, icone: Icone }) => (
              <span
                key={`${copie}-${nom}`}
                className="inline-flex shrink-0 items-center gap-2.5"
              >
                <Icone size={20} stroke={1.7} className="text-muted-foreground" />
                <span className="whitespace-nowrap text-sm font-semibold tracking-wide text-muted-foreground">
                  {nom}
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
