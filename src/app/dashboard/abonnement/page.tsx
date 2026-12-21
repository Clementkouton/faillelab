// Abonnement & facturation — page du dashboard (serveur).
// Affiche : statut PRO actif + date d'expiration, compteur IA du jour,
// historique complet des transactions Saspay (Date, Référence, Montant
// FCFA, Moyen de paiement, Statut) et les boutons de souscription.

import { prisma } from "@/lib/prisma";
import { obtenirSession, obtenirUtilisateur } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import {
  estProActif,
  joursRestantsPro,
  QUOTA_IA_GRATUIT_JOUR,
  formaterFcfa,
  libelleMethode,
} from "@/lib/subscription";
import ActionsAbonnement from "@/components/billing/actions-abonnement";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  IconAlertCircle,
  IconBolt,
  IconCalendarEvent,
  IconCircleCheck,
  IconCircleX,
  IconClock,
  IconCreditCard,
  IconCrown,
  IconInfinity,
  IconRefresh,
  IconReceipt,
} from "@tabler/icons-react";

export const metadata = { title: "Abonnement — FailleLab" };

const STYLE_STATUT: Record<string, string> = {
  SUCCESS: "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/50",
  PENDING: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/50",
  FAILED: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/50",
  CANCELLED: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/50",
};

const LIBELLE_STATUT: Record<string, string> = {
  SUCCESS: "Payé",
  PENDING: "En attente",
  FAILED: "Échec",
  CANCELLED: "Annulé",
};

function dateCourte(d: Date | null | undefined): string {
  if (!d) return "—";
  return format(d, "dd MMM yyyy", { locale: fr });
}

function dateComplete(d: Date | null | undefined): string {
  if (!d) return "—";
  return format(d, "dd MMMM yyyy", { locale: fr });
}

export default async function PageAbonnement({
  searchParams,
}: {
  searchParams: Promise<{ paiement?: string; ref?: string }>;
}) {
  const session = await obtenirSession();
  if (!session) return null;

  const { paiement } = await searchParams;

  const utilisateur = await essayer(
    () =>
      prisma.user.findUnique({
        where: { id: session.userId },
        select: {
          plan: true,
          role: true,
          proExpiresAt: true,
          dailyAiUsageCount: true,
          lastAiUsageReset: true,
        },
      }),
    null
  );

  const transactions = await essayer(
    () =>
      prisma.paymentTransaction.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          reference: true,
          planType: true,
          amount: true,
          currency: true,
          status: true,
          paymentMethod: true,
          createdAt: true,
        },
      }),
    []
  );

  const proActif = estProActif(utilisateur);
  const jours = joursRestantsPro(utilisateur?.proExpiresAt);
  const quotaJour =
    utilisateur && utilisateur.lastAiUsageReset
      ? utilisateur.lastAiUsageReset.toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10)
        ? utilisateur.dailyAiUsageCount
        : 0
      : 0;
  const limiteIa = proActif ? null : QUOTA_IA_GRATUIT_JOUR;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight leading-tight">Abonnement &amp; facturation</h1>
        <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
          Votre plan FailleLab, votre quota IA du jour et l&apos;historique complet de vos paiements Saspay.
        </p>
      </header>

      {/* Bannières de retour de paiement (sandbox / return_url) */}
      {paiement === "succes" && (
        <div className="flex items-center gap-2.5 rounded-lg border border-[#10B981]/50 bg-[#10B981]/10 px-4 py-3 text-sm text-[#10B981]">
          <IconCircleCheck size={18} stroke={1.8} className="shrink-0" />
          Paiement confirmé — votre abonnement PRO est actif.
        </div>
      )}
      {paiement === "annule" && (
        <div className="flex items-center gap-2.5 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-4 py-3 text-sm text-[#F59E0B]">
          <IconAlertCircle size={18} stroke={1.8} className="shrink-0" />
          Paiement annulé avant confirmation — aucun montant n&apos;a été débité.
        </div>
      )}
      {paiement === "echoue" && (
        <div className="flex items-center gap-2.5 rounded-lg border border-[#EF4444]/50 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]">
          <IconAlertCircle size={18} stroke={1.8} className="shrink-0" />
          La transaction n&apos;a pas abouti. Vous pouvez réessayer à tout moment.
        </div>
      )}

      {/* Statut + quota IA */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">Plan actuel</p>
            {proActif ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1769FF]/50 bg-[#1769FF]/10 px-3 py-1 text-xs font-bold text-[#1769FF]">
                <IconCrown size={13} stroke={2} />
                PRO actif
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                {utilisateur?.plan === "TEAM" ? "TEAM" : "Gratuit"}
              </span>
            )}
          </div>

          {proActif ? (
            <div className="mt-4 space-y-2.5 text-sm">
              <p className="flex items-center gap-2 text-muted-foreground">
                <IconCalendarEvent size={16} stroke={1.8} className="text-[#1769FF] shrink-0" />
                Valide jusqu&apos;au{" "}
                <strong className="text-foreground tabular-nums">{dateComplete(utilisateur?.proExpiresAt)}</strong>
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <IconRefresh size={16} stroke={1.8} className="text-[#10B981] shrink-0" />
                Chaque nouveau paiement prolonge la date d&apos;expiration existante.
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {jours} jour{jours > 1 ? "s" : ""} restant{jours > 1 ? "s" : ""}
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Passez à <strong className="text-foreground">FailleLab PRO</strong> : 25 labs avancés, tuteur IA
                illimité, Crise SOC Live, générateur Config CSP et certificats vérifiables.
              </p>
              <ActionsAbonnement
                libelleAnnuel="Annuel — 58 000 FCFA (-25 %)"
                libelleMensuel="Mensuel — 6 500 FCFA"
              />
            </div>
          )}

          {proActif && (
            <div className="mt-4 pt-4 border-t border-border">
              <ActionsAbonnement libelleAnnuel="Prolonger 1 an — 58 000 FCFA" libelleMensuel="Prolonger 1 mois — 6 500 FCFA" />
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm font-semibold flex items-center gap-2">
            <IconBolt size={16} stroke={1.8} className="text-[#1769FF]" />
            Tuteur IA Groq — aujourd&apos;hui
          </p>
          {limiteIa === null ? (
            <div className="mt-4">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <IconInfinity size={18} stroke={1.8} className="text-[#10B981] shrink-0" />
                Requêtes <strong className="text-foreground">illimitées</strong> avec votre plan PRO.
              </p>
              <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                {quotaJour} requête{quotaJour > 1 ? "s" : ""} déjà utilisée{quotaJour > 1 ? "s" : ""} aujourd&apos;hui.
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground text-2xl font-bold tracking-tight tabular-nums">
                    {Math.min(quotaJour, limiteIa)}
                  </strong>
                  <span className="tabular-nums"> / {limiteIa} requêtes</span>
                </p>
                {quotaJour >= limiteIa && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-2.5 py-1 text-[11px] font-bold text-[#F59E0B]">
                    <IconClock size={12} stroke={2} />
                    Quota atteint
                  </span>
                )}
              </div>
              <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-[#1769FF] transition-all duration-200"
                  style={{ width: `${Math.min(100, (quotaJour / limiteIa) * 100)}%` }}
                />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Le compteur se remet à zéro chaque jour. Les membres PRO ne sont jamais limités.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Historique des transactions */}
      <section className="rounded-xl border border-border bg-surface overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
          <IconReceipt size={18} stroke={1.8} className="text-[#1769FF]" />
          <h2 className="text-sm font-semibold">Historique des transactions Saspay</h2>
        </div>

        {transactions.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <IconCreditCard size={32} stroke={1.4} className="mx-auto text-muted-foreground/60" />
            <p className="mt-3 text-sm text-muted-foreground">
              Aucune transaction pour le moment. Vos paiements apparaîtront ici avec leur reçu.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Date</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Référence</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Offre</th>
                  <th className="px-4 py-2.5 font-semibold text-right whitespace-nowrap">Montant</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Moyen de paiement</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Statut</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.reference} className="border-b border-border last:border-b-0">
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted-foreground">
                      {dateCourte(t.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{t.reference}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {t.planType === "PRO_YEARLY" ? "PRO annuel" : "PRO mensuel"}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap font-semibold tabular-nums">
                      {formaterFcfa(t.amount)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      {libelleMethode(t.paymentMethod)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                          STYLE_STATUT[t.status] ?? "border-border bg-muted text-muted-foreground"
                        }`}
                      >
                        {t.status === "SUCCESS" ? (
                          <IconCircleCheck size={12} stroke={2} />
                        ) : t.status === "PENDING" ? (
                          <IconClock size={12} stroke={2} />
                        ) : (
                          <IconCircleX size={12} stroke={2} />
                        )}
                        {LIBELLE_STATUT[t.status] ?? t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}