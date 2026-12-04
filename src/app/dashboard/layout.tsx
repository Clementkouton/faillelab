import { redirect } from "next/navigation";
import { obtenirSession, obtenirUtilisateur, rangPourXp } from "@/lib/auth";
import ShellDashboard from "@/components/dashboard/shell-dashboard";

export default async function LayoutDashboard({ children }: { children: React.ReactNode }) {
  const session = await obtenirSession();
  if (!session) redirect("/connexion");

  const utilisateur = await obtenirUtilisateur();
  if (!utilisateur) redirect("/connexion");

  const rang = rangPourXp(utilisateur.xp);

  return (
    <ShellDashboard
      utilisateur={{
        nom: utilisateur.name,
        email: utilisateur.email,
        xp: utilisateur.xp,
        rang: utilisateur.rank,
        streak: utilisateur.streak,
        progresPourcent: rang.progresPourcent,
        rangSuivant: rang.suivant?.nom ?? null,
      }}
    >
      {children}
    </ShellDashboard>
  );
}
