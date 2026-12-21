// Initialisation d'un paiement Saspay — route serveur sécurisée.
// POST { planType: "PRO_MONTHLY" | "PRO_YEARLY" }
// → crée la PaymentTransaction PENDING dans la base (Neon) puis retourne
//   l'URL de paiement (widget/iframe Saspay ou simulation sandbox).

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import {
  ErreurSaspay,
  genererReference,
  initierPaiementSaspay,
  modeSaspay,
  urlApplication,
} from '@/lib/saspay';
import { formaterFcfa, OFFRES } from '@/lib/subscription';
import { z } from 'zod';

// Blindage entrées (skill appsec-audit §6) : Zod côté serveur. Aucun montant
// n'est lu dans la requête — le prix vient exclusivement de OFFRES (§2).
const schemaInitiation = z.object({
  planType: z.enum(['PRO_MONTHLY', 'PRO_YEARLY']),
});

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Connectez-vous pour souscrire à FailleLab PRO.' }, { status: 401 });
  }

  try {
    const analyse = schemaInitiation.safeParse(await requete.json().catch(() => ({})));
    if (!analyse.success) {
      return NextResponse.json(
        { message: 'Offre inconnue : choisissez PRO_MONTHLY ou PRO_YEARLY.' },
        { status: 400 }
      );
    }

    const planType: 'PRO_MONTHLY' | 'PRO_YEARLY' = analyse.data.planType;
    const offre = OFFRES[planType];

    const utilisateur = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true, email: true, plan: true },
    });
    if (!utilisateur) {
      return NextResponse.json({ message: 'Compte introuvable.' }, { status: 404 });
    }

    const reference = genererReference();
    const appUrl = urlApplication(requete.nextUrl.origin);

    const transaction = await prisma.paymentTransaction.create({
      data: {
        reference,
        userId: session.userId,
        planType,
        amount: offre.montantFcfa,
        currency: 'XOF',
        status: 'PENDING',
      },
      select: { id: true, reference: true },
    });

    try {
      const sessionPaiement = await initierPaiementSaspay({
        reference,
        amount: offre.montantFcfa,
        currency: 'XOF',
        customer_email: utilisateur.email,
        customer_name: utilisateur.name,
        description: `${offre.libelle} — FailleLab`,
        callback_url: `${appUrl}/api/billing/saspay/webhook`,
        return_url: `${appUrl}/dashboard/abonnement?ref=${reference}`,
      });

      if (sessionPaiement.saspayTransactionId) {
        await prisma.paymentTransaction.update({
          where: { id: transaction.id },
          data: { saspayTransactionId: sessionPaiement.saspayTransactionId },
        });
      }

      return NextResponse.json({
        ok: true,
        mode: sessionPaiement.mode,
        reference,
        checkoutUrl: sessionPaiement.checkoutUrl,
        planType,
        libelle: offre.libelle,
        montantFcfa: offre.montantFcfa,
        montantAffiche: formaterFcfa(offre.montantFcfa),
        statutMode: modeSaspay(),
      });
    } catch (erreur) {
      // La session Saspay a échoué : la transaction passe en FAILED, message clair.
      const detail = erreur instanceof ErreurSaspay ? erreur.message : 'Erreur inattendue du paiement.';
      console.error('[api/billing/saspay/initiate]', erreur);
      await prisma.paymentTransaction
        .update({
          where: { id: transaction.id },
          data: { status: 'FAILED', rawPayload: { erreur: detail } as never },
        })
        .catch(() => null);
      return NextResponse.json(
        { message: `Le paiement n'a pas pu être initialisé : ${detail}` },
        { status: 502 }
      );
    }
  } catch (erreur) {
    console.error('[api/billing/saspay/initiate]', erreur);
    return NextResponse.json({ message: 'Erreur serveur pendant l’initialisation du paiement.' }, { status: 500 });
  }
}
