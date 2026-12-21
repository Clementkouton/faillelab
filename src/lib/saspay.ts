// ============================================================
// Client serveur Saspay — agrégateur de paiements béninois et
// régionaux (Mobile Money MTN/Moov/Celtiis, Orange Money, Wave,
// cartes bancaires Visa/Mastercard).
//
// Modes :
// - LIVE  : SASPAY_PUBLIC_KEY + SASPAY_SECRET_KEY configurées →
//           appels réels à l'API Saspay (SASPAY_API_URL).
// - SANDBOX : clés absentes (ou SASPAY_MODE="sandbox") → session
//           de paiement simulée hébergée par FailleLab
//           (/api/billing/saspay/simuler) : parcours complet de
//           démo sans débit réel, mêmes transitions d'état que le
//           live (PENDING → SUCCESS/FAILED/CANCELLED).
//
// Sécurité webhook : signature HMAC-SHA256 du corps brut avec
// SASPAY_WEBHOOK_SECRET, comparée en temps constant.
// ============================================================

import crypto from 'node:crypto';

const URL_API = (process.env.SASPAY_API_URL ?? 'https://saspay.me').replace(/\/+$/, '');
const URL_APP_DEFAUT = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
const CLE_PUBLIQUE = process.env.SASPAY_PUBLIC_KEY ?? '';
const CLE_SECRETE = process.env.SASPAY_SECRET_KEY ?? '';
const SECRET_WEBHOOK = process.env.SASPAY_WEBHOOK_SECRET ?? '';

export type ModeSaspay = 'live' | 'sandbox';

/** true si les clés Saspay réelles sont présentes → appels API réels. */
export function saspayEstConfigure(): boolean {
  return Boolean(CLE_PUBLIQUE && CLE_SECRETE);
}

/** Mode effectif : live si configuré et non forcé en sandbox, sinon sandbox. */
export function modeSaspay(): ModeSaspay {
  if (saspayEstConfigure() && process.env.SASPAY_MODE !== 'sandbox') return 'live';
  return 'sandbox';
}

/** Erreur typée pour distinguer les échecs Saspay des erreurs internes. */
export class ErreurSaspay extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErreurSaspay';
  }
}

// ------------------------------------------------------------
// Référence de transaction
// ------------------------------------------------------------

/** Génère une référence unique ex. "FL-PRO-1734567890-XXXX". */
export function genererReference(): string {
  const suffixe = crypto.randomBytes(3).toString('base64url').replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase().padEnd(4, 'X');
  return `FL-PRO-${Math.floor(Date.now() / 1000)}-${suffixe}`;
}

// ------------------------------------------------------------
// Signature du webhook (HMAC-SHA256, comparaison temps constant)
// ------------------------------------------------------------

export function verifierSignatureWebhook(corpsBrut: string, signatureRecue: string | null): boolean {
  if (!SECRET_WEBHOOK || !signatureRecue) return false;
  const attendue = crypto.createHmac('sha256', SECRET_WEBHOOK).update(corpsBrut, 'utf8').digest('hex');
  const recue = signatureRecue.replace(/^sha256=/i, '').trim().toLowerCase();
  const a = Buffer.from(attendue, 'utf8');
  const b = Buffer.from(recue, 'utf8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

/** En-tête de signature attendu par Saspay. */
export const EN_TETE_SIGNATURE_WEBHOOK = 'x-saspay-signature';

// ------------------------------------------------------------
// Normalisation des statuts
// ------------------------------------------------------------

export type StatutSaspay = 'SUCCESS' | 'PENDING' | 'FAILED' | 'CANCELLED' | 'INCONNU';

const SUCCES = new Set(['SUCCESS', 'COMPLETED', 'COMPLETE', 'PAID', 'APPROVED', 'ACCEPTED']);
const ECHOUE = new Set(['FAILED', 'FAIL', 'ERROR', 'DECLINED', 'REJECTED', 'EXPIRED']);
const ANNULE = new Set(['CANCELLED', 'CANCELED', 'ABANDONED']);

export function normaliserStatut(statut: string | null | undefined): StatutSaspay {
  if (!statut) return 'INCONNU';
  const s = String(statut).trim().toUpperCase();
  if (SUCCES.has(s)) return 'SUCCESS';
  if (ECHOUE.has(s)) return 'FAILED';
  if (ANNULE.has(s)) return 'CANCELLED';
  if (s === 'PENDING' || s === 'INITIATED' || s === 'PROCESSING' || s === 'AWAITING_PAYMENT' || s === 'AWAITING_CUSTOMER') {
    return 'PENDING';
  }
  return 'INCONNU';
}

// ------------------------------------------------------------
// Extraction souple des champs des réponses Saspay
// ------------------------------------------------------------

function extraireChamp(objet: unknown, cles: string[]): string | undefined {
  if (!objet || typeof objet !== 'object') return undefined;
  const source = objet as Record<string, unknown>;
  for (const cle of cles) {
    const valeur = source[cle];
    if (typeof valeur === 'string' && valeur.length > 0) return valeur;
    if (typeof valeur === 'number') return String(valeur);
  }
  // Recherche récursive dans data / transaction / payment imbriqués.
  for (const conteneur of ['data', 'transaction', 'payment', 'result']) {
    const imbrique = source[conteneur];
    if (imbrique && typeof imbrique === 'object') {
      const resultat = extraireChamp(imbrique, cles);
      if (resultat) return resultat;
    }
  }
  return undefined;
}

// ------------------------------------------------------------
// Initialisation d'une session de paiement (côté serveur)
// ------------------------------------------------------------

export interface ParametresInitiation {
  reference: string;
  amount: number;
  currency: 'XOF';
  customer_email: string;
  customer_name: string;
  description: string;
  callback_url: string;
  return_url: string;
}

export interface SessionPaiement {
  mode: ModeSaspay;
  checkoutUrl: string;
  saspayTransactionId: string | null;
}

/**
 * Crée la session de paiement Saspay côté serveur.
 * LIVE : POST {SASPAY_API_URL}/api/v1/payments/initiate puis lecture souple
 * de l'URL de paiement (checkout_url / payment_url / link / redirect_url…).
 * SANDBOX : URL de simulation FailleLab, même contrat de sortie.
 */
export async function initierPaiementSaspay(parametres: ParametresInitiation): Promise<SessionPaiement> {
  const mode = modeSaspay();

  if (mode === 'sandbox') {
    return {
      mode: 'sandbox',
      checkoutUrl: `${URL_APP_DEFAUT}/api/billing/saspay/simuler?ref=${encodeURIComponent(parametres.reference)}`,
      saspayTransactionId: null,
    };
  }

  let reponse: Response;
  try {
    reponse = await fetch(`${URL_API}/api/v1/payments/initiate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Public-Key': CLE_PUBLIQUE,
        Authorization: `Bearer ${CLE_SECRETE}`,
      },
      body: JSON.stringify({ ...parametres, public_key: CLE_PUBLIQUE }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (erreur) {
    throw new ErreurSaspay(
      `Saspay injoignable pendant l'initialisation : ${erreur instanceof Error ? erreur.message : 'erreur réseau'}`
    );
  }

  const texte = await reponse.text();
  if (!reponse.ok) {
    throw new ErreurSaspay(`Saspay a refusé l'initialisation (HTTP ${reponse.status}) : ${texte.slice(0, 300)}`);
  }

  let corps: unknown;
  try {
    corps = JSON.parse(texte);
  } catch {
    throw new ErreurSaspay('Réponse Saspay illisible (JSON attendu).');
  }

  const checkoutUrl = extraireChamp(corps, [
    'checkout_url',
    'payment_url',
    'checkoutUrl',
    'paymentUrl',
    'redirect_url',
    'redirectUrl',
    'link',
    'url',
  ]);
  const saspayTransactionId = extraireChamp(corps, [
    'transaction_id',
    'saspay_transaction_id',
    'transactionId',
    'id',
    'reference_saspay',
  ]);

  if (!checkoutUrl) {
    throw new ErreurSaspay("Saspay n'a renvoyé aucune URL de paiement exploitable.");
  }

  return { mode: 'live', checkoutUrl, saspayTransactionId: saspayTransactionId ?? null };
}

// ------------------------------------------------------------
// Vérification serveur d'un paiement (statut côté Saspay)
// ------------------------------------------------------------

export interface VerificationSaspay {
  statut: StatutSaspay;
  saspayTransactionId: string | null;
  paymentMethod: string | null;
  brut: unknown;
}

/**
 * Interroge Saspay pour connaître le statut réel d'une transaction
 * (utilisé quand le webhook n'est pas encore arrivé).
 * En mode sandbox, il n'y a rien à interroger : statut INCONNU retourné.
 */
export async function verifierPaiementSaspay(reference: string): Promise<VerificationSaspay> {
  if (modeSaspay() === 'sandbox') {
    return { statut: 'INCONNU', saspayTransactionId: null, paymentMethod: null, brut: null };
  }

  let reponse: Response;
  try {
    reponse = await fetch(
      `${URL_API}/api/v1/payments/${encodeURIComponent(reference)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-Public-Key': CLE_PUBLIQUE,
          Authorization: `Bearer ${CLE_SECRETE}`,
        },
        signal: AbortSignal.timeout(15000),
      }
    );
  } catch (erreur) {
    throw new ErreurSaspay(
      `Saspay injoignable pendant la vérification : ${erreur instanceof Error ? erreur.message : 'erreur réseau'}`
    );
  }

  const texte = await reponse.text();
  if (!reponse.ok) {
    throw new ErreurSaspay(`Saspay a refusé la vérification (HTTP ${reponse.status}).`);
  }

  let corps: unknown;
  try {
    corps = JSON.parse(texte);
  } catch {
    throw new ErreurSaspay('Réponse de vérification Saspay illisible (JSON attendu).');
  }

  return {
    statut: normaliserStatut(extraireChamp(corps, ['status', 'state', 'payment_status'])),
    saspayTransactionId: extraireChamp(corps, ['transaction_id', 'transactionId', 'id']) ?? null,
    paymentMethod: extraireChamp(corps, ['payment_method', 'paymentMethod', 'method', 'channel']) ?? null,
    brut: corps,
  };
}

// ------------------------------------------------------------
// URL publique de l'application (callback / return_url)
// ------------------------------------------------------------

export function urlApplication(originSecours: string): string {
  return URL_APP_DEFAUT || originSecours;
}