// Paramètres du compte : nom, e-mail, mot de passe, langage préféré.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession, hacherMotDePasse, verifierMotDePasse } from '@/lib/auth';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LANGAGES = new Set(['javascript', 'php', 'python', 'java']);

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  try {
    const corps = await requete.json();
    const nom = corps.nom !== undefined ? String(corps.nom).trim() : undefined;
    const email = corps.email !== undefined ? String(corps.email).trim().toLowerCase() : undefined;
    const motDePasseActuel = corps.motDePasseActuel !== undefined ? String(corps.motDePasseActuel) : undefined;
    const nouveauMotDePasse = corps.nouveauMotDePasse !== undefined ? String(corps.nouveauMotDePasse) : undefined;
    const langage = corps.langage !== undefined ? String(corps.langage) : undefined;

    const donnees: Record<string, string> = {};

    if (nom !== undefined) {
      if (nom.length < 2 || nom.length > 60) {
        return NextResponse.json({ message: 'Le nom doit contenir entre 2 et 60 caractères.' }, { status: 400 });
      }
      donnees.name = nom;
    }

    if (email !== undefined && email !== session.email) {
      if (!EMAIL_RE.test(email)) {
        return NextResponse.json({ message: 'Adresse e-mail invalide.' }, { status: 400 });
      }
      const pris = await prisma.user.findUnique({ where: { email } });
      if (pris && pris.id !== session.userId) {
        return NextResponse.json({ message: 'Cette adresse est déjà utilisée par un autre compte.' }, { status: 409 });
      }
      donnees.email = email;
    }

    if (langage !== undefined) {
      if (!LANGAGES.has(langage)) {
        return NextResponse.json({ message: 'Langage non supporté.' }, { status: 400 });
      }
      donnees.preferredLang = langage;
    }

    if (nouveauMotDePasse !== undefined && nouveauMotDePasse.length > 0) {
      if (
        nouveauMotDePasse.length < 8 ||
        !/[A-Z]/.test(nouveauMotDePasse) ||
        !/[a-z]/.test(nouveauMotDePasse) ||
        !/[0-9]/.test(nouveauMotDePasse)
      ) {
        return NextResponse.json(
          { message: 'Nouveau mot de passe trop faible : 8 caractères minimum, avec majuscule, minuscule et chiffre.' },
          { status: 400 }
        );
      }
      const utilisateur = await prisma.user.findUnique({ where: { id: session.userId } });
      if (!utilisateur || !motDePasseActuel || !(await verifierMotDePasse(motDePasseActuel, utilisateur.passwordHash))) {
        return NextResponse.json({ message: 'Mot de passe actuel incorrect.' }, { status: 403 });
      }
      donnees.passwordHash = await hacherMotDePasse(nouveauMotDePasse);
    }

    if (Object.keys(donnees).length === 0) {
      return NextResponse.json({ message: 'Aucune modification transmise.' }, { status: 400 });
    }

    await prisma.user.update({ where: { id: session.userId }, data: donnees });

    return NextResponse.json({ ok: true, message: 'Paramètres enregistrés.' });
  } catch (erreur) {
    console.error('[api/parametres]', erreur);
    return NextResponse.json({ message: 'Erreur serveur.' }, { status: 500 });
  }
}
