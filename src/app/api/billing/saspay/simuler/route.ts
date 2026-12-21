// Passerelle de SIMULATION Saspay (mode sandbox) — disponible uniquement
// quand les clés Saspay réelles ne sont pas configurées (ou SASPAY_MODE=
// "sandbox"). Reproduit fidèlement le parcours d'un widget de paiement :
// choix du moyen (MTN MoMo, Moov Money, Celtiis Cash, Orange Money, Wave,
// Carte), attente de confirmation « sur le téléphone », succès / annulation.
// Aucun débit réel : le bouton Confirmer déclenche exactement les mêmes
// transitions d'état (PENDING → SUCCESS, plan PRO, Subscription, reçu) que
// le webhook de production.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { modeSaspay, urlApplication } from '@/lib/saspay';
import { activerAbonnement, marquerTransaction, formaterFcfa, libelleMethode } from '@/lib/subscription';
import { envoyerRecuPaiement, smtpEstConfigure } from '@/lib/mail';

const METHODES_SANDBOX = [
  { code: 'MTN_MOMO', libelle: 'MTN MoMo', detail: 'Confirmations par code USSD sur votre téléphone' },
  { code: 'MOOV_MONEY', libelle: 'Moov Money', detail: 'Confirmation par code secret Mobile Money' },
  { code: 'CELTIIS_CASH', libelle: 'Celtiis Cash', detail: 'Confirmation par code PIN Celtiis' },
  { code: 'ORANGE_MONEY', libelle: 'Orange Money', detail: 'Confirmation par code #144#' },
  { code: 'WAVE', libelle: 'Wave', detail: 'Confirmation dans l’application Wave' },
  { code: 'CARD', libelle: 'Carte bancaire', detail: 'Visa / Mastercard — 3-D Secure simulé' },
];

function pageHtml(titre: string, corps: string, retour: string): string {
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titre} — Saspay</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; margin: 0; }
  body { font-family: Inter, Arial, Helvetica, sans-serif; background: #F9FAFB; color: #111827; padding: 24px 16px; }
  .carte { max-width: 460px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(15,23,42,.08); }
  .haut { background: #111827; color: #FFFFFF; padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; }
  .haut .marque { font-weight: 700; font-size: 16px; letter-spacing: .2px; }
  .haut .badge { font-size: 10px; font-weight: 700; letter-spacing: .6px; background: #1F2937; color: #F9FAFB; border: 1px solid #374151; border-radius: 999px; padding: 4px 10px; }
  .contenu { padding: 22px; }
  h1 { font-size: 17px; font-weight: 700; letter-spacing: -.01em; }
  .ligne { display: flex; justify-content: space-between; font-size: 13.5px; padding: 7px 0; border-bottom: 1px solid #F3F4F6; }
  .ligne .etiquette { color: #6B7280; }
  .ligne .valeur { font-weight: 600; font-variant-numeric: tabular-nums; }
  .montant { font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .moyen { display: block; width: 100%; text-align: left; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px 14px; margin-top: 10px; cursor: pointer; text-decoration: none; color: #111827; transition: all .15s ease-out; }
  .moyen:hover { border-color: #1769FF; background: #F0F5FF; }
  .moyen .nom { font-weight: 600; font-size: 14px; }
  .moyen .detail { font-size: 11.5px; color: #6B7280; margin-top: 2px; }
  .note { margin-top: 16px; font-size: 11.5px; color: #6B7280; border: 1px dashed #D1D5DB; border-radius: 8px; padding: 10px 12px; background: #F9FAFB; }
  .actions { display: flex; gap: 10px; margin-top: 18px; }
  .bouton { flex: 1; display: inline-flex; justify-content: center; align-items: center; gap: 8px; padding: 12px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; text-decoration: none; transition: all .15s ease-out; }
  .succes { background: #1769FF; color: #FFFFFF; } .succes:hover { background: #1254CC; }
  .annuler { background: #FFFFFF; color: #EF4444; border: 1px solid #E5E7EB; } .annuler:hover { background: #FEF2F2; border-color: #EF4444; }
  .ok { color: #10B981; font-weight: 700; }
  a.lien { color: #1769FF; font-weight: 600; text-decoration: none; }
  a.lien:hover { color: #1254CC; }
</style></head>
<body><div class="carte">
  <div class="haut"><span class="marque">Saspay</span><span class="badge">SANDBOX · TEST</span></div>
  <div class="contenu">${corps}
    <p class="note">Environnement de démonstration FailleLab : aucun débit réel n’est effectué. En production, ce module est remplacé par le widget Saspay authentique et la confirmation arrive par webhook signé.</p>
    <p style="margin-top:14px;font-size:12.5px"><a class="lien" href="${retour}">Revenir à FailleLab</a></p>
  </div>
</div></body></html>`;
}

export async function GET(requete: NextRequest) {
  // La passerelle de simulation n'existe qu'en mode sandbox.
  if (modeSaspay() === 'live') {
    return new Response('Simulation désactivée : les clés Saspay réelles sont configurées.', { status: 404 });
  }

  const reference = requete.nextUrl.searchParams.get('ref');
  if (!reference) {
    return new Response('Référence manquante.', { status: 400 });
  }

  const session = await obtenirSession();
  if (!session) {
    return NextResponse.redirect(new URL('/connexion?redirection=/dashboard/abonnement', requete.nextUrl.origin));
  }

  const transaction = await prisma.paymentTransaction.findFirst({
    where: { reference, userId: session.userId },
    select: { reference: true, status: true, planType: true, amount: true, currency: true },
  });
  if (!transaction) {
    return new Response('Transaction introuvable pour ce compte.', { status: 404 });
  }

  const appUrl = urlApplication(requete.nextUrl.origin);
  const retour = `${appUrl}/dashboard/abonnement?ref=${encodeURIComponent(reference)}`;
  const methode = requete.nextUrl.searchParams.get('methode');
  const decision = requete.nextUrl.searchParams.get('decision');

  // --- Décision : succès -------------------------------------------------
  if (decision === 'SUCCES' && transaction.status !== 'SUCCESS') {
    const codeMethode = METHODES_SANDBOX.some((m) => m.code === methode) ? methode! : 'SANDBOX';
    const activation = await activerAbonnement({
      reference,
      saspayTransactionId: `SANDBOX-${Date.now()}-${reference.slice(-8)}`,
      paymentMethod: codeMethode,
      rawPayload: { simulation: true, reference, methode: codeMethode, statut: 'SUCCESS' },
    });

    if ((activation.statut === 'ACTIVE' || activation.statut === 'DEJA_TRAITE') && activation.proExpiresAt) {
      const utilisateur = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { name: true, email: true },
      });
      if (utilisateur && smtpEstConfigure()) {
        await envoyerRecuPaiement(utilisateur.email, utilisateur.name, {
          reference,
          libelleOffre: transaction.planType,
          montantFcfa: formaterFcfa(transaction.amount),
          methodePaiement: libelleMethode(codeMethode),
          validiteJusquA: activation.proExpiresAt.toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
        }).catch(() => null);
      }
    }
    // Page de confirmation statique DANS l'iframe : la modale détecte le
    // succès via son polling (/verify toutes les 3 s) et affiche l'animation
    // verte — aucun redoutage de navigation nécessaire.
    return new Response(
      `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Paiement confirmé — Saspay</title>
       <style>body{font-family:Inter,Arial,sans-serif;background:#F9FAFB;color:#111827;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
       .carte{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:36px 40px;text-align:center;max-width:380px;box-shadow:0 1px 3px rgba(15,23,42,.08)}
       .rond{width:64px;height:64px;border-radius:999px;background:#10B981/10;border:1px solid #10B981;display:inline-flex;align-items:center;justify-content:center}
       h1{font-size:17px;margin:14px 0 6px} p{font-size:13px;color:#6B7280;line-height:1.6}
       .ref{font-family:ui-monospace,monospace;font-size:12px;font-weight:700}</style></head>
       <body><div class="carte">
         <span class="rond"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>
         <h1>Paiement confirmé</h1>
         <p>Transaction <span class="ref">${reference}</span><br>validée (simulation sandbox).<br>Retournez à la fenêtre FailleLab.</p>
       </div></body></html>`,
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  // --- Décision : annulation ---------------------------------------------
  if (decision === 'ANNULE' && transaction.status === 'PENDING') {
    await marquerTransaction(reference, 'CANCELLED', { simulation: true, annule: true });
    return NextResponse.redirect(new URL('/dashboard/abonnement?paiement=annule', appUrl));
  }

  // --- Déjà traitée : renvoyer directement au tableau de bord -------------
  if (transaction.status === 'SUCCESS') {
    return NextResponse.redirect(new URL('/dashboard/abonnement?paiement=succes', appUrl));
  }
  if (transaction.status !== 'PENDING') {
    return NextResponse.redirect(new URL('/dashboard/abonnement?paiement=echoue', appUrl));
  }

  // --- Écran du moyen de paiement ----------------------------------------
  const libellePlan = transaction.planType === 'PRO_YEARLY' ? 'FailleLab PRO — Annuel (-25 %)' : 'FailleLab PRO — Mensuel';
  const page = pageHtml(
    'Paiement',
    `<h1>Paiement sécurisé</h1>
     <div style="margin-top:14px">
       <div class="ligne"><span class="etiquette">Marchand</span><span class="valeur">FailleLab</span></div>
       <div class="ligne"><span class="etiquette">Offre</span><span class="valeur">${libellePlan}</span></div>
       <div class="ligne"><span class="etiquette">Référence</span><span class="valeur">${reference}</span></div>
       <div class="ligne" style="border-bottom:none"><span class="etiquette">Montant à payer</span><span class="montant">${formaterFcfa(transaction.amount)}</span></div>
     </div>
     <div style="margin-top:12px">
       ${METHODES_SANDBOX.map(
         (m) =>
           `<a class="moyen" href="?ref=${encodeURIComponent(reference)}&methode=${m.code}&decision=SUCCES">
              <span class="nom">${m.libelle}</span>
              <span class="detail">${m.detail}</span>
            </a>`
       ).join('')}
     </div>
     <div class="actions">
       <a class="bouton annuler" href="?ref=${encodeURIComponent(reference)}&decision=ANNULE">Annuler le paiement</a>
     </div>`,
    retour
  );

  return new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}