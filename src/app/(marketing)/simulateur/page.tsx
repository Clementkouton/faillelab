import type { Metadata } from "next";
import SimulateurFailles, { AppelInscriptionSimulateur } from "@/components/site/simulateur-failles";
import { IconFlask, IconShieldCheck } from "@tabler/icons-react";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "Simulateur de failles — sans inscription",
  description:
    "Trois mini-failles jouables immédiatement : injection SQL, XSS réfléchie, IDOR. Inspecteur HTTP en temps réel, 100 % simulé dans votre navigateur, sans créer de compte.",
  alternates: { canonical: "/simulateur" },
  openGraph: {
    title: "Simulateur de failles — sans inscription",
    description: "Trois mini-failles jouables immédiatement : injection SQL, XSS réfléchie, IDOR.",
    url: `${BASE_URL}/simulateur`,
    siteName: "FailleLab",
    type: "website",
    locale: "fr_FR",
  },
};


export default function PageSimulateur() {
  return (
    <div className="border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-3xl mb-10">
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-primary">
            <IconFlask size={16} stroke={1.8} />
            Simulateur — sans inscription
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
            Jouez l&apos;attaquant, <span className="text-primary">sans risque et sans compte</span>
          </h1>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            Trois mini-failles du Top OWASP, jouables immédiatement dans votre navigateur :
            injection SQL, XSS réfléchie et IDOR. Chaque action s&apos;affiche dans l&apos;inspecteur
            HTTP en temps réel, comme dans l&apos;onglet Réseau des DevTools — pour voir exactement ce
            que le serveur reçoit.
          </p>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <IconShieldCheck size={15} stroke={1.8} className="text-success" />
            Environnement 100 % simulé côté client : aucun trafic réseau réel, aucune donnée réelle,
            aucun système tiers — voir la charte sur la page À propos &amp; Éthique.
          </p>
        </div>

        <SimulateurFailles />

        <AppelInscriptionSimulateur />
      </div>
    </div>
  );
}
