import type { Metadata } from "next";
import Link from "next/link";
import {
  IconScale,
  IconShieldCheck,
  IconShieldLock,
  IconHeartHandshake,
  IconEye,
  IconGavel,
  IconServerOff,
  IconBug,
  IconTrophy,
  IconMail,
  IconArrowRight,
  IconUserShield,
  IconSandbox,
  IconAlertOctagon,
} from "@tabler/icons-react";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "À propos & Éthique",
  description:
    "Charte éthique FailleLab : cadre légal, isolation technique des simulations, bug bounty interne et Hall of Fame des contributeurs.",
  alternates: { canonical: "/ethique-securite" },
  openGraph: {
    title: "À propos & Éthique",
    description: "Charte éthique FailleLab : cadre légal, isolation technique des simulations, bug bounty interne.",
    url: `${BASE_URL}/ethique-securite`,
    siteName: "FailleLab",
    type: "website",
    locale: "fr_FR",
  },
};


const PRINCIPES = [
  {
    icone: IconShieldCheck,
    titre: "Apprentissage uniquement",
    texte:
      "Toute technique présentée sur FailleLab sert exclusivement à comprendre comment une faille fonctionne et comment la corriger. Aucune fonctionnalité ne vise l'exploitation de systèmes réels.",
  },
  {
    icone: IconHeartHandshake,
    titre: "Zéro dégât, zéro donnée réelle",
    texte:
      "Les noms d'entreprises, de personnes et les données manipulées dans les labs sont fictifs. Aucune donnée personnelle réelle n'est collectée ni affichée dans les simulations.",
  },
  {
    icone: IconEye,
    titre: "Transparence pédagogique",
    texte:
      "Chaque payload, chaque requête et chaque correctif est commenté : vous voyez toujours ce qui se passe et pourquoi. Le tuteur IA explique chaque étape plutôt que de la masquer.",
  },
  {
    icone: IconShieldLock,
    titre: "Défense d'abord",
    texte:
      "Le cœur du parcours est le mode Défense : requêtes préparées, échappement contextuel, jetons anti-CSRF, contrôle d'autorisation. Attaquer sert uniquement à mieux défendre.",
  },
];

const GARANTIES_TECHNIQUES = [
  "Les trois mini-failles publiques et les labs s'exécutent entièrement dans votre navigateur : aucune requête HTTP n'est émise vers des tiers.",
  "L'inspecteur HTTP affiche des requêtes SIMULÉES : les statuts et réponses sont produits localement par le scénario, jamais par un serveur cible.",
  "Les faux domaines utilisent l'extension .local (orion-corp.fr de démonstration, blog.faillelab.local, logiconat.local) qui ne pointe vers aucun système réel.",
  "Aucun code de payload n'est exécuté : les scripts injectés dans les exercices XSS sont affichés comme du texte et leur « exécution » est une mise en scène scriptée côté client.",
  "Les données (factures, cookies, sessions) affichées dans les scénarios sont des fixtures statiques embarquées dans la page.",
];

const REGLES_BUGBOUNTY = [
  {
    titre: "Périmètre",
    texte: "Les propriétés en ligne de FailleLab (site public, application, API). Les labs eux-mêmes sont des cibles simulées : leurs « failles » sont intentionnelles et hors périmètre.",
  },
  {
    titre: "Autorisé",
    texte: "Revue manuelle du code client, analyse des requêtes dans les DevTools de votre propre navigateur, tests sur vos propres comptes.",
  },
  {
    titre: "Interdit",
    texte: "Tout test automatisé massif (fuzzing, scan de vulnérabilités), toute charge excessive, toute tentative d'accès aux comptes d'autres utilisateurs ou à l'infrastructure.",
  },
  {
    titre: "Récompense",
    texte: "Crédit dans le Hall of Fame, badges XP exclusifs (à partir de 500 XP) et statut de Contributeur Sécurité sur votre portfolio public si vous le souhaitez.",
  },
];

export default function PageEthiqueSecurite() {
  return (
    <div className="border-b border-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-14">
        {/* En-tête */}
        <header className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-primary">
            <IconScale size={16} stroke={1.8} />
            À propos & Éthique
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
            Apprendre la sécurité, <span className="text-primary">sans jamais créer de victime</span>
          </h1>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            FailleLab enseigne les failles web pour en construire la défense. Cette page décrit
            notre charte éthique, le cadre légal dans lequel la plateforme s&apos;inscrit, les
            garanties techniques qui isolent les simulations, et les règles de notre bug bounty
            interne.
          </p>
        </header>

        {/* Charte éthique */}
        <section>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight mb-2">
            <IconShieldCheck size={24} stroke={1.8} className="text-primary" />
            Charte éthique
          </h2>
          <p className="text-muted-foreground max-w-3xl mb-6 leading-relaxed">
            Quatre principes non négociables régissent chaque lab, chaque outil et chaque
            scénario de la plateforme.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {PRINCIPES.map(({ icone: Icone, titre, texte }) => (
              <article key={titre} className="rounded-xl border border-border bg-surface p-6">
                <Icone size={24} stroke={1.7} className="text-primary mb-3" />
                <h3 className="font-bold mb-1.5">{titre}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{texte}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Cadre légal */}
        <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight mb-2">
            <IconGavel size={24} stroke={1.8} className="text-primary" />
            Cadre légal
          </h2>
          <div className="space-y-4 text-sm text-muted-foreground leading-relaxed max-w-3xl">
            <p>
              En France, l&apos;accès ou le maintien frauduleux dans un système de traitement
              automatisé de données, l&apos;altération de leur contenu et l&apos;introduction
              frauduleuse de données sont des délits punis par les{" "}
              <strong className="text-foreground">articles 323-1 à 323-7 du Code pénal</strong>
              (&quot;atteintes aux systèmes de traitement automatisé de données&quot;), avec des peines
              pouvant atteindre plusieurs années d&apos;emprisonnement et de lourdes amendes —
              aggravées lorsque le système appartient à un État ou relève d&apos;une infrastructure
              vitale.
            </p>
            <p>
              Le{" "}
              <strong className="text-foreground">RGPD (règlement UE 2016/679)</strong> encadre
              parallèlement toute manipulation de données personnelles : extraire, exfiltrer ou
              réutiliser des données d&apos;un système sans base légale est une violation, indépendante
              de la faille exploitée. Les législations de la plupart des pays prévoient des
              dispositions similaires (Computer Fraud and Abuse Act aux États-Unis, Computer Misuse
              Act au Royaume-Uni).
            </p>
            <p className="flex items-start gap-2 rounded-md border border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#92400E] dark:text-[#FCD34D] p-3">
              <IconAlertOctagon size={17} stroke={1.8} className="shrink-0 mt-0.5" />
              <span>
                Règle d&apos;or : n&apos;utilisez les techniques décrites ici QUE sur des systèmes qui
                vous appartiennent, ou avec une autorisation écrite explicite de leur propriétaire
                (contrat de test d&apos;intrusion, bug bounty avec périmètre défini).
              </span>
            </p>
          </div>
        </section>

        {/* Isolement technique */}
        <section>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight mb-2">
            <IconSandbox size={24} stroke={1.8} className="text-primary" />
            Isolement technique des simulations
          </h2>
          <p className="text-muted-foreground max-w-3xl mb-6 leading-relaxed">
            Les exercices de FailleLab sont des mises en scène pédagogiques exécutées côté client.
            Voici, sans jargon, les garanties qui font qu&apos;aucune simulation ne peut toucher un
            système réel.
          </p>
          <ul className="rounded-xl border border-border bg-surface p-6 space-y-3">
            {GARANTIES_TECHNIQUES.map((garantie, index) => (
              <li key={index} className="flex items-start gap-3 text-sm leading-relaxed">
                <IconServerOff size={17} stroke={1.8} className="text-success shrink-0 mt-0.5" />
                <span className="text-muted-foreground">{garantie}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Bug bounty interne */}
        <section className="rounded-xl border-2 border-primary/40 bg-primary/5 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight mb-2">
            <IconBug size={24} stroke={1.8} className="text-primary" />
            Bug bounty interne
          </h2>
          <p className="text-muted-foreground max-w-3xl mb-6 leading-relaxed">
            Vous trouvez une vraie faille dans FailleLab lui-même ? Nous appliquons ce que nous
            enseignons : signalez-la, nous la corrigeons et vous en créditons publiquement (si vous
            le souhaitez).
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {REGLES_BUGBOUNTY.map(({ titre, texte }) => (
              <article key={titre} className="rounded-lg border border-border bg-background p-5">
                <h3 className="font-bold text-sm uppercase tracking-wide text-primary mb-1.5">{titre}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{texte}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 flex flex-wrap items-center gap-2 text-sm">
            <IconMail size={17} stroke={1.8} className="text-primary" />
            Signalement :{" "}
            <a
              href="mailto:security@faillelab.fr"
              className="font-semibold text-primary hover:underline"
            >
              security@faillelab.fr
            </a>
            <span className="text-muted-foreground">— réponse sous 5 jours ouvrés, clés PGP sur demande.</span>
          </p>
        </section>

        {/* Hall of Fame */}
        <section>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight mb-2">
            <IconTrophy size={24} stroke={1.8} className="text-primary" />
            Hall of Fame des contributeurs
          </h2>
          <p className="text-muted-foreground max-w-3xl mb-6 leading-relaxed">
            Les personnes qui ont signalé une faille, corrigé un scénario ou amélioré le contenu
            pédagogique sont honorées ici, avec leur accord.
          </p>
          <div className="rounded-xl border border-border bg-surface overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background text-left">
                  <th className="px-5 py-3 font-bold">Contributeur</th>
                  <th className="px-5 py-3 font-bold">Année</th>
                  <th className="px-5 py-3 font-bold">Contribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <IconUserShield size={16} stroke={1.8} className="text-primary" />
                      Demo
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground">2025</td>
                  <td className="px-5 py-3.5 text-muted-foreground">
                    Profil de démonstration — premier portfolio SecOps public de la plateforme.
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-muted-foreground" colSpan={3}>
                    Liste en cours de constitution — soyez le prochain : signalez une faille, proposez
                    un lab ou corrigez un scénario, et rejoignez le Hall of Fame.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* CTA */}
        <section className="rounded-xl border border-border bg-background p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="font-extrabold text-lg">Prêt à pratiquer dans un cadre sain ?</h2>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              Créez votre compte et entraînez-vous dans un environnement 100 % simulé, pensé pour
              la défense.
            </p>
          </div>
          <Link
            href="/inscription"
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-6 py-3.5 rounded-md transition-colors"
          >
            Commencer gratuitement
            <IconArrowRight size={17} stroke={2} />
          </Link>
        </section>
      </div>
    </div>
  );
}
