import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import BoutonBadgeMarkdown from "@/components/site/bouton-badge-markdown";
import {
  IconUserShield,
  IconTrophy,
  IconBolt,
  IconFlame,
  IconFlask,
  IconCertificate,
  IconArrowRight,
  IconAlertTriangle,
  IconShieldHalf,
  IconCalendarEvent,
  IconCopy,
} from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Portfolio SecOps public",
  robots: { index: true, follow: true },
};

// Profil de démonstration PERMANENT : sert de vitrine sans base de données.
const PROFIL_DEMO = {
  identifiant: "demo",
  nom: "Demo FailleLab",
  rang: "Chasseur de Bugs",
  xp: 1240,
  serie: 12,
  membreDepuis: new Date("2025-09-01"),
  laboratoires: [
    { titre: "Injection SQL — Contournement d'authentification", categorie: "Injections", xp: 100, date: "02/10/2025" },
    { titre: "Cross-Site Scripting (XSS réfléchi & stocké)", categorie: "XSS", xp: 100, date: "09/10/2025" },
    { titre: "Cross-Site Request Forgery (CSRF)", categorie: "CSRF", xp: 150, date: "21/10/2025" },
    { titre: "Faille IDOR — Portail de factures", categorie: "Autorisations", xp: 150, date: "04/11/2025" },
    { titre: "Authentification & hachage faible", categorie: "Authentification", xp: 100, date: "18/11/2025" },
    { titre: "Prompt Injection — Sécurité des LLM", categorie: "API & LLM", xp: 200, date: "02/12/2025" },
  ],
  certificats: [{ code: "FL-DEMO-2026", titre: "Parcours Fondamental — OWASP Top 10", date: "12 janvier 2026" }],
};

interface DonneesPortfolio {
  identifiant: string;
  nom: string;
  rang: string;
  xp: number;
  serie: number;
  membreDepuis: Date;
  laboratoires: { titre: string; categorie: string; xp: number; date: string }[];
  certificats: { code: string; titre: string; date: string }[];
  demonstration: boolean;
}

function badgesPour(xp: number, labs: number, certificats: number, serie: number) {
  const badges: { titre: string; condition: boolean }[] = [
    { titre: "Premier lab terminé", condition: labs >= 1 },
    { titre: "Chasseur d'injections", condition: labs >= 2 },
    { titre: "Correctif validé", condition: labs >= 3 },
    { titre: "Série de 7 jours", condition: serie >= 7 },
    { titre: "Vétéran SecOps — 500 XP", condition: xp >= 500 },
    { titre: "Certifié OWASP", condition: certificats >= 1 },
  ];
  return badges.filter((badge) => badge.condition).map((badge) => badge.titre);
}

export default async function PagePortfolioPublic({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const identifiant = decodeURIComponent(username).trim().toLowerCase();

  /* ---------- Profil de démonstration permanent ---------- */
  if (identifiant === PROFIL_DEMO.identifiant) {
    const badges = badgesPour(PROFIL_DEMO.xp, PROFIL_DEMO.laboratoires.length, PROFIL_DEMO.certificats.length, PROFIL_DEMO.serie);
    return (
      <PortfolioVue
        profil={{
          identifiant: PROFIL_DEMO.identifiant,
          nom: PROFIL_DEMO.nom,
          rang: PROFIL_DEMO.rang,
          xp: PROFIL_DEMO.xp,
          serie: PROFIL_DEMO.serie,
          membreDepuis: PROFIL_DEMO.membreDepuis,
          laboratoires: PROFIL_DEMO.laboratoires,
          certificats: PROFIL_DEMO.certificats,
          demonstration: true,
        }}
        badges={badges}
      />
    );
  }

  /* ---------- Profil réel : uniquement si public ---------- */
  let profil: DonneesPortfolio | null = null;

  try {
    const utilisateur = await prisma.user.findFirst({
      where: {
        OR: [{ username: identifiant }, { name: { equals: decodeURIComponent(username).trim() } }],
        isPublicProfile: true,
      },
      include: {
        progress: {
          where: { completed: true },
          include: { lesson: { select: { title: true, category: true, xpReward: true } } },
        },
        certificates: { orderBy: { issuedAt: "desc" } },
      },
    });

    if (utilisateur) {
      profil = {
        identifiant: utilisateur.username ?? utilisateur.name.toLowerCase().replace(/\s+/g, "-"),
        nom: utilisateur.name,
        rang: utilisateur.rank,
        xp: utilisateur.xp,
        serie: utilisateur.streak,
        membreDepuis: utilisateur.createdAt,
        laboratoires: utilisateur.progress.map((progression) => ({
          titre: progression.lesson.title,
          categorie: progression.lesson.category,
          xp: progression.lesson.xpReward,
          date: progression.completedAt
            ? new Date(progression.completedAt).toLocaleDateString("fr-FR")
            : "—",
        })),
        certificats: utilisateur.certificates.map((certificat) => ({
          code: certificat.certificateCode,
          titre: certificat.title,
          date: new Date(certificat.issuedAt).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
        })),
        demonstration: false,
      };
    }
  } catch {
    profil = null;
  }

  /* ---------- Introuvable ou privé ---------- */
  if (!profil) {
    return (
      <div className="bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center gap-6">
          <div className="w-full max-w-md text-center rounded-xl border-2 border-[#F59E0B]/60 bg-[#F59E0B]/10 p-8">
            <IconAlertTriangle size={34} stroke={1.6} className="text-[#F59E0B] mx-auto mb-3" />
            <p className="font-extrabold text-lg">Profil introuvable ou privé</p>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Ce portfolio n&apos;existe pas, ou son titulaire a choisi de garder son profil SecOps
              privé. Seuls les profils explicitement publics sont visibles ici.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background p-6 text-center">
            <p className="text-sm font-semibold mb-1">Envie de voir un portfolio en action ?</p>
            <p className="text-xs text-muted-foreground mb-4">
              Le profil de démonstration est permanent :
            </p>
            <Link
              href="/u/demo"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
            >
              <IconUserShield size={16} stroke={1.8} />
              Visiter /u/demo
              <IconArrowRight size={14} stroke={2} />
            </Link>
          </div>
          <Link href="/" className="text-sm font-semibold text-primary hover:underline">
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  const badges = badgesPour(profil.xp, profil.laboratoires.length, profil.certificats.length, profil.serie);
  return <PortfolioVue profil={profil} badges={badges} />;
}

function PortfolioVue({ profil, badges }: { profil: DonneesPortfolio; badges: string[] }) {
  return (
    <div className="bg-surface border-b border-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        {/* Carte d'identité */}
        <section className="rounded-xl border border-border bg-background p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex items-center gap-4">
              <span className="w-16 h-16 rounded-lg bg-primary/10 border-2 border-primary/40 flex items-center justify-center text-xl font-extrabold text-primary">
                {profil.nom.slice(0, 2).toUpperCase()}
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
                  {profil.nom}
                  <IconUserShield size={22} stroke={1.8} className="text-primary" />
                </h1>
                <p className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-mono">/u/{profil.identifiant}</span>
                  <span className="inline-flex items-center gap-1">
                    <IconCalendarEvent size={14} stroke={1.8} />
                    membre depuis {profil.membreDepuis.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
                  </span>
                </p>
              </div>
            </div>
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 text-primary text-sm font-bold px-4 py-2">
              <IconTrophy size={17} stroke={1.8} />
              {profil.rang}
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-border bg-surface p-4 text-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
                <IconBolt size={13} stroke={1.8} />
                XP
              </dt>
              <dd className="mt-1 text-xl font-extrabold text-primary tabular-nums">{profil.xp.toLocaleString("fr-FR")}</dd>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4 text-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
                <IconTrophy size={13} stroke={1.8} />
                Rang
              </dt>
              <dd className="mt-1 text-sm font-bold leading-snug">{profil.rang}</dd>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4 text-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
                <IconFlame size={13} stroke={1.8} />
                Série
              </dt>
              <dd className="mt-1 text-xl font-extrabold text-[#F59E0B] tabular-nums">{profil.serie} j</dd>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4 text-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
                <IconFlask size={13} stroke={1.8} />
                Labs
              </dt>
              <dd className="mt-1 text-xl font-extrabold text-success tabular-nums">{profil.laboratoires.length}</dd>
            </div>
          </dl>
        </section>

        {/* Badges */}
        <section className="rounded-xl border border-border bg-background p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-extrabold text-lg mb-4">
            <IconTrophy size={20} stroke={1.8} className="text-primary" />
            Badges obtenus ({badges.length})
          </h2>
          <ul className="flex flex-wrap gap-2">
            {badges.map((badge) => (
              <li
                key={badge}
                className="inline-flex items-center gap-1.5 rounded-md border border-success/40 bg-success/10 text-success text-sm font-semibold px-3 py-1.5"
              >
                <IconShieldHalf size={14} stroke={1.8} />
                {badge}
              </li>
            ))}
            {badges.length === 0 && (
              <li className="text-sm text-muted-foreground">Aucun badge encore débloqué.</li>
            )}
          </ul>
        </section>

        {/* Laboratoires complétés */}
        <section className="rounded-xl border border-border bg-background p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-extrabold text-lg mb-4">
            <IconFlask size={20} stroke={1.8} className="text-primary" />
            Labs complétés ({profil.laboratoires.length})
          </h2>
          <ul className="divide-y divide-border">
            {profil.laboratoires.map((lab) => (
              <li key={`${lab.titre}-${lab.date}`} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm leading-snug">{lab.titre}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {lab.categorie} · terminé le {lab.date}
                  </p>
                </div>
                <span className="text-xs font-bold text-primary">+{lab.xp} XP</span>
              </li>
            ))}
            {profil.laboratoires.length === 0 && (
              <li className="py-3 text-sm text-muted-foreground">Aucun lab complété pour le moment.</li>
            )}
          </ul>
        </section>

        {/* Certificats */}
        <section className="rounded-xl border border-border bg-background p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-extrabold text-lg mb-4">
            <IconCertificate size={20} stroke={1.8} className="text-primary" />
            Certificats ({profil.certificats.length})
          </h2>
          <ul className="space-y-3">
            {profil.certificats.map((certificat) => (
              <li
                key={certificat.code}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/40 bg-success/5 p-4"
              >
                <div>
                  <p className="font-semibold text-sm">{certificat.titre}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                    {certificat.code} · délivré le {certificat.date}
                  </p>
                </div>
                <Link
                  href={`/certificat/${encodeURIComponent(certificat.code)}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  Vérifier
                  <IconArrowRight size={14} stroke={2} />
                </Link>
              </li>
            ))}
            {profil.certificats.length === 0 && (
              <li className="text-sm text-muted-foreground">
                Aucun certificat délivré — le parcours fondamental n&apos;est pas encore terminé.
              </li>
            )}
          </ul>

          <div className="mt-6 pt-5 border-t border-border">
            <h3 className="flex items-center gap-2 font-bold mb-3">
              <IconCopy size={18} stroke={1.8} className="text-primary" />
              Badge GitHub
            </h3>
            <BoutonBadgeMarkdown identifiant={profil.identifiant} rang={profil.rang} xp={profil.xp} />
          </div>
        </section>

        {profil.demonstration && (
          <p className="text-xs text-muted-foreground text-center leading-relaxed max-w-2xl mx-auto">
            Portfolio de démonstration, servi sans base de données : il illustre le format public
            des profils SecOps FailleLab (identité, rang, XP, série, labs, badges, certificats et
            badge GitHub exportable).
          </p>
        )}
      </div>
    </div>
  );
}
