"use client";

// ============================================================
// Navbar marketing partagée — logo, liens réels vers les pages
// publiques, bouton Soleil/Lune, Connexion / Commencer
// gratuitement. Menu mobile géré côté client (usePathname pour
// l'état actif). Classe « pas-a-imprimer » pour l'impression PDF
// des certificats.
// ============================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconArrowRight,
  IconBook,
  IconFlask,
  IconLayoutDashboard,
  IconMenu2,
  IconScale,
  IconTools,
  IconX,
} from "@tabler/icons-react";
import { LogoLien } from "@/components/logo";
import ThemeToggle from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const LIENS = [
  { href: "/catalogue", label: "Catalogue des failles", icone: IconBook },
  { href: "/simulateur", label: "Simulateur", icone: IconFlask },
  { href: "/outils", label: "Outils SecOps", icone: IconTools },
  { href: "/ethique-securite", label: "À propos & Éthique", icone: IconScale },
];

export default function NavbarMarketing({ connecte }: { connecte: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const pathname = usePathname();

  // Ferme le menu mobile à chaque changement de page.
  useEffect(() => {
    setOuvert(false);
  }, [pathname]);

  const lienActif = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="pas-a-imprimer fixed top-0 inset-x-0 z-50 bg-background/90 backdrop-blur border-b border-border">
      <nav
        className="max-w-7xl mx-auto flex items-center justify-between gap-4 px-4 sm:px-6 h-16"
        aria-label="Navigation principale"
      >
        <LogoLien surSombre={false} />

        {/* Liens desktop */}
        <ul className="hidden lg:flex items-center gap-1">
          {LIENS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={lienActif(href) ? "page" : undefined}
                className={cn(
                  "px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  lienActif(href)
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-surface",
                )}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          {/* Bouton Soleil / Lune — présent sur toutes les pages marketing. */}
          <ThemeToggle />

          {/* Burger mobile */}
          <button
            type="button"
            onClick={() => setOuvert((v) => !v)}
            aria-expanded={ouvert}
            aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-border text-foreground hover:bg-surface transition-colors"
          >
            {ouvert ? <IconX size={20} stroke={1.8} /> : <IconMenu2 size={20} stroke={1.8} />}
          </button>

          {connecte ? (
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
            >
              <IconLayoutDashboard size={18} stroke={1.8} />
              Tableau de bord
            </Link>
          ) : (
            <>
              <Link
                href="/connexion"
                className="hidden sm:inline-flex items-center text-sm font-semibold px-3 py-2.5 rounded-md border border-border text-foreground hover:bg-surface transition-colors"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="hidden md:inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
              >
                Commencer gratuitement
                <IconArrowRight size={16} stroke={2} />
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Panneau mobile */}
      {ouvert && (
        <div className="lg:hidden border-t border-border bg-background">
          <ul className="max-w-7xl mx-auto px-4 py-3 space-y-1">
            {LIENS.map(({ href, label, icone: Icone }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={lienActif(href) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                    lienActif(href)
                      ? "text-primary bg-primary/10"
                      : "text-muted-foreground hover:text-foreground hover:bg-surface",
                  )}
                >
                  <Icone size={18} stroke={1.8} />
                  {label}
                </Link>
              </li>
            ))}
            {connecte ? (
              <li>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-semibold bg-primary text-primary-foreground"
                >
                  <IconLayoutDashboard size={18} stroke={1.8} />
                  Tableau de bord
                </Link>
              </li>
            ) : (
              <li className="flex gap-2 pt-2">
                <Link
                  href="/connexion"
                  className="flex-1 inline-flex justify-center items-center text-sm font-semibold px-3 py-2.5 rounded-md border border-border"
                >
                  Connexion
                </Link>
                <Link
                  href="/inscription"
                  className="flex-1 inline-flex justify-center items-center gap-1.5 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-3 py-2.5 rounded-md transition-colors"
                >
                  Commencer gratuitement
                  <IconArrowRight size={16} stroke={2} />
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}
    </header>
  );
}
