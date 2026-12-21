// Fiche publique d'un cours FailleLab (/cours/[slug]) — page marketing
// indexable par les moteurs : résumé, mission, difficulté, XP, durée et
// balisage Schema.org « Course ». Le lab lui-même reste derrière la session
// (/dashboard/labs/[slug]) ; cette fiche sert de porte d'entrée SEO et de
// maillage interne crawlable depuis la landing et le catalogue.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { chargerLeconComplete } from "@/lib/catalogue-cours";
import { obtenirSession } from "@/lib/auth";
import {
  ETIQUETTES_DIFFICULTE,
  COULEURS_DIFFICULTE,
  type Niveau,
} from "@/components/site/donnees-catalogue";
import {
  IconArrowRight,
  IconBulb,
  IconClock,
  IconFlask,
  IconShieldHalf,
  IconTargetArrow,
} from "@tabler/icons-react";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const lecon = await chargerLeconComplete(slug);
  if (!lecon) return { title: "Cours introuvable" };

  const titre = `${lecon.title} — Lab interactif`;
  const description = lecon.summary.length > 155 ? `${lecon.summary.slice(0, 152)}…` : lecon.summary;

  return {
    title: { absolute: titre.slice(0, 60) },
    description,
    alternates: { canonical: `/cours/${lecon.slug}` },
    openGraph: {
      title: titre,
      description,
      url: `${BASE_URL}/cours/${lecon.slug}`,
      siteName: "FailleLab",
      type: "website",
      locale: "fr_FR",
    },
    twitter: {
      card: "summary_large_image",
      title: titre,
      description,
    },
  };
}

export default async function PageCoursFiche({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lecon = await chargerLeconComplete(slug);
  if (!lecon) notFound();

  const session = await obtenirSession();
  const niveau = lecon.difficulty as Niveau;

  // Balisage Schema.org « Course » (skill seo-optimizer, §3).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: lecon.title,
    description: lecon.summary,
    provider: { "@type": "EducationalOrganization", name: "FailleLab", url: BASE_URL },
    inLanguage: "fr",
    educationalLevel: ETIQUETTES_DIFFICULTE[niveau] ?? niveau,
    teaches: lecon.category,
    url: `${BASE_URL}/cours/${lecon.slug}`,
  };

  return (
    <div className="border-b border-border">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        {/* Fil d'Ariane — maillage interne descriptif (skill seo-optimizer, §4). */}
        <nav aria-label="Fil d'Ariane" className="flex items-center gap-2 text-xs text-muted-foreground mb-8">
          <Link href="/" className="hover:text-primary">Accueil</Link>
          <span aria-hidden="true">/</span>
          <Link href="/catalogue" className="hover:text-primary">Catalogue des labs</Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-semibold truncate max-w-[16rem]">{lecon.title}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-xs font-semibold text-primary uppercase tracking-wide">{lecon.category}</span>
          <span className={`text-xs font-bold px-2 py-0.5 rounded border ${COULEURS_DIFFICULTE[niveau] ?? ""}`}>
            {(ETIQUETTES_DIFFICULTE[niveau] ?? niveau).toLowerCase()}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.15]">
          {lecon.title}
        </h1>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-success">
            <IconShieldHalf size={15} stroke={1.8} />
            +{lecon.xpReward} XP
          </span>
          <span className="inline-flex items-center gap-1.5">
            <IconClock size={15} stroke={1.8} />
            {lecon.estimatedMinutes} min
          </span>
          <span className="inline-flex items-center gap-1.5">
            <IconBulb size={15} stroke={1.8} />
            {lecon.nbQuiz} question{lecon.nbQuiz > 1 ? "s" : ""} de validation
          </span>
        </div>

        <p className="mt-6 text-lg text-muted-foreground leading-relaxed">{lecon.summary}</p>

        {lecon.content?.mission ? (
          <div className="mt-8 rounded-lg border-2 border-danger/50 bg-danger/5 p-6">
            <h2 className="flex items-center gap-2 font-bold text-danger mb-2">
              <IconTargetArrow size={18} stroke={1.8} />
              Mission Red Team
            </h2>
            <p className="text-sm text-foreground/90 leading-relaxed">{lecon.content.mission}</p>
          </div>
        ) : null}

        <div className="mt-8 rounded-lg border border-border bg-surface p-6">
          <h2 className="flex items-center gap-2 font-bold mb-2">
            <IconFlask size={18} stroke={1.8} className="text-primary" />
            Déroulé du lab
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Attaque guidée sur un faux site (.local), analyse de la requête sous le capot,
            puis correction du code vulnérable dans votre langage — validée par une
            batterie de tests. Un tuteur IA répond à vos questions à chaque étape.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {session ? (
            <Link
              href={`/dashboard/labs/${lecon.slug}`}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold px-6 py-3 rounded-md text-sm transition-colors"
            >
              Lancer le lab
              <IconArrowRight size={16} stroke={2} />
            </Link>
          ) : (
            <Link
              href="/inscription"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold px-6 py-3 rounded-md text-sm transition-colors"
            >
              Créer un compte pour lancer ce lab
              <IconArrowRight size={16} stroke={2} />
            </Link>
          )}
          <Link
            href="/catalogue"
            className="inline-flex items-center gap-2 border border-border font-semibold px-6 py-3 rounded-md text-sm hover:bg-surface transition-colors"
          >
            Voir les autres labs
          </Link>
        </div>
      </article>
    </div>
  );
}
