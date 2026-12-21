// ============================================================
// FailleLab — Profils publics SecOps (/u/[username])
// - /u/demo est un profil de démonstration TOUJOURS actif
//   (aucune dépendance à la base de données).
// - Les autres usernames sont lus dans Neon si
//   isPublicProfile === true (sinon : null = profil privé).
// - Le badge GitHub Markdown est servi par /api/badge/[username].
// ============================================================

import { prisma } from "@/lib/prisma";

export interface LabComplete {
  slug: string;
  titre: string;
  categorie: string;
  termineLe: Date | null;
}

export interface CertificatPublic {
  code: string;
  titre: string;
  delivreLe: Date;
}

export interface BadgeInfo {
  nom: string;
  description: string;
}

export interface ProfilPublic {
  username: string;
  nom: string;
  rang: string;
  xp: number;
  streak: number;
  membreDepuis: Date;
  labsCompletes: LabComplete[];
  badges: BadgeInfo[];
  certificats: CertificatPublic[];
  /** true = profil vitrine de démonstration (aucune donnée réelle). */
  demonstratif: boolean;
}

// ------------------------------------------------------------
// Profil de démonstration /u/demo — toujours actif.
// ------------------------------------------------------------
export const PROFIL_DEMO: ProfilPublic = {
  username: "demo",
  nom: "Alex Martin",
  rang: "Chasseur de Failles",
  xp: 1250,
  streak: 12,
  membreDepuis: new Date("2025-09-01"),
  labsCompletes: [
    {
      slug: "injection-sql",
      titre: "Injection SQL — Contournement d'authentification",
      categorie: "Injections",
      termineLe: new Date("2025-09-14"),
    },
    {
      slug: "xss-reflechi-stocke",
      titre: "Cross-Site Scripting (XSS réfléchi & stocké)",
      categorie: "XSS",
      termineLe: new Date("2025-10-02"),
    },
    {
      slug: "csrf",
      titre: "Cross-Site Request Forgery (CSRF)",
      categorie: "CSRF",
      termineLe: new Date("2025-11-20"),
    },
    {
      slug: "idor",
      titre: "Faille IDOR — Référence directe d'objet non sécurisée",
      categorie: "Autorisations",
      termineLe: new Date("2026-01-12"),
    },
  ],
  badges: [],
  certificats: [
    {
      code: "FL-DEMO-2026",
      titre: "Parcours fondamental AppSec — 6 laboratoires OWASP",
      delivreLe: new Date("2026-03-15"),
    },
  ],
  demonstratif: true,
};

// ------------------------------------------------------------
// Badges calculés à partir des statistiques du profil.
// ------------------------------------------------------------
export function badgesPour(stats: { labs: number; xp: number; streak: number; certificats: number }): BadgeInfo[] {
  const badges: BadgeInfo[] = [];
  if (stats.labs >= 1) {
    badges.push({ nom: "Premier Sang", description: "Un premier lab complété de bout en bout." });
  }
  if (stats.labs >= 3) {
    badges.push({ nom: "Cartographe des Failles", description: "Trois laboratoires explorés au moins." });
  }
  if (stats.labs >= 6) {
    badges.push({ nom: "Gardien du Code", description: "Parcours fondamental OWASP entièrement terminé." });
  }
  if (stats.xp >= 500) {
    badges.push({ nom: "Sniper d'XP", description: "Plus de 500 points XP cumulés." });
  }
  if (stats.streak >= 7) {
    badges.push({ nom: "Série de Feu", description: "Sept jours d'entraînement consécutifs ou plus." });
  }
  if (stats.certificats >= 1) {
    badges.push({ nom: "Certifié FailleLab", description: "Au moins un certificat vérifiable obtenu." });
  }
  return badges;
}

// ------------------------------------------------------------
// Chargement d'un profil public (démo d'abord, puis Neon).
// Retourne null si : username inconnu, profil privé ou base
// indisponible (la démo reste, elle, toujours joignable).
// ------------------------------------------------------------
export async function chargerProfilPublic(nomUtilisateur: string): Promise<ProfilPublic | null> {
  const username = nomUtilisateur.trim().toLowerCase();

  if (!username) return null;

  // Profil de démonstration : réponse déterministe, toujours active.
  if (username === PROFIL_DEMO.username) {
    return {
      ...PROFIL_DEMO,
      badges: badgesPour({
        labs: PROFIL_DEMO.labsCompletes.length,
        xp: PROFIL_DEMO.xp,
        streak: PROFIL_DEMO.streak,
        certificats: PROFIL_DEMO.certificats.length,
      }),
    };
  }

  try {
    const utilisateur = await prisma.user.findUnique({
      where: { username },
      select: {
        name: true,
        username: true,
        isPublicProfile: true,
        xp: true,
        rank: true,
        streak: true,
        createdAt: true,
        progress: {
          where: { completed: true },
          select: {
            completedAt: true,
            lesson: { select: { slug: true, title: true, category: true } },
          },
        },
        certificates: {
          orderBy: { issuedAt: "desc" },
          select: { certificateCode: true, title: true, issuedAt: true },
        },
      },
    });

    if (!utilisateur || !utilisateur.isPublicProfile || !utilisateur.username) return null;

    const labsCompletes: LabComplete[] = utilisateur.progress.map((p) => ({
      slug: p.lesson.slug,
      titre: p.lesson.title,
      categorie: p.lesson.category,
      termineLe: p.completedAt,
    }));

    const certificats: CertificatPublic[] = utilisateur.certificates.map((c) => ({
      code: c.certificateCode,
      titre: c.title,
      delivreLe: c.issuedAt,
    }));

    return {
      username: utilisateur.username,
      nom: utilisateur.name,
      rang: utilisateur.rank,
      xp: utilisateur.xp,
      streak: utilisateur.streak,
      membreDepuis: utilisateur.createdAt,
      labsCompletes,
      badges: badgesPour({
        labs: labsCompletes.length,
        xp: utilisateur.xp,
        streak: utilisateur.streak,
        certificats: certificats.length,
      }),
      certificats,
      demonstratif: false,
    };
  } catch {
    // Neon indisponible : les profils réels sont injoignables, la démo reste active.
    return null;
  }
}
