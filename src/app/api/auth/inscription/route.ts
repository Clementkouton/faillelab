// Inscription : validation serveur stricte, hachage bcrypt, e-mail de vérification.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hacherMotDePasse } from '@/lib/auth';
import { envoyerLienVerification, smtpEstConfigure } from '@/lib/mail';
import crypto from 'crypto';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(requete: NextRequest) {
  try {
    const corps = await requete.json();
    const nom: string = String(corps.nom ?? '').trim();
    const email: string = String(corps.email ?? '').trim().toLowerCase();
    const motDePasse: string = String(corps.motDePasse ?? '');

    if (nom.length < 2 || nom.length > 60) {
      return NextResponse.json({ message: 'Le nom doit contenir entre 2 et 60 caractères.' }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ message: 'Adresse e-mail invalide.' }, { status: 400 });
    }
    if (
      motDePasse.length < 8 ||
      !/[A-Z]/.test(motDePasse) ||
      !/[a-z]/.test(motDePasse) ||
      !/[0-9]/.test(motDePasse)
    ) {
      return NextResponse.json(
        { message: 'Mot de passe trop faible : 8 caractères minimum, avec majuscule, minuscule et chiffre.' },
        { status: 400 }
      );
    }

    const existant = await prisma.user.findUnique({ where: { email } });
    if (existant) {
      return NextResponse.json({ message: 'Un compte existe déjà avec cette adresse e-mail.' }, { status: 409 });
    }

    const passwordHash = await hacherMotDePasse(motDePasse);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    await prisma.user.create({
      data: { name: nom, email, passwordHash, verificationToken },
    });

    const resultatEnvoi = await envoyerLienVerification(email, nom, verificationToken);

    if (smtpEstConfigure() && resultatEnvoi.envoye) {
      return NextResponse.json(
        {
          ok: true,
          verificationRequise: true,
          message: `Compte créé ! Un e-mail de confirmation a été envoyé à ${email}. Cliquez sur le lien pour activer votre compte.`,
        },
        { status: 201 }
      );
    }

    // Mode démonstration (SMTP non configuré) : vérification possible via le lien retourné.
    return NextResponse.json(
      {
        ok: true,
        verificationRequise: true,
        message: `Compte créé ! Vérifiez votre adresse e-mail ${email} pour activer votre compte.`,
        lienDemo: resultatEnvoi.lien,
      },
      { status: 201 }
    );
  } catch (erreur) {
    console.error('[api/auth/inscription]', erreur);
    return NextResponse.json({ message: 'Erreur serveur pendant l’inscription.' }, { status: 500 });
  }
}
