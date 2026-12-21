import type { Metadata } from "next";
import FormulaireMotDePasseOublie from "@/components/auth/formulaire-mot-de-passe-oublie";

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  description: "Recevez un lien de réinitialisation de mot de passe par e-mail.",
};

export default function PageMotDePasseOublie() {
  return <FormulaireMotDePasseOublie />;
}
