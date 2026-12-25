"use client";

// Mes certificats : état du parcours, génération du certificat officiel,
// impression PDF et lien public de vérification.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  IconCertificate,
  IconCircleCheck,
  IconLock,
  IconLoader2,
  IconPrinter,
  IconLink,
  IconBolt,
} from "@tabler/icons-react";

interface Certificat {
  id: string;
  certificateCode: string;
  title: string;
  issuedAt: string;
}

export default function MesCertificats({ urlApp }: { urlApp: string }) {
  const router = useRouter();
  const [certificats, setCertificats] = useState<Certificat[]>([]);
  const [charge, setCharge] = useState(true);
  const [message, setMessage] = useState<{ texte: string; type: "succes" | "info" } | null>(null);
  const [generation, setGeneration] = useState(false);

  const charger = useCallback(async () => {
    try {
      const reponse = await fetch("/api/certificat");
      const donnees = await reponse.json();
      setCertificats(donnees.certificats ?? []);
    } catch {
      setCertificats([]);
    } finally {
      setCharge(false);
    }
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  const generer = async () => {
    setGeneration(true);
    setMessage(null);
    try {
      const reponse = await fetch("/api/certificat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const donnees = await reponse.json();
      if (reponse.ok) {
        setMessage({ texte: donnees.message ?? "Certificat généré !", type: "succes" });
        await charger();
        router.refresh();
      } else {
        setMessage({ texte: donnees.message ?? "Génération impossible.", type: "info" });
      }
    } catch {
      setMessage({ texte: "Erreur réseau — réessayez.", type: "info" });
    } finally {
      setGeneration(false);
    }
  };

  if (charge) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
        <IconLoader2 size={18} className="animate-spin" />
        Chargement…
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Bloc de génération */}
      <div className="rounded-lg border border-primary/60 bg-primary/5 p-6">
        <h2 className="flex items-center gap-2 font-extrabold text-lg">
          <IconCertificate size={22} stroke={1.6} className="text-primary" />
          Certificat officiel FailleLab
        </h2>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-2xl">
          Terminez les <strong className="text-foreground">6 modules du parcours fondamental</strong> pour
          débloquer votre certificat : imprimable en PDF, avec un code unique vérifiable
          publiquement par un recruteur.
        </p>

        {message && (
          <p
            className={`mt-4 text-sm rounded-md border px-4 py-2.5 ${
              message.type === "succes"
                ? "border-success/50 bg-success/10 text-success"
                : "border-border bg-surface text-muted-foreground"
            }`}
          >
            {message.texte}
          </p>
        )}

        <button
          type="button"
          onClick={generer}
          disabled={generation}
          className="mt-5 inline-flex items-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-60 text-primary-foreground font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
        >
          {generation ? <IconLoader2 size={16} className="animate-spin" /> : <IconBolt size={16} stroke={1.8} />}
          Générer mon certificat
        </button>
      </div>

      {/* Liste */}
      {certificats.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {certificats.map((c) => (
            <div key={c.id} className="rounded-lg border border-success/50 bg-success/5 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-extrabold leading-snug">{c.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Délivré le {new Date(c.issuedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                  <p className="text-xs font-mono font-bold text-success mt-2">Code : {c.certificateCode}</p>
                </div>
                <IconCircleCheck size={26} stroke={1.6} className="text-success shrink-0" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={`/certificat/${c.certificateCode}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 border border-success/50 text-success rounded-md px-3 py-2 text-xs font-semibold hover:bg-success/10 transition-colors"
                >
                  <IconLink size={14} stroke={1.8} />
                  Lien public de vérification
                </Link>
                <Link
                  href={`/certificat/${c.certificateCode}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-md px-3 py-2 text-xs font-semibold transition-colors"
                >
                  <IconPrinter size={14} stroke={1.8} />
                  Ouvrir & imprimer en PDF
                </Link>
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground break-all">
                {urlApp}/certificat/{c.certificateCode}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-surface p-6 flex items-start gap-3">
          <IconLock size={20} stroke={1.7} className="text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground leading-relaxed">
            Aucun certificat pour l&apos;instant. Chaque lab terminé vous rapproche du parcours
            complet — consultez <Link href="/dashboard/labs" className="text-primary font-semibold hover:underline">Cours &amp; Labs OWASP</Link>.
          </p>
        </div>
      )}
    </div>
  );
}
