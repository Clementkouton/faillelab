// GET  /api/admin/health — diagnostic temps réel de l'infrastructure :
//      Neon PostgreSQL (SELECT 1 + comptages), API Groq, passerelle Saspay,
//      SMTP Gmail + informations d'environnement.
// POST /api/admin/health — envoi d'un e-mail de test à l'adresse de l'admin.
// Chaque sonde est indépendante : une panne n'affecte jamais les autres.

import { NextRequest, NextResponse } from 'next/server';
import { exigerAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { logSystemEvent, obtenirIp } from '@/lib/logger';
import { verifierTransporteurSmtp, envoyerDiffusionGroupe } from '@/lib/mail';
import { saspayEstConfigure, modeSaspay } from '@/lib/saspay';
import { readFileSync } from 'node:fs';

interface Sonde {
  ok: boolean;
  latenceMs: number;
  message: string;
  details?: Record<string, unknown>;
}

async function sonderBaseDeDonnees(): Promise<Sonde> {
  const debut = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const latenceMs = Date.now() - debut;

    const tables: { nom: string; libelle: string }[] = [
      { nom: 'user', libelle: 'Utilisateurs' },
      { nom: 'lesson', libelle: 'Cours' },
      { nom: 'userProgress', libelle: 'Progressions' },
      { nom: 'certificate', libelle: 'Certificats' },
      { nom: 'paymentTransaction', libelle: 'Transactions' },
      { nom: 'subscription', libelle: 'Abonnements' },
      { nom: 'systemLog', libelle: 'Logs système' },
    ];

    const compteurs: Record<string, unknown>[] = [];
    for (const table of tables) {
      try {
        const total = await (prisma as unknown as Record<string, { count: () => Promise<number> }>)[
          table.nom
        ].count();
        compteurs.push({ nom: table.libelle, total });
      } catch {
        compteurs.push({ nom: table.libelle, total: null });
      }
    }

    return {
      ok: true,
      latenceMs,
      message: 'Requête SELECT 1 réussie.',
      details: { tables: compteurs },
    };
  } catch (erreur) {
    return {
      ok: false,
      latenceMs: Date.now() - debut,
      message: erreur instanceof Error ? erreur.message : 'Base injoignable.',
    };
  }
}

async function sonderGroq(): Promise<Sonde> {
  const debut = Date.now();
  const cle = process.env.GROQ_API_KEY;
  if (!cle) {
    return {
      ok: false,
      latenceMs: 0,
      message: 'GROQ_API_KEY absente — tuteur IA en mode repli local.',
    };
  }
  try {
    // Ping léger : liste des modèles disponibles (aucun token de chat consommé).
    const reponse = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${cle}` },
      signal: AbortSignal.timeout(8000),
    });
    const latenceMs = Date.now() - debut;
    if (!reponse.ok) {
      return {
        ok: false,
        latenceMs,
        message: `API Groq répond HTTP ${reponse.status}.`,
      };
    }
    const corps = (await reponse.json()) as { data?: { id: string }[] };
    return {
      ok: true,
      latenceMs,
      message: 'API Groq joignable, clé valide.',
      details: {
        modele: process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile',
        modelesDisponibles: corps.data?.length ?? null,
      },
    };
  } catch (erreur) {
    return {
      ok: false,
      latenceMs: Date.now() - debut,
      message: erreur instanceof Error ? erreur.message : 'API Groq injoignable.',
    };
  }
}

async function sonderSaspay(): Promise<Sonde> {
  const configure = saspayEstConfigure();
  let dernierWebhook: { reference: string; statut: string; date: string } | null = null;
  try {
    const transaction = await prisma.paymentTransaction.findFirst({
      orderBy: { updatedAt: 'desc' },
      select: { reference: true, status: true, updatedAt: true },
    });
    if (transaction) {
      dernierWebhook = {
        reference: transaction.reference,
        statut: transaction.status,
        date: transaction.updatedAt.toISOString(),
      };
    }
  } catch {
    // La base est peut-être déjà signalée en échec par la sonde SQL.
  }
  return {
    ok: configure,
    latenceMs: 0,
    message: configure
      ? `Clés Saspay présentes (mode ${modeSaspay()}).`
      : 'SASPAY_PUBLIC_KEY / SASPAY_SECRET_KEY absentes.',
    details: { dernierWebhook },
  };
}

function versionNext(): string {
  try {
    const paquet = JSON.parse(readFileSync('package.json', 'utf8')) as {
      dependencies?: Record<string, string>;
    };
    return paquet.dependencies?.next?.replace(/^[\^~]/, '') ?? '—';
  } catch {
    return '—';
  }
}

function informationsEnvironnement(): Record<string, string> {
  const memoire = process.memoryUsage();
  const uptime = process.uptime();
  const minutes = Math.floor(uptime / 60);
  return {
    'Version Next.js': versionNext(),
    'Version Node.js': process.version,
    Mode: process.env.NODE_ENV ?? '—',
    'Mémoire utilisée': `${Math.round(memoire.rss / 1024 / 1024)} Mo`,
    'Uptime serveur': minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`,
  };
}

export async function GET(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const [baseDeDonnees, groq, saspay, smtp] = await Promise.all([
    sonderBaseDeDonnees(),
    sonderGroq(),
    sonderSaspay(),
    verifierTransporteurSmtp(),
  ]);

  return NextResponse.json({
    baseDeDonnees,
    groq,
    saspay,
    smtp,
    environnement: informationsEnvironnement(),
    horodatage: new Date().toISOString(),
  });
}

export async function POST(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const email = garde.session!.email;
  const resultat = await envoyerDiffusionGroupe(
    [{ email, name: garde.session!.name }],
    'FailleLab — E-mail de test (Santé de l\'infrastructure)',
    `<h2 style="color:#111827;margin-top:0">Test SMTP réussi</h2>
     <p>Ce message confirme que le serveur d'e-mails Gmail SMTP de FailleLab est opérationnel.</p>
     <p style="color:#6B7280;font-size:13px">Envoyé depuis <strong>/dashboard/admin/sante</strong> à ${email}.</p>`
  );

  const envoye = resultat.envoyes > 0;

  await logSystemEvent({
    level: envoye ? 'ADMIN' : 'ERROR',
    category: 'ADMIN_ACTION',
    message: envoye
      ? `E-mail de test envoyé à ${email}`
      : `Échec de l'e-mail de test vers ${email}`,
    actorEmail: email,
    ipAddress: obtenirIp(requete),
    metadata: { chemin: '/api/admin/health', resultat },
  });

  return NextResponse.json({
    ok: envoye,
    smtpSimule: resultat.simules > 0,
    message: envoye
      ? `E-mail de test envoyé à ${email}. Vérifiez la boîte de réception.`
      : resultat.simules > 0
        ? 'SMTP non configuré : envoi simulé (configurez GMAIL_USER et GMAIL_APP_PASSWORD).'
        : 'Échec d\'envoi — consultez le journal des logs.',
  });
}
