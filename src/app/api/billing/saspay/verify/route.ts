// Vérification du statut d'une transaction Saspay — appelée par le frontend
// (polling toutes les 3 s pendant la modale, ou au retour sur
// /dashboard/abonnement?ref=…) pour activer le compte instantanément si le
// webhook n'est pas encore arrivé.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { ErreurSaspay, modeSaspay, verifierPaiementSaspay } from '@/lib/saspay';
import { activerAbonnement, marquerTransaction } from '@/lib/subscription';

export async function GET(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Connectez-vous pour suivre votre paiement.' }, { status: 401 });
  }

  const reference = requete.nextUrl.searchParams.get('ref');
  if (!reference) {
    return NextResponse.json({ message: 'Paramètre « ref » manquant.' }, { status: 400 });
  }

  const transaction = await prisma.paymentTransaction.findFirst({
    where: { reference, userId: session.userId },
    select: {
      reference: true,
      status: true,
      planType: true,
      saspayTransactionId: true,
      paymentMethod: true,
    },
  });

  if (!transaction) {
    return NextResponse.json({ message: 'Transaction introuvable pour ce compte.' }, { status: 404 });
  }

  // Déjà confirmée (webhook ou vérification précédente) : réponse immédiate.
  if (transaction.status === 'SUCCESS') {
    const utilisateur = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { plan: true, proExpiresAt: true },
    });
    return NextResponse.json({
      status: 'SUCCESS',
      dejaActif: true,
      plan: utilisateur?.plan ?? 'PRO',
      proExpiresAt: utilisateur?.proExpiresAt ?? null,
      planType: transaction.planType,
      paymentMethod: transaction.paymentMethod,
    });
  }

  if (transaction.status === 'FAILED' || transaction.status === 'CANCELLED') {
    return NextResponse.json({ status: transaction.status, planType: transaction.planType });
  }

  // Statut PENDING : interroge l'API Saspay en live pour rattraper le webhook.
  if (modeSaspay() === 'live') {
    try {
      const verification = await verifierPaiementSaspay(reference);
      if (verification.statut === 'SUCCESS') {
        const activation = await activerAbonnement({
          reference,
          saspayTransactionId: verification.saspayTransactionId ?? transaction.saspayTransactionId,
          paymentMethod: verification.paymentMethod ?? transaction.paymentMethod,
          rawPayload: verification.brut,
        });
        if (activation.statut === 'ACTIVE' || activation.statut === 'DEJA_TRAITE') {
          return NextResponse.json({
            status: 'SUCCESS',
            plan: 'PRO',
            proExpiresAt: activation.proExpiresAt,
            planType: transaction.planType,
            paymentMethod: verification.paymentMethod ?? transaction.paymentMethod,
          });
        }
      }
      if (verification.statut === 'FAILED' || verification.statut === 'CANCELLED') {
        await marquerTransaction(reference, verification.statut, verification.brut);
        return NextResponse.json({ status: verification.statut, planType: transaction.planType });
      }
    } catch (erreur) {
      // Saspay injoignable : on reste PENDING, le client rappellera dans 3 s.
      console.warn('[api/billing/saspay/verify]', erreur instanceof ErreurSaspay ? erreur.message : erreur);
    }
  }

  return NextResponse.json({ status: 'PENDING', planType: transaction.planType });
}