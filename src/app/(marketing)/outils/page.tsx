import type { Metadata } from "next";
import Link from "next/link";
import DecodeurJwt from "@/components/site/decodeur-jwt";
import GenerateurSha256 from "@/components/site/generateur-sha256";
import {
  IconTools,
  IconShieldCheck,
  IconCode,
  IconPackage,
  IconBrandHtml5,
  IconAntennaBars5,
  IconArrowRight,
  IconLock,
} from "@tabler/icons-react";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "Outils SecOps",
  description:
    "Décodeur JWT et générateur SHA-256 utilisables immédiatement, 100 % dans le navigateur. Auditeur de code IA, analyseur de dépendances, générateur CSP/HSTS et simulateur de crise pour les membres.",
  alternates: { canonical: "/outils" },
  openGraph: {
    title: "Outils SecOps",
    description: "Décodeur JWT et générateur SHA-256, 100 % dans le navigateur.",
    url: `${BASE_URL}/outils`,
    siteName: "FailleLab",
    type: "website",
    locale: "fr_FR",
  },
};


const OUTILS_MEMBRES = [
  {
    icone: IconCode,
    titre: "Auditeur de Code Express",
    description:
      "Collez n'importe quel extrait (API, SQL, formulaire React, PHP) : l'IA Groq liste les vulnérabilités par sévérité, explique le vecteur d'attaque et génère la version corrigée, prête à copier.",
    points: ["Rapport de sévérité critique / majeure / mineure", "Correctif commenté ligne par ligne", "Historique de vos audits"],
  },
  {
    icone: IconPackage,
    titre: "Analyseur de Dépendances",
    description:
      "Collez votre package.json ou requirements.txt : détection des dépendances obsolètes, des licences incompatibles et des versions connues pour des CVE publiques.",
    points: ["Cartographie des versions à risque", "Alternatives recommandées", "Priorisation par exposabilité"],
  },
  {
    icone: IconBrandHtml5,
    titre: "Générateur CSP / HSTS",
    description:
      "Produisez une politique Content-Security-Policy et un en-tête HSTS adaptés à votre stack : directives expliquées, modes rapport, pièges courants évités.",
    points: ["CSP niveau 3 commentée", "En-têtes de sécurité complémentaires", "Checklist de déploiement progressif"],
  },
  {
    icone: IconAntennaBars5,
    titre: "Simulateur de Crise SOC",
    description:
      "Un incident simulé se déroule en temps réel (fuite de données, rançongiciel, compromission de jeton) : vous prenez les décisions, le tuteur IA juge votre conduite de crise.",
    points: ["Scénarios inspirés d'incidents réels", "Chronologie et décisions notées", "Rétroaction détaillée par l'IA"],
  },
];

export default function PageOutils() {
  return (
    <div className="border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-3xl mb-10">
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-primary">
            <IconTools size={16} stroke={1.8} />
            Outils SecOps
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
            La boîte à outils du <span className="text-primary">développeur sécurisé</span>
          </h1>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            Deux outils utilisables tout de suite, sans compte, entièrement exécutés dans votre
            navigateur. Les quatre outils membres font dialoguer vos extraits de code avec le
            tuteur IA Groq pour un audit complet.
          </p>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <IconShieldCheck size={15} stroke={1.8} className="text-success" />
            Confidentialité par conception : les outils libres ci-dessous ne transmettent rien —
            vos jetons et vos textes restent dans votre navigateur.
          </p>
        </div>

        {/* Outils libres — interactifs, sans compte */}
        <div className="grid gap-5 lg:grid-cols-2 mb-14">
          <DecodeurJwt />
          <GenerateurSha256 />
        </div>

        {/* Outils membres */}
        <h2 className="flex items-center gap-2 text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
          <IconLock size={24} stroke={1.8} className="text-primary" />
          Outils membres — propulsés par Groq IA
        </h2>
        <p className="text-muted-foreground max-w-2xl mb-8 leading-relaxed">
          Créez un compte gratuit pour débloquer les quatre outils d&apos;audit et d&apos;entraînement
          avancés, connectés au tuteur IA en temps réel.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          {OUTILS_MEMBRES.map(({ icone: Icone, titre, description, points }) => (
            <article
              key={titre}
              className="flex flex-col rounded-xl border border-border bg-surface p-6 hover:border-primary/50 transition-colors"
            >
              <span className="shrink-0 w-11 h-11 rounded-md bg-primary/10 border border-primary/30 flex items-center justify-center mb-4">
                <Icone size={22} stroke={1.7} className="text-primary" />
              </span>
              <h3 className="font-bold mb-1.5">{titre}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
              <ul className="mt-3 space-y-1.5 flex-1">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <IconShieldCheck size={15} stroke={1.8} className="text-success shrink-0 mt-0.5" />
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                href="/inscription"
                className="mt-5 inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors w-fit"
              >
                Essayer gratuitement
                <IconArrowRight size={15} stroke={2} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
