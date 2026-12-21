import type { Metadata } from "next";
import FormulaireConnexion from "@/components/auth/formulaire-connexion";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à FailleLab pour retrouver vos labs, vos XP et votre progression.",
};

export default async function PageConnexion({
  searchParams,
}: {
  searchParams: Promise<{ redirection?: string; verification?: string }>;
}) {
  const params = await searchParams;
  return (
    <FormulaireConnexion
      redirection={params.redirection}
      verification={params.verification === "ok" ? "ok" : params.verification === "expire" ? "expire" : undefined}
    />
  );
}
