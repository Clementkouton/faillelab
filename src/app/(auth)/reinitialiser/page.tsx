import type { Metadata } from "next";
import FormulaireReinitialisation from "@/components/auth/formulaire-reinitialisation";

export const metadata: Metadata = {
  title: "Réinitialisation du mot de passe",
  description: "Définissez un nouveau mot de passe à partir du lien de réinitialisation.",
};

export default async function PageReinitialiser({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  return <FormulaireReinitialisation token={params.token ?? ""} />;
}
