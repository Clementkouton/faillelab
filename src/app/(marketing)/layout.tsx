import NavbarMarketing from "@/components/site/navbar-marketing";
import MotionFooter21st from "@/components/ui/21st/motion-footer-21st";
import { type EntreePalette } from "@/components/ui/21st/command-palette-kbar";
import { chargerCatalogue, PARCOURS_META } from "@/lib/catalogue-cours";
import { obtenirSession } from "@/lib/auth";
import { lireConfigSysteme } from "@/lib/system-config";
import PageMaintenance from "@/components/system/page-maintenance";
import BanniereGlobale from "@/components/system/banniere-globale";
import BandeauMaintenanceAdmin from "@/components/system/bandeau-maintenance-admin";

// ============================================================
// Layout marketing unifié : Navbar (avec palette ⌘K alimentée par
// le catalogue réel des 31 labs) + MotionFooter21st (21st.dev).
// Tous les liens pointent vers des routes réelles (aucun lien mort).
// Mode maintenance : les visiteurs et comptes non-ADMIN voient la page
// dédiée ; les ADMIN naviguent normalement avec un bandeau orange.
// ============================================================

// Charge les 31 labs pour la palette ⌘K, groupés par parcours métier.
// chargerCatalogue intègre déjà un repli statique complet ; le
// try/catch protège en outre contre un échec inattendu de chargement.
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

export default async function LayoutMarketing({ children }: { children: React.ReactNode }) {
  const [session, labs, config] = await Promise.all([
    obtenirSession(),
    chargerLabsPalette(),
    lireConfigSysteme(),
  ]);

  const estAdmin = session?.role === "ADMIN";

  // Page de maintenance dédiée pour tous les visiteurs / non-ADMIN.
  if (config.maintenanceMode && !estAdmin) {
    return (
      <PageMaintenance
        message={config.maintenanceMessage}
        endTime={config.maintenanceEndTime?.toISOString() ?? null}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {estAdmin && config.maintenanceMode && <BandeauMaintenanceAdmin />}
      {config.globalBannerActive && config.globalBannerText && (
        <BanniereGlobale texte={config.globalBannerText} />
      )}
      <NavbarMarketing connecte={Boolean(session)} labs={labs} />

      <main className="flex-1 pt-16">{children}</main>

      <MotionFooter21st />
    </div>
  );
}
