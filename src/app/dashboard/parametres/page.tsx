import { obtenirSession, obtenirUtilisateur } from "@/lib/auth";
import FormulaireParametres from "@/components/dashboard/formulaire-parametres";

export const metadata = { title: "Paramètres" };

export default async function PageParametres() {
  const session = await obtenirSession();
  const utilisateur = await obtenirUtilisateur();
  if (!session || !utilisateur) return null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Paramètres</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          Gérez votre profil, votre mot de passe et votre langage préféré. Vos XP, votre rang et
          votre progression restent intacts.
        </p>
      </header>
      <FormulaireParametres
        nomInitial={utilisateur.name}
        emailInitial={utilisateur.email}
        langageInitial={utilisateur.preferredLang}
      />
    </div>
  );
}
