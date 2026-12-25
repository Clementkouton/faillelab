"use client";

// Shell du dashboard : sidebar rétractable en 3 groupes + topbar contextuelle
// (fil d'Ariane, palette de commandes ⌘K sur les 31 labs, série de jours actifs, XP)
// + sélecteur de thème + profil utilisateur.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";
import LogoMarque from "@/components/logo";
import CommandPaletteKbar from "@/components/ui/21st/command-palette-kbar";
import { BoutonPalette, type EntreePalette } from "@/components/ui/21st/command-palette-kbar";
import {
  IconLayoutDashboard,
  IconFlask,
  IconBinaryTree,
  IconCodeAsterisk,
  IconCreditCard,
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
  IconShieldCheck,
  IconTargetArrow,
  IconPackages,
  IconUsers,
  IconBug,
  IconTool,
  IconFileStack,
  IconHeartRateMonitor,
  IconDatabase,
} from "@tabler/icons-react";

// ---------------------------------------------------------------------------
// Navigation en 3 groupes (titres discrets en majuscules). Les 15 entrées
// sont actives et reliées à leur module réel.
// ---------------------------------------------------------------------------

interface EntreeNav {
  label: string;
  href: string;
  icone: typeof IconFlask;
}

const GROUPES_NAV: { titre: string; entrees: EntreeNav[] }[] = [
  {
    titre: "Apprentissage",
    entrees: [
      { label: "Tableau de bord", href: "/dashboard", icone: IconLayoutDashboard },
      { label: "Académie (31 labs)", href: "/dashboard/labs", icone: IconFlask },
      { label: "Arbre de compétences", href: "/dashboard/arbre-competences", icone: IconBinaryTree },
      { label: "Défi Quotidien (3 min)", href: "/dashboard/defi-quotidien", icone: IconFlame },
      { label: "Crise SOC Live", href: "/dashboard/soc-live", icone: IconShieldCheck },
    ],
  },
  {
    titre: "Outils AppSec & IA",
    entrees: [
      { label: "Auditeur de Code IA", href: "/dashboard/auditeur", icone: IconCodeAsterisk },
      { label: "Boîte à outils JWT/Hash", href: "/dashboard/outils", icone: IconLockAccess },
      { label: "Mode Revue de Code", href: "/dashboard/revue-de-code", icone: IconGauge },
      { label: "Config Sécurisée (CSP)", href: "/dashboard/outils/config-securite", icone: IconTargetArrow },
      { label: "Analyseur Dépendances", href: "/dashboard/outils/analyseur-dependances", icone: IconPackages },
    ],
  },
  {
    titre: "Communauté & B2B",
    entrees: [
      { label: "Mes Certificats", href: "/dashboard/certificats", icone: IconCertificate },
      { label: "Classes & Promos", href: "/dashboard/classes", icone: IconUsers },
      { label: "Défis Communauté", href: "/dashboard/defis-communaute", icone: IconTrophy },
      { label: "Bug Bounty", href: "/dashboard/bug-bounty", icone: IconBug },
      { label: "Abonnement & facturation", href: "/dashboard/abonnement", icone: IconCreditCard },
      { label: "Paramètres", href: "/dashboard/parametres", icone: IconSettings },
    ],
  },
];

/** Groupe Administration — rendu uniquement pour session.role === "ADMIN". */
const GROUPE_ADMIN: { titre: string; entrees: EntreeNav[] } = {
  titre: "Administration",
  entrees: [
    { label: "Maintenance & contrôles", href: "/dashboard/admin/maintenance", icone: IconTool },
    { label: "Journal d'audit & logs", href: "/dashboard/admin/logs", icone: IconFileStack },
    { label: "Santé de l'infrastructure", href: "/dashboard/admin/sante", icone: IconHeartRateMonitor },
    { label: "Opérations BDD & e-mails", href: "/dashboard/admin/operations", icone: IconDatabase },
  ],
};

/** Libellés du fil d'Ariane pour chaque segment connu. */
const LIBELLES_SEGMENT: Record<string, string> = {
  dashboard: "Tableau de bord",
  labs: "Académie",
  "arbre-competences": "Arbre de compétences",
  "defi-quotidien": "Défi Quotidien",
  "soc-live": "Crise SOC Live",
  abonnement: "Abonnement & facturation",
  auditeur: "Auditeur de Code IA",
  outils: "Outils SecOps",
  "config-securite": "Config Sécurisée",
  "analyseur-dependances": "Analyseur Dépendances",
  "revue-de-code": "Mode Revue de Code",
  certificats: "Mes Certificats",
  parametres: "Paramètres",
  classes: "Classes & Promos",
  "defis-communaute": "Défis Communauté",
  "bug-bounty": "Bug Bounty",
  admin: "Administration",
  maintenance: "Maintenance & contrôles",
  logs: "Journal d'audit",
  sante: "Santé infrastructure",
  operations: "Opérations",
};

// ---------------------------------------------------------------------------
// Données de la palette ⌘K (outils SecOps & navigation) — les 31 labs sont
// passés en props par le layout serveur via chargerCatalogue().
// ---------------------------------------------------------------------------

const OUTILS_PALETTE: EntreePalette[] = [
  { titre: "Auditeur de Code IA", href: "/dashboard/auditeur", meta: "Audit IA Groq d'un extrait de code" },
  { titre: "Mode Revue de Code", href: "/dashboard/revue-de-code", meta: "Jeu réflexe chronométré" },
  { titre: "Générateur Config CSP", href: "/dashboard/outils/config-securite", meta: "Politique de sécurité du contenu" },
  { titre: "Analyseur Dépendances", href: "/dashboard/outils/analyseur-dependances", meta: "CVE des paquets Node.js / PHP" },
  { titre: "Boîte à outils JWT/Hash", href: "/dashboard/outils", meta: "Décodeur JWT, SHA-256, Base64" },
  { titre: "Défi Quotidien", href: "/dashboard/defi-quotidien", meta: "3 minutes chrono" },
  { titre: "Crise SOC Live", href: "/dashboard/soc-live", meta: "Simulation d'incident en temps réel" },
];

const NAVIGATION_PALETTE: EntreePalette[] = [
  { titre: "Tableau de bord", href: "/dashboard" },
  { titre: "Arbre de compétences", href: "/dashboard/arbre-competences" },
  { titre: "Mes Certificats", href: "/dashboard/certificats" },
  { titre: "Classes & Promos", href: "/dashboard/classes" },
  { titre: "Défis Communauté", href: "/dashboard/defis-communaute" },
  { titre: "Bug Bounty", href: "/dashboard/bug-bounty" },
  { titre: "Abonnement & facturation (Saspay)", href: "/dashboard/abonnement" },
  { titre: "Paramètres", href: "/dashboard/parametres" },
];

/** Entrées ⌘K du panneau admin — injectées uniquement pour les ADMIN. */
const NAVIGATION_PALETTE_ADMIN: EntreePalette[] = [
  { titre: "Admin · Maintenance & contrôles", href: "/dashboard/admin/maintenance", meta: "Mode maintenance, inscriptions, IA" },
  { titre: "Admin · Journal d'audit & logs", href: "/dashboard/admin/logs", meta: "Console filtrable + export" },
  { titre: "Admin · Santé de l'infrastructure", href: "/dashboard/admin/sante", meta: "Neon, Groq, Saspay, SMTP" },
  { titre: "Admin · Opérations BDD & e-mails", href: "/dashboard/admin/operations", meta: "Seed, sauvegarde, diffusion" },
];

interface PropsUtilisateur {
  nom: string;
  email: string;
  xp: number;
  rang: string;
  streak: number;
  progresPourcent: number;
  rangSuivant: string | null;
  planPro: boolean;
  estAdmin: boolean;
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

  // Route active : la correspondance la PLUS LONGUE gagne, pour que
  // « /dashboard/outils » ne reste pas surlignée sur ses sous-pages
  // (config-securite, analyseur-dependances).
  const groupesVisibles = utilisateur.estAdmin ? [...GROUPES_NAV, GROUPE_ADMIN] : GROUPES_NAV;

  const hrefActif = useMemo(() => {
    const correspondantes = [...GROUPES_NAV.flatMap((g) => g.entrees), ...GROUPE_ADMIN.entrees]
      .map((e) => e.href)
      .filter((href) =>
        href === "/dashboard" ? chemin === href : chemin === href || chemin.startsWith(href + "/"),
      )
      .sort((a, b) => b.length - a.length);
    return correspondantes[0] ?? null;
  }, [chemin]);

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
        {groupesVisibles.map((groupe) => (
          <div key={groupe.titre}>
            {!replie && (
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#6B7280]">
                {groupe.titre}
              </p>
            )}
            <div className="space-y-1">
              {groupe.entrees.map((entree) => {
                const actif = entree.href === hrefActif;
                const Icone = entree.icone;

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
              <div className="min-w-0 flex-1">
                <p className="text-white text-sm font-semibold truncate flex items-center gap-1.5">
                  <span className="truncate">{utilisateur.nom}</span>
                  {utilisateur.planPro && (
                    <span className="shrink-0 rounded-full bg-[#1769FF] text-white text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wide">
                      Pro
                    </span>
                  )}
                </p>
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
// Topbar : fil d'Ariane + palette de commandes ⌘K + série + XP
// ---------------------------------------------------------------------------

function Topbar({ utilisateur, labs }: { utilisateur: PropsUtilisateur; labs: EntreePalette[] }) {
  const chemin = usePathname();

  // La palette ⌘K intègre les entrées admin uniquement pour les administrateurs.
  const navigationPalette = useMemo(
    () =>
      utilisateur.estAdmin
        ? [...NAVIGATION_PALETTE, ...NAVIGATION_PALETTE_ADMIN]
        : NAVIGATION_PALETTE,
    [utilisateur.estAdmin]
  );

  // Fil d'Ariane : Accueil / Académie / [slug]
  const fil = useMemo(() => {
    const segments = chemin.split("/").filter(Boolean);
    return segments.map((seg, i) => ({
      libelle: LIBELLES_SEGMENT[seg] ?? "Lab",
      href: "/" + segments.slice(0, i + 1).join("/"),
      dernier: i === segments.length - 1,
    }));
  }, [chemin]);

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

      {/* Recherche rapide globale ⌘K — CommandPaletteKbar (31 labs, outils SecOps, navigation) */}
      <div className="ml-auto flex items-center gap-2">
        <BoutonPalette />
        <CommandPaletteKbar labs={labs} outils={OUTILS_PALETTE} navigation={navigationPalette} />
      </div>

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
  labs = [],
  children,
}: {
  utilisateur: PropsUtilisateur;
  /** Les 31 labs du catalogue, groupés par parcours — alimente la palette ⌘K. */
  labs?: EntreePalette[];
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
            className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-primary text-primary-foreground border border-[#1254CC] flex items-center justify-center shadow"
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
          {/* Palette ⌘K accessible aussi sur mobile */}
          <BoutonPalette compact />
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
        <Topbar utilisateur={utilisateur} labs={labs} />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">{children}</main>
        <footer className="px-6 py-4 border-t border-border text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
          <span>FailleLab — Comprenez les failles. Blindez votre code.</span>
          <span>Environnement pédagogique 100 % simulé</span>
        </footer>
      </div>
    </div>
  );
}
