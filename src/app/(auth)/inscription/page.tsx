import type { Metadata } from "next";
import FormulaireInscription from "@/components/auth/formulaire-inscription";

export const metadata: Metadata = {
  title: "Inscription",
  description: "Créez votre compte FailleLab gratuit et commencez votre parcours cybersécurité.",
};

export default function PageInscription() {
  return <FormulaireInscription />;
}
