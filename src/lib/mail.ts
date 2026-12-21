// Envoi d'e-mails transactionnels via Gmail SMTP (Nodemailer).
// Si GMAIL_USER / GMAIL_APP_PASSWORD ne sont pas configurés, les messages
// sont journalisés côté serveur et les liens sont retournés à l'appelant
// (mode démonstration — utile en prévisualisation locale sans SMTP).

import nodemailer, { type Transporter } from 'nodemailer';

const URL_APP = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

let transporteur: Transporter | null = null;

function smtpConfigure(): boolean {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

function obtenirTransporteur(): Transporter {
  if (!transporteur) {
    transporteur = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, ''),
      },
    });
  }
  return transporteur;
}

const STYLE = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;border:2px solid #1769FF;border-radius:8px;overflow:hidden">
    <div style="background:#111827;padding:20px 28px">
      <span style="font-size:20px;font-weight:700;color:#FFFFFF">Faille</span><span style="font-size:20px;font-weight:700;color:#1769FF">Lab</span>
      <div style="color:#9CA3AF;font-size:12px;margin-top:2px">Comprenez les failles. Blindez votre code.</div>
    </div>
    <div style="padding:28px;color:#111827;background:#FFFFFF">{{CORPS}}</div>
    <div style="background:#F9FAFB;border-top:1px solid #E5E7EB;padding:14px 28px;font-size:11px;color:#6B7280">
      E-mail automatique de la plateforme éducative FailleLab — ne répondez pas à ce message.
    </div>
  </div>`;

async function envoyer(destinataire: string, sujet: string, corpsHtml: string): Promise<{ envoye: boolean }> {
  const html = STYLE.replace('{{CORPS}}', corpsHtml);

  if (!smtpConfigure()) {
    console.log(`[mail] SMTP non configuré — e-mail simulé à ${destinataire} : ${sujet}`);
    return { envoye: false };
  }

  try {
    await obtenirTransporteur().sendMail({
      from: `FailleLab <${process.env.GMAIL_USER}>`,
      to: destinataire,
      subject: sujet,
      html,
    });
    return { envoye: true };
  } catch (erreur) {
    console.error('[mail] Échec d’envoi :', erreur);
    return { envoye: false };
  }
}

export async function envoyerLienVerification(destinataire: string, nom: string, token: string) {
  const lien = `${URL_APP}/api/auth/verifier?token=${token}`;
  const resultat = await envoyer(
    destinataire,
    'FailleLab — Confirmez votre adresse e-mail',
    `<h2 style="color:#111827;margin-top:0">Bienvenue ${nom} !</h2>
     <p>Confirmez votre adresse e-mail pour activer votre compte FailleLab :</p>
     <p><a href="${lien}" style="background:#1769FF;color:#FFFFFF;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold">Confirmer mon e-mail</a></p>
     <p style="color:#6B7280;font-size:13px">Ou copiez ce lien : <br><code style="font-size:12px">${lien}</code></p>
     <p style="color:#6B7280;font-size:13px">Ce lien expire dans 24 heures.</p>`
  );
  return { ...resultat, lien };
}

export async function envoyerLienReinitialisation(destinataire: string, nom: string, token: string) {
  const lien = `${URL_APP}/reinitialiser?token=${token}`;
  const resultat = await envoyer(
    destinataire,
    'FailleLab — Réinitialisation de votre mot de passe',
    `<h2 style="color:#111827;margin-top:0">Bonjour ${nom},</h2>
     <p>Vous avez demandé la réinitialisation de votre mot de passe :</p>
     <p><a href="${lien}" style="background:#1769FF;color:#FFFFFF;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold">Réinitialiser mon mot de passe</a></p>
     <p style="color:#6B7280;font-size:13px">Ou copiez ce lien : <br><code style="font-size:12px">${lien}</code></p>
     <p style="color:#6B7280;font-size:13px">Ce lien expire dans 1 heure. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.</p>`
  );
  return { ...resultat, lien };
}

export async function envoyerNotificationCertificat(
  destinataire: string,
  nom: string,
  titre: string,
  code: string
) {
  const lien = `${URL_APP}/certificat/${code}`;
  return envoyer(
    destinataire,
    `FailleLab — Certificat obtenu : ${titre}`,
    `<h2 style="color:#111827;margin-top:0">Félicitations ${nom} !</h2>
     <p>Vous avez obtenu le certificat <strong>${titre}</strong>.</p>
     <p>Code de vérification publique : <strong>${code}</strong></p>
     <p><a href="${lien}" style="background:#1769FF;color:#FFFFFF;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold">Voir mon certificat</a></p>
     <p style="color:#6B7280;font-size:13px">Partagez ce lien avec vos recruteurs : ils pourront vérifier son authenticité.</p>`
  );
}

export function smtpEstConfigure(): boolean {
  return smtpConfigure();
}

// ---------------------------------------------------------------------------
// Programme Bug Bounty interne : accusé de réception au chasseur + notification
// à l'équipe (GMAIL_USER). Sans SMTP configuré, les e-mails sont journalisés.
// ---------------------------------------------------------------------------

export async function envoyerAccuseSignalement(
  destinataire: string,
  nom: string,
  reference: string,
  titre: string,
  severite: string
) {
  return envoyer(
    destinataire,
    `FailleLab — Signalement reçu : ${reference}`,
    `<h2 style="color:#111827;margin-top:0">Merci ${nom} !</h2>
     <p>Votre signalement a bien été enregistré dans le programme Bug Bounty interne.</p>
     <table style="border-collapse:collapse;font-size:14px">
       <tr><td style="padding:4px 14px 4px 0;color:#6B7280">Référence</td><td style="font-weight:bold">${reference}</td></tr>
       <tr><td style="padding:4px 14px 4px 0;color:#6B7280">Titre</td><td>${titre}</td></tr>
       <tr><td style="padding:4px 14px 4px 0;color:#6B7280">Sévérité estimée</td><td>${severite}</td></tr>
       <tr><td style="padding:4px 14px 4px 0;color:#6B7280">Statut</td><td style="color:#F59E0B;font-weight:bold">En attente d'analyse</td></tr>
     </table>
     <p style="color:#6B7280;font-size:13px">Notre équipe analyse votre rapport : si votre découverte est validée, vous recevrez <strong>+500 XP</strong> et votre entrée dans le Hall of Fame « Chasseur Éthique ».</p>`
  );
}

export async function envoyerNotificationSignalement(
  reference: string,
  titre: string,
  categorie: string,
  severite: string,
  auteur: string,
  emailAuteur: string
) {
  const destinataire = process.env.GMAIL_USER;
  if (!destinataire || !smtpConfigure()) {
    console.log(`[mail] Notification bug bounty simulée : ${reference} — ${titre} (${severite}) par ${auteur}`);
    return { envoye: false };
  }
  return envoyer(
    destinataire,
    `[Bug Bounty ${severite}] ${reference} — ${titre}`,
    `<h2 style="color:#111827;margin-top:0">Nouveau signalement ${reference}</h2>
     <table style="border-collapse:collapse;font-size:14px">
       <tr><td style="padding:4px 14px 4px 0;color:#6B7280">Titre</td><td><strong>${titre}</strong></td></tr>
       <tr><td style="padding:4px 14px 4px 0;color:#6B7280">Catégorie</td><td>${categorie}</td></tr>
       <tr><td style="padding:4px 14px 4px 0;color:#6B7280">Sévérité</td><td style="font-weight:bold;color:#EF4444">${severite}</td></tr>
       <tr><td style="padding:4px 14px 4px 0;color:#6B7280">Auteur</td><td>${auteur} (${emailAuteur})</td></tr>
     </table>
     <p style="color:#6B7280;font-size:13px">Ouvrez le dashboard FailleLab → Bug Bounty pour qualifier le rapport.</p>`
  );
}
