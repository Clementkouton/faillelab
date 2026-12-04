import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { rangPourXp } from "@/lib/auth";
import MiniLabSqli from "@/components/site/mini-lab-sqli";
import OngletsLangages from "@/components/site/onglets-langages";
import FaqAccordeon from "@/components/site/faq-accordeon";
import {
  IconFlask,
  IconShieldHalf,
  IconRocket,
  IconBulb,
  IconTargetArrow,
  IconEye,
  IconWrench,
  IconBrain,
  IconCode,
  IconFileText,
  IconCertificate,
  IconArrowRight,
  IconSparkles,
  IconLockAccess,
  IconGauge,
  IconUserShield,
} from "@tabler/icons-react";

const COULEUR_DIFFICULTE: Record<string, string> = {
  DEBUTANT: "text-success border-success/50 bg-success/10",
  INTERMEDIAIRE: "text-[#F59E0B] border-[#F59E0B]/50 bg-[#F59E0B]/10",
  AVANCE: "text-danger border-danger/50 bg-danger/10",
};

const CYCLE = [
  {
    icone: IconTargetArrow,
    titre: "1. Attaque",
    description: "Jouez le rôle du Red Team : exploitez la faille sur un faux site, avec un inspecteur HTTP en direct.",
    couleur: "text-danger",
  },
  {
    icone: IconEye,
    titre: "2. Analyse",
    description: "Regardez sous le capot : la requête SQL ou le DOM modifié s'affiche ligne par ligne, payload surligné en rouge.",
    couleur: "text-[#F59E0B]",
  },
  {
    icone: IconWrench,
    titre: "3. Défense",
    description: "Blue Team : corrigez le code vulnérable dans Monaco Editor et validez votre correctif par une batterie de tests.",
    couleur: "text-primary",
  },
  {
    icone: IconBrain,
    titre: "4. IA Groq",
    description: "Un tuteur IA en temps réel explique vos payloads, donne des indices à 3 niveaux et audite votre code.",
    couleur: "text-success",
  },
];

const OUTILS = [
  {
    icone: IconCode,
    titre: "Auditeur de Code Express",
    description:
      "Collez n'importe quel extrait (API, SQL, formulaire React, PHP) : l'IA Groq liste les vulnérabilités par sévérité et génère la version corrigée, prête à copier.",
  },
  {
    icone: IconGauge,
    titre: "Mode Revue de Code",
    description:
      "Jeu réflexe chronométré : trouvez la ligne vulnérable dans un fichier réaliste. Chaque bonne réponse rapide rapporte des XP bonus.",
  },
  {
    icone: IconLockAccess,
    titre: "Boîte à Outils JWT & Hash",
    description:
      "Décodeur JWT avec détection des mauvaises configurations (alg: none), encodage Base64/URL/HTML et génération de hashs SHA-256 côté client.",
  },
  {
    icone: IconCertificate,
    titre: "Certificats vérifiables",
    description:
      "Terminez les 6 modules du parcours fondamental et obtenez un certificat imprimable en PDF, avec un lien public de vérification pour les recruteurs.",
  },
];

export default async function PageMarketing() {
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

  return (
    <div>
      {/* ---------------- HERO ---------------- */}
      <section className="relative border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 text-primary text-xs font-semibold px-3.5 py-1.5">
              <IconSparkles size={14} stroke={1.8} />
              Plateforme éducative 100 % francophone — tuteur IA Groq en temps réel
            </span>
            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Comprenez les failles. {" "}
              <span className="text-primary">Blindez votre code.</span>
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
                href="#catalogue"
                className="inline-flex items-center gap-2 border border-border font-semibold px-6 py-3.5 rounded-md text-base hover:bg-surface transition-colors"
              >
                <IconFlask size={19} stroke={1.8} className="text-primary" />
                Explorer le catalogue
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Sans carte bancaire — le premier lab se joue sans même créer de compte.
            </p>
          </div>

          {/* Mini-lab jouable */}
          <div id="simulateur" className="mt-12 max-w-5xl mx-auto scroll-mt-24">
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

      {/* ---------------- CYCLE PÉDAGOGIQUE ---------------- */}
      <section className="border-b border-border bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-center">
            Le cycle FailleLab : <span className="text-primary">Attaque → Analyse → Défense → IA</span>
          </h2>
          <p className="mt-3 text-center text-muted-foreground max-w-2xl mx-auto">
            Chaque lab suit le même rituel éprouvé, inspiré des méthodologies Red Team / Blue Team.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CYCLE.map(({ icone: Icone, titre, description, couleur }) => (
              <div key={titre} className="rounded-lg border border-border bg-background p-6 hover:border-primary/50 transition-colors">
                <Icone size={28} stroke={1.6} className={`${couleur} mb-4`} />
                <h3 className="font-bold mb-2">{titre}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- CORRECTIFS PAR LANGAGE ---------------- */}
      <section className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Votre correctif, <span className="text-primary">dans votre langage</span>
            </h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              Comparaison côte à côte du code vulnérable et du code sécurisé — le même correctif
              présenté en Node.js, PHP, Python et Java avec coloration syntaxique propre.
            </p>
          </div>
          <OngletsLangages />
        </div>
      </section>

      {/* ---------------- CATALOGUE ---------------- */}
      <section id="catalogue" className="border-b border-border bg-surface scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Catalogue des <span className="text-primary">failles</span>
              </h2>
              <p className="mt-3 text-muted-foreground leading-relaxed">
                Le parcours fondamental OWASP : 6 labs interactifs, du contournement
                d&apos;authentification à la sécurité des assistants IA.
              </p>
            </div>
            <Link
              href="/inscription"
              className="inline-flex items-center gap-2 text-primary font-semibold hover:underline"
            >
              Débloquer tous les labs
              <IconArrowRight size={16} stroke={2} />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lecons.map((lecon) => (
              <Link
                key={lecon.slug}
                href={`/dashboard/labs/${lecon.slug}`}
                className="group flex flex-col rounded-lg border border-border bg-background p-5 hover:border-primary transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {lecon.category}
                  </span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded border ${COULEUR_DIFFICULTE[lecon.difficulty] ?? ""}`}>
                    {lecon.difficulty.toLowerCase()}
                  </span>
                </div>
                <h3 className="font-bold group-hover:text-primary transition-colors leading-snug">
                  {lecon.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed flex-1">{lecon.summary}</p>
                <div className="mt-4 pt-3 border-t border-border flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <IconShieldHalf size={14} stroke={1.8} />
                    +{lecon.xpReward} XP
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <IconBulb size={14} stroke={1.8} />
                    {lecon.estimatedMinutes} min
                  </span>
                </div>
              </Link>
            ))}
            {lecons.length === 0 && (
              <p className="text-muted-foreground text-sm col-span-full">
                Le catalogue se charge après l&apos;exécution du seed Prisma (npx prisma db seed).
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ---------------- OUTILS SECOPS ---------------- */}
      <section id="outils" className="border-b border-border scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Outils <span className="text-primary">SecOps</span> & entraînement
          </h2>
          <p className="mt-3 text-muted-foreground max-w-2xl leading-relaxed">
            Au-delà des labs : des outils d&apos;audit réels et des modes de jeu réflexes pour
            ancrer les réflexes du développeur sécurisé.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {OUTILS.map(({ icone: Icone, titre, description }) => (
              <div key={titre} className="flex gap-4 rounded-lg border border-border bg-surface p-6 hover:border-primary/50 transition-colors">
                <span className="shrink-0 w-11 h-11 rounded-md bg-primary/10 border border-primary/30 flex items-center justify-center">
                  <Icone size={22} stroke={1.7} className="text-primary" />
                </span>
                <div>
                  <h3 className="font-bold mb-1.5">{titre}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section id="faq" className="border-b border-border bg-surface scroll-mt-16">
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
          <div className="rounded-xl border-2 border-primary bg-[#111827] px-6 py-12 sm:px-12 text-center">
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
      </section>
    </div>
  );
}
