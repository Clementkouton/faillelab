import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PARCOURS_META } from "@/lib/catalogue-cours";
import CyberShaderArt from "@/components/cyber-shader-art";
import MiniLabSqli from "@/components/site/mini-lab-sqli";
import FaqAccordeon from "@/components/site/faq-accordeon";
import SimulateurImpact from "@/components/site/simulateur-impact";
import AnimatedHeroTextRotate from "@/components/ui/21st/animated-hero-text-rotate";
import LogoCloudMarquee from "@/components/ui/21st/logo-cloud-marquee";
import BentoFeaturesGrid from "@/components/ui/21st/bento-features-grid";
import InteractiveCodeAccordion from "@/components/ui/21st/interactive-code-accordion";
import {
  IconFlask,
  IconRocket,
  IconArrowRight,
  IconSparkles,
  IconUserShield,
  IconDatabase,
  IconBrowserCheck,
  IconKey,
  IconApi,
  IconRobot,
} from "@tabler/icons-react";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

// Métadonnées SEO dédiées (skill seo-optimizer, §1) : title absolute pour
// éviter la redondance « | FailleLab » déjà portée par le titre lui-même.
export const metadata: Metadata = {
  title: { absolute: "FailleLab — Labs de cybersécurité web avec tuteur IA" },
  description:
    "Attaquez des faux sites, analysez la faille sous le capot, corrigez le code : 31 labs OWASP guidés par un tuteur IA. Gratuit, sans carte bancaire.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "FailleLab — Labs de cybersécurité web avec tuteur IA",
    description:
      "31 labs interactifs Red Team / Blue Team avec tuteur IA en temps réel. Gratuit pour commencer.",
    url: BASE_URL,
    siteName: "FailleLab",
    type: "website",
    locale: "fr_FR",
  },
  twitter: {
    card: "summary_large_image",
    title: "FailleLab — Labs de cybersécurité web avec tuteur IA",
    description:
      "31 labs interactifs Red Team / Blue Team avec tuteur IA en temps réel. Gratuit pour commencer.",
  },
};

// Données structurées Schema.org (skill seo-optimizer, §3) : WebSite +
// EducationalOrganization sur la page d'accueil.
const JSON_LD_ACCUEIL = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "FailleLab",
      url: BASE_URL,
      inLanguage: "fr",
      description:
        "Plateforme éducative francophone de cybersécurité web : labs interactifs et tuteur IA.",
    },
    {
      "@type": "EducationalOrganization",
      name: "FailleLab",
      url: BASE_URL,
      description:
        "Formation pratique à la sécurité des applications web : attaque simulée, analyse, correction et tuteur IA.",
      areaServed: "FR",
      knowsAbout: [
        "OWASP Top 10",
        "Injection SQL",
        "XSS",
        "CSRF",
        "IDOR",
        "Sécurité des LLM",
      ],
    },
  ],
};

// Icônes des 5 Parcours Métiers (aperçu accueil, 31 labs).
const ICONES_PARCOURS = [IconDatabase, IconBrowserCheck, IconKey, IconApi, IconRobot];

export default async function PageMarketing() {
  // Catalogue en direct depuis la base Neon ; en cas d'indisponibilité,
  // l'aperçu des parcours s'affiche quand même (compteurs à 0, liens OK).
  let lecons: {
    slug: string;
    title: string;
    category: string;
    difficulty: string;
    xpReward: number;
    estimatedMinutes: number;
    summary: string;
  }[] = [];

  try {
    lecons = await prisma.lesson.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      select: { slug: true, title: true, category: true, difficulty: true, xpReward: true, estimatedMinutes: true, summary: true },
    });
  } catch {
    lecons = [];
  }

  // Agrégation des 31 labs par parcours métier : compteur + 3 extraits de titres.
  const parcours = PARCOURS_META.map((meta, i) => {
    const labs = lecons.filter((l) => l.category === meta.category);
    return {
      numero: meta.numero,
      nomCourt: meta.nomCourt,
      icone: ICONES_PARCOURS[i],
      nb: labs.length,
      extraits: labs.slice(0, 3).map((l) => l.title),
    };
  });
  const totalLabs = parcours.reduce((somme, p) => somme + p.nb, 0);

  return (
    <div>
      {/* Données structurées Schema.org (WebSite + EducationalOrganization). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_ACCUEIL) }}
      />

      {/* ---------------- HERO (compact : aucun espace vide au-dessus) ---------------- */}
      <section className="relative overflow-hidden pt-12 pb-16 md:pt-16 md:pb-20 border-b border-border">
        {/* Décor géométrique CyberShaderArt en arrière-plan absolu (z-0),
            symétrique de part et d'autre du texte (z-10 au-dessus). */}
        <CyberShaderArt
          variante="hero"
          className="pointer-events-none absolute inset-y-0 z-0 hidden lg:block left-0 top-8 w-56 opacity-90"
        />
        <CyberShaderArt
          variante="hero"
          className="pointer-events-none absolute inset-y-0 z-0 hidden lg:block right-0 top-8 w-56 opacity-90 scale-x-[-1]"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 text-primary text-xs font-semibold px-3.5 py-1.5">
            <IconSparkles size={14} stroke={1.8} />
            Plateforme éducative 100 % francophone — tuteur IA Groq en temps réel
          </span>

          {/* AnimatedHeroTextRotate (21st.dev) : rotation fluide des termes
              techniques encadrés en #1769FF, directement dans le titre. */}
          <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
            Attaquez. Analysez.{" "}
            <span className="text-primary">Blindez votre code.</span>
            <span className="mt-5 block text-xl sm:text-2xl lg:text-3xl font-bold leading-snug text-foreground">
              Au programme :
              <AnimatedHeroTextRotate />
            </span>
          </h1>

          <p className="mt-5 text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
            Apprenez la cybersécurité web comme un professionnel : attaquez des faux sites,
            analysez la faille sous le capot, corrigez le code dans votre langage — avec un
            tuteur IA qui vous guide à chaque étape.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/inscription"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-6 py-3.5 rounded-md text-base transition-colors"
            >
              <IconRocket size={19} stroke={1.8} />
              Commencer gratuitement
            </Link>
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-2 border border-border font-semibold px-6 py-3.5 rounded-md text-base hover:bg-surface transition-colors"
            >
              <IconFlask size={19} stroke={1.8} className="text-primary" />
              Explorer les 31 labs
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Sans carte bancaire — le premier lab se joue sans même créer de compte.
          </p>

          {/* Mini-lab jouable */}
          <div id="mini-lab" className="mt-12 scroll-mt-24">
            <div className="flex items-center justify-center gap-2 mb-5">
              <span className="h-px w-10 bg-primary" aria-hidden="true" />
              <p className="text-xs font-bold tracking-widest uppercase text-muted-foreground">
                Mini-lab jouable maintenant — injection SQL en 10 secondes
              </p>
              <span className="h-px w-10 bg-primary" aria-hidden="true" />
            </div>
            <MiniLabSqli />
          </div>
        </div>
      </section>

      {/* ---------------- LOGO CLOUD MARQUEE (21st.dev) ---------------- */}
      <LogoCloudMarquee />

      {/* ---------------- BENTO FEATURES GRID (21st.dev) ---------------- */}
      <section className="border-b border-border bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-center">
            Le cycle FailleLab : <span className="text-primary">Attaque → Analyse → Défense → IA</span>
          </h2>
          <p className="mt-3 text-center text-muted-foreground max-w-2xl mx-auto">
            Une pédagogie complète inspirée des méthodologies Red Team / Blue Team,
            et des outils SecOps réels pour ancrer les réflexes.
          </p>
          <div className="mt-10">
            <BentoFeaturesGrid />
          </div>
        </div>
      </section>

      {/* ---------------- APERÇU DES 5 PARCOURS MÉTIERS (31 labs) ---------------- */}
      <section id="catalogue" className="border-b border-border bg-surface scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                5 parcours métiers, <span className="text-primary">{totalLabs} labs</span>
              </h2>
              <p className="mt-3 text-muted-foreground leading-relaxed">
                Des injections SQL aux attaques sur les LLM : chaque parcours couvre une famille
                de failles OWASP, du premier payload à la correction sécurisée.
              </p>
            </div>
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-2 text-primary font-semibold hover:underline"
            >
              Explorer le catalogue complet
              <IconArrowRight size={16} stroke={2} />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {parcours.map(({ numero, nomCourt, icone: Icone, nb, extraits }) => (
              <Link
                key={numero}
                href={`/catalogue?parcours=${numero}`}
                className="group flex flex-col rounded-lg border border-border bg-background p-5 hover:border-primary transition-colors"
              >
                <span className="inline-flex w-10 h-10 rounded-md bg-primary/10 border border-primary/30 items-center justify-center mb-3 transition-colors group-hover:bg-primary">
                  <Icone size={20} stroke={1.7} className="text-primary transition-colors group-hover:text-white" />
                </span>
                <h3 className="font-bold leading-snug group-hover:text-primary transition-colors">
                  {nomCourt}
                </h3>
                <p className="mt-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {nb} lab{nb > 1 ? "s" : ""}
                </p>
                {extraits.length > 0 && (
                  <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground leading-snug flex-1">
                    {extraits.map((extrait) => (
                      <li key={extrait} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1 w-1 rounded-full bg-primary shrink-0" aria-hidden="true" />
                        <span className="line-clamp-2">{extrait}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Voir les labs
                  <IconArrowRight size={14} stroke={2} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- INTERACTIVE CODE ACCORDION (21st.dev) ---------------- */}
      <section className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Votre correctif, <span className="text-primary">dans votre langage</span>
            </h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              Cliquez sur un langage pour déployer instantanément sa carte : comparaison côte à
              côte du code vulnérable et du code sécurisé en Node.js, PHP, Python et Java.
            </p>
          </div>
          <InteractiveCodeAccordion />
        </div>
      </section>

      {/* ---------------- SIMULATEUR D'IMPACT ---------------- */}
      <section id="impact" className="border-b border-border scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Calculez votre <span className="text-primary">montée en compétence AppSec</span>
            </h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              Déplacez les deux curseurs : le simulateur estime en temps réel le nombre de
              vulnérabilités critiques évitées chaque année et le temps nécessaire pour boucler
              le parcours fondamental — puis l&apos;obtention de votre certificat.
            </p>
          </div>
          <SimulateurImpact />
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section id="faq" className="border-b border-border scroll-mt-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-center mb-3">
            Questions <span className="text-primary">fréquentes</span>
          </h2>
          <p className="text-center text-muted-foreground mb-10">
            Tout ce qu&apos;il faut savoir avant de commencer.
          </p>
          <FaqAccordeon />
        </div>
      </section>

      {/* ---------------- CTA FINAL ---------------- */}
      <section>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="relative overflow-hidden rounded-xl border-2 border-primary bg-[#111827] px-6 py-12 sm:px-12 text-center">
            {/* Décor géométrique en arrière-plan absolu du panneau (parent déjà relative overflow-hidden) */}
            <CyberShaderArt variante="cta" className="absolute inset-0" />
            <div className="relative z-10">
              <IconUserShield size={40} stroke={1.4} className="text-[#1769FF] mx-auto mb-5" />
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Prêt à passer du côté <span className="text-[#1769FF]">Blinde</span> du code ?
              </h2>
              <p className="mt-3 text-[#9CA3AF] max-w-xl mx-auto leading-relaxed">
                Créez votre compte, gagnez des XP à chaque lab, gravissez les rangs de
                Script Kiddie à Architecte SecOps et obtenez votre certificat vérifiable.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/inscription"
                  className="inline-flex items-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white font-semibold px-7 py-3.5 rounded-md text-base transition-colors"
                >
                  Créer mon compte gratuit
                  <IconArrowRight size={18} stroke={2} />
                </Link>
                <Link
                  href="/connexion"
                  className="inline-flex items-center gap-2 border border-[#374151] text-white font-semibold px-7 py-3.5 rounded-md text-base hover:bg-[#1F2937] transition-colors"
                >
                  J&apos;ai déjà un compte
                </Link>
              </div>
              <p className="mt-6 text-xs text-[#6B7280]">
                Compte de démonstration : demo@faillelab.fr / Demo1234!
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
