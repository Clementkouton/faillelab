import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import CatalogueExplorateur from "@/components/site/catalogue-explorateur";
import {
  CATALOGUE_COMPLET,
  MAP_CATEGORIES_DB,
  MODULES_FONDAMENTAUX,
  type ModuleCatalogue,
} from "@/components/site/donnees-catalogue";
import { IconArrowRight, IconSparkles } from "@tabler/icons-react";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "Catalogue complet des laboratoires OWASP & IA",
  description:
    "Tous les labs FailleLab : injection SQL, XSS, CSRF, IDOR, hachage de mots de passe, sécurité des LLM, webhooks HMAC & SSRF, JWT. Recherche instantanée, filtres par difficulté et par catégorie.",
  alternates: { canonical: "/catalogue" },
  openGraph: {
    title: "Catalogue complet des laboratoires OWASP & IA",
    description:
      "Injection SQL, XSS, CSRF, IDOR, sécurité des LLM : filtrez par difficulté et par catégorie.",
    url: `${BASE_URL}/catalogue`,
    siteName: "FailleLab",
    type: "website",
    locale: "fr_FR",
  },
};

export default async function PageCatalogue() {
  // Leçons publiées en base (Neon) + enrichissement par les données locales
  // (prérequis, compétences). En cas d'indisponibilité de la base, la grille
  // de repli garantit toujours l'affichage des 6 modules fondamentaux.
  let modules: ModuleCatalogue[] = CATALOGUE_COMPLET;

  try {
    const lecons = await prisma.lesson.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      select: {
        slug: true,
        title: true,
        category: true,
        difficulty: true,
        xpReward: true,
        estimatedMinutes: true,
        summary: true,
      },
    });

    if (lecons.length > 0) {
      const fondamentaux = lecons.map((lecon) => {
        const enrichi = MODULES_FONDAMENTAUX.find((m) => m.slug === lecon.slug);
        return {
          slug: lecon.slug,
          titre: lecon.title,
          categorie: MAP_CATEGORIES_DB[lecon.category] ?? lecon.category,
          difficulte: lecon.difficulty as ModuleCatalogue["difficulte"],
          xp: lecon.xpReward,
          minutes: lecon.estimatedMinutes,
          resume: lecon.summary,
          prerequis: enrichi?.prerequis ?? "Aucun prérequis.",
          competences:
            enrichi?.competences ?? ["Attaque guidée, analyse de la faille et correction commentée."],
          disponible: true,
        };
      });
      // Les modules avancés (parcours membre) restent affichés après les fondamentaux.
      modules = [...fondamentaux, ...CATALOGUE_COMPLET.filter((m) => !m.disponible)];
    }
  } catch {
    // Base indisponible : la solution de repli complète s'affiche telle quelle.
  }

  // Balisage Schema.org « ItemList » de tous les cours (skill seo-optimizer, §3) :
  // chaque entrée pointe vers la fiche publique /cours/[slug].
  const jsonLdCatalogue = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Catalogue des laboratoires FailleLab",
    inLanguage: "fr",
    itemListElement: modules.map((module, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Course",
        name: module.titre,
        description: module.resume,
        url: `${BASE_URL}/cours/${module.slug}`,
        provider: { "@type": "EducationalOrganization", name: "FailleLab", url: BASE_URL },
        inLanguage: "fr",
      },
    })),
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdCatalogue) }}
      />

      <header className="max-w-3xl mb-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 text-primary text-xs font-semibold px-3.5 py-1.5">
          <IconSparkles size={14} stroke={1.8} />
          Attaque → Analyse → Défense → IA, sur chaque module
        </span>
        <h1 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
          Catalogue complet des <span className="text-primary">laboratoires OWASP & IA</span>
        </h1>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
          Chaque lab suit le cycle FailleLab : exploitez la faille dans un environnement simulé,
          analysez-la sous le capot, corrigez le code dans votre langage et validez vos acquis par
          un quiz avec le tuteur IA Groq.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Les 6 labs fondamentaux sont jouables dès la création d&apos;un compte —{" "}
          <Link href="/inscription" className="text-primary font-semibold hover:underline">
            c&apos;est gratuit
            <IconArrowRight size={13} stroke={2} className="inline ml-0.5" />
          </Link>
        </p>
      </header>

      <CatalogueExplorateur modules={modules} />
    </div>
  );
}
