// Webhook sécurisé Saspay — confirmation cryptographique des paiements.
// - Signature HMAC-SHA256 du corps brut vérifiée en temps constant
//   (en-tête x-saspay-signature, secret SASPAY_WEBHOOK_SECRET).
// - Idempotence stricte : une transaction déjà SUCCESS retourne 200
//   immédiatement, sans prolonger deux fois l'abonnement.
// - Paiement confirmé → transaction SUCCESS + plan PRO + Subscription
//   + e-mail de reçu (Nodemailer / Gmail SMTP).

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { EN_TETE_SIGNATURE_WEBHOOK, normaliserStatut, verifierSignatureWebhook } from '@/lib/saspay';
import { activerAbonnement, marquerTransaction } from '@/lib/subscription';
import { envoyerRecuPaiement, smtpEstConfigure } from '@/lib/mail';
import { formaterFcfa, libelleMethode, OFFRES } from '@/lib/subscription';

function champJson(corps: Record<string, unknown>, cles: string[]): string | undefined {
  for (const cle of cles) {
    const valeur = corps[cle];
    if (typeof valeur === 'string' && valeur.length > 0) return valeur;
    if (typeof valeur === 'number') return String(valeur);
  }
  for (const conteneur of ['data', 'transaction', 'payment']) {
    const imbrique = corps[conteneur];
    if (imbrique && typeof imbrique === 'object') {
      const resultat = champJson(imbrique as Record<string, unknown>, cles);
      if (resultat) return resultat;
    }
  }
  return undefined;
}

export async function POST(requete: NextRequest) {
  // 1) Corps BRUT (la signature HMAC porte sur les octets exacts).
  const corpsBrut = await requete.text();
  const signature = requete.headers.get(EN_TETE_SIGNATURE_WEBHOOK);

  // 2) Vérification cryptographique : toute requête falsifiée est rejetée.
  if (!verifierSignatureWebhook(corpsBrut, signature)) {
    console.warn('[api/billing/saspay/webhook] Signature invalide ou absente — requête rejetée.');
    return NextResponse.json({ message: 'Signature webhook invalide.' }, { status: 401 });
  }

  // 3) Analyse du corps (JSON attendu, tolérant aux champs imbriqués).
  let corps: Record<string, unknown>;
  try {
    corps = JSON.parse(corpsBrut) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: 'Corps JSON invalide.' }, { status: 400 });
  }

  const reference = champJson(corps, ['reference', 'transaction_reference', 'ref', 'order_id']);
  const saspayTransactionId = champJson(corps, ['transaction_id', 'saspay_transaction_id', 'transactionId', 'id']);
  const paymentMethod = champJson(corps, ['payment_method', 'paymentMethod', 'method', 'channel']);
  const statutBrut = champJson(corps, ['status', 'state', 'payment_status']);
  const statut = normaliserStatut(statutBrut);

  if (!reference && !saspayTransactionId) {
    return NextResponse.json({ message: 'Référence de transaction manquante.' }, { status: 400 });
  }

  // 4) Récupération de la transaction par référence ou identifiant Saspay.
  const transaction = await prisma.paymentTransaction.findFirst({
    where: reference
      ? { OR: [{ reference }, ...(saspayTransactionId ? [{ saspayTransactionId }] : [])] }
      : { saspayTransactionId },
    select: { reference: true, status: true, planType: true, userId: true },
  });

  if (!transaction) {
    // 200 plutôt que 404 : évite une tempête de relances pour un événement
    // inconnu ; l'incident reste journalisé côté serveur.
    console.warn(`[api/billing/saspay/webhook] Transaction inconnue : ${reference ?? saspayTransactionId}`);
    return NextResponse.json({ recu: true, action: 'transaction_inconnue' });
  }

  // 5) Idempotence stricte : déjà confirmé → OK immédiat, rien à refaire.
  if (transaction.status === 'SUCCESS') {
    return NextResponse.json({ recu: true, statut: 'SUCCESS', dejaTraite: true });
  }

  if (statut === 'SUCCESS' || statutBrut === undefined) {
    // 6) Confirmation du paiement : activation PRO (idempotente) + reçu.
    const activation = await activerAbonnement({
      reference: transaction.reference,
      saspayTransactionId,
      paymentMethod,
      rawPayload: corps,
    });

    if (activation.statut === 'ACTIVE' || activation.statut === 'DEJA_TRAITE') {
      // E-mail de confirmation / reçu (best effort : ne bloque jamais le webhook).
      try {
        const utilisateur = await prisma.user.findUnique({
          where: { id: transaction.userId },
          select: { name: true, email: true },
        });
        if (utilisateur && smtpEstConfigure() && activation.proExpiresAt) {
          const offre = transaction.planType in OFFRES ? OFFRES[transaction.planType as keyof typeof OFFRES] : null;
          const montant = await prisma.paymentTransaction.findUnique({
            where: { reference: transaction.reference },
            select: { amount: true },
          });
          await envoyerRecuPaiement(utilisateur.email, utilisateur.name, {
            reference: transaction.reference,
            libelleOffre: offre?.libelle ?? transaction.planType,
            montantFcfa: formaterFcfa(montant?.amount ?? 0),
            methodePaiement: libelleMethode(paymentMethod),
            validiteJusquA: activation.proExpiresAt.toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }),
          });
        }
      } catch (erreur) {
        console.error('[api/billing/saspay/webhook] Reçu non envoyé :', erreur);
      }
      return NextResponse.json({ recu: true, statut: 'SUCCESS', abonnement: activation.statut });
    }
    return NextResponse.json({ recu: true, action: 'non_traitee' });
  }

  if (statut === 'FAILED' || statut === 'CANCELLED') {
    await marquerTransaction(transaction.reference, statut, corps);
    return NextResponse.json({ recu: true, statut });
  }

  // PENDING / INCONNU : rien à faire, on accuse réception.
  return NextResponse.json({ recu: true, statut: transaction.status });
}