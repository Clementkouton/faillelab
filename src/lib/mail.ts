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
