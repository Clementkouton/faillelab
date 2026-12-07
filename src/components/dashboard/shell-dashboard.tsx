"use client";

// Shell du dashboard : sidebar rétractable en 3 groupes + topbar contextuelle
// (fil d'Ariane, recherche rapide Ctrl+K, série de jours actifs, XP)
// + sélecteur de thème + profil utilisateur.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";
import LogoMarque from "@/components/logo";
import {
  IconLayoutDashboard,
  IconFlask,
  IconBinaryTree,
  IconCodeAsterisk,
  IconLockAccess,
  IconGauge,
  IconCertificate,
  IconSettings,
  IconChevronLeft,
  IconChevronRight,
  IconLogout,
  IconMenu2,
  IconX,
  IconTrophy,
  IconBolt,
  IconFlame,
  IconSearch,
  IconShieldCheck,
  IconRocket,
  IconUsers,
  IconBrain,
} from "@tabler/icons-react";

// ---------------------------------------------------------------------------
// Navigation en 3 groupes (titres discrets en majuscules). Les fonctionnalités
// à venir sont affichées désactivées avec une pastille « Bientôt » — aucun
// lien mort vers une page inexistante.
// ---------------------------------------------------------------------------

interface EntreeNav {
  label: string;
  href?: string;
  icone: typeof IconFlask;
  bientot?: boolean;
}

const GROUPES_NAV: { titre: string; entrees: EntreeNav[] }[] = [
  {
    titre: "Apprentissage",
    entrees: [
      { label: "Tableau de bord", href: "/dashboard", icone: IconLayoutDashboard },
      { label: "Académie (31 labs)", href: "/dashboard/labs", icone: IconFlask },
      { label: "Arbre de compétences", href: "/dashboard/arbre-competences", icone: IconBinaryTree },
      { label: "Défi Quotidien (3 min)", icone: IconFlame, bientot: true },
      { label: "Crise SOC Live", icone: IconShieldCheck, bientot: true },
    ],
  },
  {
    titre: "Outils AppSec & IA",
    entrees: [
      { label: "Auditeur de Code IA", href: "/dashboard/auditeur", icone: IconCodeAsterisk },
      { label: "Boîte à outils JWT/Hash", href: "/dashboard/outils", icone: IconLockAccess },
      { label: "Mode Revue de Code", href: "/dashboard/revue-de-code", icone: IconGauge },
      { label: "Config Sécurisée (CSP)", icone: IconShieldCheck, bientot: true },
      { label: "Analyseur Dépendances", icone: IconRocket, bientot: true },
    ],
  },
  {
    titre: "Communauté & B2B",
    entrees: [
      { label: "Mes Certificats", href: "/dashboard/certificats", icone: IconCertificate },
      { label: "Paramètres", href: "/dashboard/parametres", icone: IconSettings },
      { label: "Classes & Promos", icone: IconUsers, bientot: true },
      { label: "Défis Communauté", icone: IconTrophy, bientot: true },
      { label: "Bug Bounty", icone: IconBrain, bientot: true },
    ],
  },
];

/** Libellés du fil d'Ariane pour chaque segment connu. */
const LIBELLES_SEGMENT: Record<string, string> = {
  dashboard: "Tableau de bord",
  labs: "Académie",
  "arbre-competences": "Arbre de compétences",
  auditeur: "Auditeur de Code IA",
  outils: "Boîte à outils JWT/Hash",
  "revue-de-code": "Mode Revue de Code",
  certificats: "Mes Certificats",
  parametres: "Paramètres",
};

interface PropsUtilisateur {
  nom: string;
  email: string;
  xp: number;
  rang: string;
  streak: number;
  progresPourcent: number;
  rangSuivant: string | null;
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

function ContenuSidebar({
  utilisateur,
  replie,
  surFermerMobile,
}: {
  utilisateur: PropsUtilisateur;
  replie: boolean;
  surFermerMobile?: () => void;
}) {
  const chemin = usePathname();
  const router = useRouter();

  const deconnecter = async () => {
    await fetch("/api/auth/deconnexion", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex h-full flex-col bg-[#111827] text-[#9CA3AF]">
      <div className={`flex items-center gap-2 px-4 h-16 border-b border-[#374151] ${replie ? "justify-center px-2" : ""}`}>
        <Link href="/" onClick={surFermerMobile} className="flex items-center">
          <LogoMarque surSombre avecTexte={!replie} taille={replie ? 28 : 32} />
        </Link>
        {!replie && surFermerMobile && (
          <button
            type="button"
            onClick={surFermerMobile}
            aria-label="Fermer le menu"
            className="ml-auto lg:hidden text-[#9CA3AF] hover:text-white"
          >
            <IconX size={20} stroke={1.8} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-4" aria-label="Navigation du dashboard">
        {GROUPES_NAV.map((groupe) => (
          <div key={groupe.titre}>
            {!replie && (
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#6B7280]">
                {groupe.titre}
              </p>
            )}
            <div className="space-y-1">
              {groupe.entrees.map((entree) => {
                const actif = entree.href
                  ? entree.href === "/dashboard"
                    ? chemin === entree.href
                    : chemin.startsWith(entree.href)
                  : false;
                const Icone = entree.icone;

                if (entree.bientot || !entree.href) {
                  return (
                    <span
                      key={entree.label}
                      title="Fonctionnalité à venir"
                      aria-disabled="true"
                      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-[#6B7280] cursor-not-allowed ${
                        replie ? "justify-center px-2" : ""
                      }`}
                    >
                      <Icone size={19} stroke={1.8} className="shrink-0" />
                      {!replie && (
                        <>
                          <span className="truncate">{entree.label}</span>
                          <span className="ml-auto shrink-0 rounded-full bg-[#1F2937] border border-[#374151] px-1.5 py-px text-[9px] font-bold uppercase text-[#9CA3AF] whitespace-nowrap">
                            Bientôt
                          </span>
                        </>
                      )}
                    </span>
                  );
                }

                return (
                  <Link
                    key={entree.href}
                    href={entree.href}
                    onClick={surFermerMobile}
                    aria-current={actif ? "page" : undefined}
                    title={replie ? entree.label : undefined}
                    className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      actif
                        ? "bg-[#1769FF] text-white"
                        : "hover:bg-[#1F2937] hover:text-white"
                    } ${replie ? "justify-center px-2" : ""}`}
                  >
                    <Icone size={19} stroke={1.8} className="shrink-0" />
                    {!replie && <span>{entree.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className={`px-2 pb-2 space-y-2 ${replie ? "flex flex-col items-center" : ""}`}>
        {/* Bouton Soleil / Lune — au-dessus du profil utilisateur. La sidebar
            reste sur fond sombre fixe : couleurs de texte forcées pour rester
            lisibles quel que soit le thème actif. */}
        <ThemeToggle
          showLabel={!replie}
          className={replie ? "w-full px-2 py-2.5 text-[#E5E7EB]" : "w-full py-2.5 text-[#E5E7EB]"}
        />

        {!replie && (
          <div className="rounded-md border border-[#374151] bg-[#1F2937] p-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-[#1769FF] text-white flex items-center justify-center font-bold text-sm shrink-0">
                {utilisateur.nom.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-white text-sm font-semibold truncate">{utilisateur.nom}</p>
                <p className="text-[11px] text-[#9CA3AF] truncate">{utilisateur.email}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-[#F59E0B]">
                <IconTrophy size={13} stroke={1.8} />
                {utilisateur.rang}
              </span>
              <span className="inline-flex items-center gap-1 text-[#93C5FD]">
                <IconBolt size={13} stroke={1.8} />
                {utilisateur.xp} XP
              </span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#374151] overflow-hidden" aria-hidden="true">
              <div className="h-full bg-[#1769FF]" style={{ width: `${utilisateur.progresPourcent}%` }} />
            </div>
            {utilisateur.rangSuivant && (
              <p className="mt-1.5 text-[10px] text-[#6B7280]">
                {utilisateur.rangSuivant} à {Math.max(0, 100 - utilisateur.progresPourcent)}% de l&apos;étape
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={deconnecter}
          className={`w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium hover:bg-[#1F2937] hover:text-[#FCA5A5] transition-colors ${
            replie ? "justify-center px-2" : ""
          }`}
        >
          <IconLogout size={19} stroke={1.8} className="shrink-0" />
          {!replie && <span>Se déconnecter</span>}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Topbar : fil d'Ariane + recherche rapide Ctrl+K + série + XP
// ---------------------------------------------------------------------------

function Topbar({ utilisateur }: { utilisateur: PropsUtilisateur }) {
  const chemin = usePathname();
  const router = useRouter();
  const [recherche, setRecherche] = useState("");
  const champRef = useRef<HTMLInputElement>(null);

  // Raccourci Ctrl+K (ou ⌘K) pour focus la recherche.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        champRef.current?.focus();
      }
      if (e.key === "Escape" && document.activeElement === champRef.current) {
        champRef.current?.blur();
      }
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, []);

  // Fil d'Ariane : Accueil / Académie / [slug]
  const fil = useMemo(() => {
    const segments = chemin.split("/").filter(Boolean);
    return segments.map((seg, i) => ({
      libelle: LIBELLES_SEGMENT[seg] ?? "Lab",
      href: "/" + segments.slice(0, i + 1).join("/"),
      dernier: i === segments.length - 1,
    }));
  }, [chemin]);

  const chercher = (e: React.FormEvent) => {
    e.preventDefault();
    const q = recherche.trim();
    router.push(q ? `/dashboard/labs?q=${encodeURIComponent(q)}` : "/dashboard/labs");
  };

  return (
    <div className="h-14 border-b border-border bg-surface/80 backdrop-blur sticky top-0 z-30 hidden lg:flex items-center gap-4 px-4 sm:px-6 lg:px-8">
      {/* Fil d'Ariane */}
      <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-xs min-w-0">
        {fil.map((maillon) => (
          <span key={maillon.href} className="flex items-center gap-1.5 min-w-0">
            {maillon.dernier ? (
              <span className="font-bold text-foreground truncate" aria-current="page">
                {maillon.libelle}
              </span>
            ) : (
              <>
                <Link href={maillon.href} className="text-muted-foreground hover:text-foreground transition-colors">
                  {maillon.libelle}
                </Link>
                <span className="text-muted-foreground/50" aria-hidden="true">/</span>
              </>
            )}
          </span>
        ))}
      </nav>

      {/* Recherche rapide Ctrl+K */}
      <form onSubmit={chercher} className="ml-auto" role="search">
        <label className="relative flex items-center">
          <IconSearch size={14} stroke={1.8} className="absolute left-2.5 text-muted-foreground pointer-events-none" />
          <input
            ref={champRef}
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Recherche rapide…"
            aria-label="Recherche rapide (Ctrl+K)"
            className="w-52 xl:w-64 rounded-md border border-border bg-background py-1.5 pl-8 pr-14 text-xs outline-none focus:border-primary transition-colors placeholder:text-muted-foreground"
          />
          <kbd className="pointer-events-none absolute right-2 hidden xl:inline-flex items-center gap-0.5 rounded border border-border bg-surface px-1 py-0.5 text-[9px] font-bold text-muted-foreground">
            Ctrl K
          </kbd>
        </label>
      </form>

      {/* Série de jours actifs */}
      <span
        className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-2.5 py-1 text-xs font-bold text-[#F59E0B] whitespace-nowrap"
        title="Série de jours actifs consécutifs"
      >
        <IconFlame size={13} stroke={1.8} />
        {utilisateur.streak}
      </span>

      {/* XP de l'utilisateur */}
      <span
        className="inline-flex items-center gap-1 rounded-full border border-[#1769FF]/50 bg-[#1769FF]/10 px-2.5 py-1 text-xs font-bold text-[#1769FF] whitespace-nowrap"
        title="Expérience accumulée"
      >
        <IconBolt size={13} stroke={1.8} />
        {utilisateur.xp} XP
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

export default function ShellDashboard({
  utilisateur,
  children,
}: {
  utilisateur: PropsUtilisateur;
  children: React.ReactNode;
}) {
  const [replie, setReplie] = useState(false);
  const [mobileOuvert, setMobileOuvert] = useState(false);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar desktop */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-[#374151] transition-all duration-200 ${
          replie ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="h-screen sticky top-0 flex flex-col">
          <div className="flex-1 min-h-0">
            <ContenuSidebar utilisateur={utilisateur} replie={replie} />
          </div>
          <button
            type="button"
            onClick={() => setReplie((v) => !v)}
            aria-label={replie ? "Déplier la barre latérale" : "Replier la barre latérale"}
            className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-primary text-white border border-[#1254CC] flex items-center justify-center shadow"
          >
            {replie ? <IconChevronRight size={14} stroke={2.2} /> : <IconChevronLeft size={14} stroke={2.2} />}
          </button>
        </div>
      </aside>

      {/* Barre mobile */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 h-16 bg-[#111827] border-b border-[#374151] flex items-center justify-between px-4">
        <button
          type="button"
          onClick={() => setMobileOuvert(true)}
          aria-label="Ouvrir le menu"
          className="text-white"
        >
          <IconMenu2 size={22} stroke={1.8} />
        </button>
        <LogoMarque surSombre avecTexte taille={28} />
        <span className="flex items-center gap-2">
          <span className="text-[#F59E0B] text-xs font-bold flex items-center gap-1">
            <IconFlame size={14} stroke={1.8} />
            {utilisateur.streak}
          </span>
          <span className="text-[#93C5FD] text-xs font-bold flex items-center gap-1">
            <IconBolt size={14} stroke={1.8} />
            {utilisateur.xp} XP
          </span>
        </span>
      </div>
      <div className="lg:hidden h-16" aria-hidden="true" />

      {/* Drawer mobile */}
      {mobileOuvert && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileOuvert(false)}
            aria-label="Fermer le menu"
          />
          <div className="absolute left-0 top-0 bottom-0 w-72">
            <ContenuSidebar utilisateur={utilisateur} replie={false} surFermerMobile={() => setMobileOuvert(false)} />
          </div>
        </div>
      )}

      {/* Contenu principal + topbar contextuelle */}
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar utilisateur={utilisateur} />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">{children}</main>
        <footer className="px-6 py-4 border-t border-border text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
          <span>FailleLab — Comprenez les failles. Blindez votre code.</span>
          <span>Environnement pédagogique 100 % simulé</span>
        </footer>
      </div>
    </div>
  );
}
