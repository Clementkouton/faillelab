"use client";

// Shell du dashboard : sidebar rétractable + sélecteur de thème + profil utilisateur.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useTheme } from "@/components/fournisseur-theme";
import LogoMarque from "@/components/logo";
import {
  IconLayoutDashboard,
  IconFlask,
  IconCodeAsterisk,
  IconLockAccess,
  IconGauge,
  IconCertificate,
  IconSettings,
  IconChevronLeft,
  IconChevronRight,
  IconSun,
  IconMoonStars,
  IconLogout,
  IconMenu2,
  IconX,
  IconTrophy,
  IconBolt,
} from "@tabler/icons-react";

const NAVIGATION = [
  { href: "/dashboard", label: "Tableau de bord", icone: IconLayoutDashboard },
  { href: "/dashboard/labs", label: "Cours & Labs OWASP", icone: IconFlask },
  { href: "/dashboard/auditeur", label: "Auditeur de Code IA", icone: IconCodeAsterisk },
  { href: "/dashboard/outils", label: "Boîte à outils JWT/Hash", icone: IconLockAccess },
  { href: "/dashboard/revue-de-code", label: "Mode Revue de Code", icone: IconGauge },
  { href: "/dashboard/certificats", label: "Mes Certificats", icone: IconCertificate },
  { href: "/dashboard/parametres", label: "Paramètres", icone: IconSettings },
];

interface PropsUtilisateur {
  nom: string;
  email: string;
  xp: number;
  rang: string;
  streak: number;
  progresPourcent: number;
  rangSuivant: string | null;
}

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
  const { theme, basculer } = useTheme();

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

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1" aria-label="Navigation du dashboard">
        {NAVIGATION.map(({ href, label, icone: Icone }) => {
          const actif = href === "/dashboard" ? chemin === href : chemin.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={surFermerMobile}
              aria-current={actif ? "page" : undefined}
              title={replie ? label : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                actif
                  ? "bg-[#1769FF] text-white"
                  : "hover:bg-[#1F2937] hover:text-white"
              } ${replie ? "justify-center px-2" : ""}`}
            >
              <Icone size={19} stroke={1.8} className="shrink-0" />
              {!replie && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className={`px-2 pb-2 space-y-2 ${replie ? "flex flex-col items-center" : ""}`}>
        <button
          type="button"
          onClick={basculer}
          className={`w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium hover:bg-[#1F2937] hover:text-white transition-colors ${
            replie ? "justify-center px-2" : ""
          }`}
          aria-label={theme === "sombre" ? "Passer en mode clair" : "Passer en mode sombre"}
        >
          {theme === "sombre" ? <IconSun size={19} stroke={1.8} className="text-[#F59E0B]" /> : <IconMoonStars size={19} stroke={1.8} className="text-[#93C5FD]" />}
          {!replie && <span>{theme === "sombre" ? "Mode clair" : "Mode sombre"}</span>}
        </button>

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
        <span className="text-[#93C5FD] text-xs font-bold flex items-center gap-1">
          <IconBolt size={14} stroke={1.8} />
          {utilisateur.xp} XP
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

      {/* Contenu principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">{children}</main>
        <footer className="px-6 py-4 border-t border-border text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
          <span>FailleLab — Comprenez les failles. Blindez votre code.</span>
          <span>Environnement pédagogique 100 % simulé</span>
        </footer>
      </div>
    </div>
  );
}
