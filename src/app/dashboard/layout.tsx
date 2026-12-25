import { redirect } from "next/navigation";
import { obtenirSession, obtenirUtilisateur, rangPourXp } from "@/lib/auth";
import { estProActif } from "@/lib/subscription";
import { essayer } from "@/lib/db-securise";
import { chargerCatalogue, PARCOURS_META } from "@/lib/catalogue-cours";
import { lireConfigSysteme } from "@/lib/system-config";
import type { EntreePalette } from "@/components/ui/21st/command-palette-kbar";
import ShellDashboard from "@/components/dashboard/shell-dashboard";
import PageMaintenance from "@/components/system/page-maintenance";
import BanniereGlobale from "@/components/system/banniere-globale";
import BandeauMaintenanceAdmin from "@/components/system/bandeau-maintenance-admin";

// Les 31 labs alimentent la palette de commandes ⌘K de la topbar.
// Repli silencieux : palette sans labs si le catalogue est injoignable.
async function chargerLabsPalette(): Promise<EntreePalette[]> {
  try {
    const catalogue = await chargerCatalogue();
    return catalogue.map((lecon) => ({
      titre: lecon.title,
      href: `/dashboard/labs/${lecon.slug}`,
      meta: `+${lecon.xpReward} XP · ${lecon.estimatedMinutes} min`,
      groupe: PARCOURS_META.find((p) => p.category === lecon.category)?.nomCourt ?? "Labs",
    }));
  } catch {
    return [];
  }
}

export default async function LayoutDashboard({ children }: { children: React.ReactNode }) {
  const session = await obtenirSession();
  if (!session) redirect("/connexion");

  const estAdmin = session.role === "ADMIN";

  // Mode maintenance : les comptes non-ADMIN voient la page dédiée, les ADMIN
  // continuent avec un bandeau orange en haut de l'écran.
  const config = await lireConfigSysteme();
  if (config.maintenanceMode && !estAdmin) {
    return (
      <PageMaintenance
        message={config.maintenanceMessage}
        endTime={config.maintenanceEndTime?.toISOString() ?? null}
      />
    );
  }

  // Repli si la base est momentanément injoignable (cold-start Neon,
  // prévisualisation sans DATABASE_URL) : le shell reste rendu avec un profil
  // dérivé de la session au lieu de renvoyer vers /connexion. En production,
  // la base répond et le profil réel est toujours utilisé.
  const utilisateur = await essayer(() => obtenirUtilisateur(), null);

  const nom = utilisateur?.name ?? session.name;
  const email = utilisateur?.email ?? session.email;
  const xp = utilisateur?.xp ?? 0;
  const rang = rangPourXp(xp);

  const labs = await chargerLabsPalette();

  return (
    <>
      {estAdmin && config.maintenanceMode && <BandeauMaintenanceAdmin />}
      {config.globalBannerActive && config.globalBannerText && (
        <BanniereGlobale texte={config.globalBannerText} />
      )}
      <ShellDashboard
        labs={labs}
        utilisateur={{
          nom,
          email,
          xp,
          rang: utilisateur?.rank ?? rang.nom,
          streak: utilisateur?.streak ?? 0,
          progresPourcent: rang.progresPourcent,
          rangSuivant: rang.suivant?.nom ?? null,
          planPro: estProActif(
            utilisateur ?? { role: session.role, plan: "FREE", proExpiresAt: null }
          ),
          estAdmin,
        }}
      >
        {children}
      </ShellDashboard>
    </>
  );
}
