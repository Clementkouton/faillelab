import { redirect } from "next/navigation";
import { obtenirSession, obtenirUtilisateur, rangPourXp } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import ShellDashboard from "@/components/dashboard/shell-dashboard";

export default async function LayoutDashboard({ children }: { children: React.ReactNode }) {
  const session = await obtenirSession();
  if (!session) redirect("/connexion");

  // Repli si la base est momentanément injoignable (cold-start Neon,
  // prévisualisation sans DATABASE_URL) : le shell reste rendu avec un profil
  // dérivé de la session au lieu de renvoyer vers /connexion. En production,
  // la base répond et le profil réel est toujours utilisé.
  const utilisateur = await essayer(() => obtenirUtilisateur(), null);

  const nom = utilisateur?.name ?? session.name;
  const email = utilisateur?.email ?? session.email;
  const xp = utilisateur?.xp ?? 0;
  const rang = rangPourXp(xp);

  return (
    <ShellDashboard
      utilisateur={{
        nom,
        email,
        xp,
        rang: utilisateur?.rank ?? rang.nom,
        streak: utilisateur?.streak ?? 0,
        progresPourcent: rang.progresPourcent,
        rangSuivant: rang.suivant?.nom ?? null,
      }}
    >
      {children}
    </ShellDashboard>
  );
}
