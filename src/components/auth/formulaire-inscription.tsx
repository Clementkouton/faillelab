"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { IconLock, IconMail, IconUser, IconAlertCircle, IconEye, IconEyeOff, IconCircleCheck, IconMailForward } from "@tabler/icons-react";

// ============================================================
// Validation Zod côté client (miroir du schéma API) : les erreurs
// de champ s'affichent sous chaque input avant tout appel réseau.
// ============================================================
const SCHEMA_INSCRIPTION = z.object({
  nom: z.string().trim().min(2, "2 caractères minimum.").max(60, "60 caractères maximum."),
  email: z.email("Adresse e-mail invalide.").max(180, "E-mail trop long."),
  motDePasse: z
    .string()
    .min(8, "8 caractères minimum.")
    .max(72, "72 caractères maximum.")
    .regex(/[A-Z]/, "Ajoutez au moins une majuscule.")
    .regex(/[a-z]/, "Ajoutez au moins une minuscule.")
    .regex(/[0-9]/, "Ajoutez au moins un chiffre."),
});

type ErreursChamps = Partial<Record<"nom" | "email" | "motDePasse", string>>;

interface Force {
  niveau: number; // 0 à 5
  libelle: string;
  couleur: string;
}

function evaluerForce(motDePasse: string): Force {
  let score = 0;
  if (motDePasse.length >= 8) score += 1;
  if (motDePasse.length >= 12) score += 1;
  if (/[A-Z]/.test(motDePasse) && /[a-z]/.test(motDePasse)) score += 1;
  if (/[0-9]/.test(motDePasse)) score += 1;
  if (/[^A-Za-z0-9]/.test(motDePasse)) score += 1;
  const niveaux: Omit<Force, "niveau">[] = [
    { libelle: "Très faible", couleur: "bg-danger" },
    { libelle: "Faible", couleur: "bg-danger" },
    { libelle: "Moyen", couleur: "bg-[#F59E0B]" },
    { libelle: "Bon", couleur: "bg-[#F59E0B]" },
    { libelle: "Fort", couleur: "bg-success" },
    { libelle: "Excellent", couleur: "bg-success" },
  ];
  return { niveau: score, ...niveaux[score] };
}

export default function FormulaireInscription() {
  const router = useRouter();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [afficher, setAfficher] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [charge, setCharge] = useState(false);
  const [succes, setSucces] = useState<{ message: string; lienDemo?: string } | null>(null);
  const [erreursChamps, setErreursChamps] = useState<ErreursChamps>({});

  const force = useMemo(() => evaluerForce(motDePasse), [motDePasse]);

  // Revalidation à chaud d'un champ déjà signalé en erreur.
  const revalider = (champ: keyof ErreursChamps, valeur: string) => {
    setErreursChamps((precedent) => {
      if (!precedent[champ]) return precedent;
      const resultat = SCHEMA_INSCRIPTION.shape[champ].safeParse(valeur);
      const suivant = { ...precedent };
      if (resultat.success) delete suivant[champ];
      else suivant[champ] = resultat.error.issues[0].message;
      return suivant;
    });
  };

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);

    // Validation Zod locale : aucun appel réseau si un champ est invalide.
    const resultat = SCHEMA_INSCRIPTION.safeParse({ nom, email, motDePasse });
    if (!resultat.success) {
      const erreurs: ErreursChamps = {};
      for (const probleme of resultat.error.issues) {
        const champ = probleme.path[0] as keyof ErreursChamps;
        if (!erreurs[champ]) erreurs[champ] = probleme.message;
      }
      setErreursChamps(erreurs);
      return;
    }

    setErreursChamps({});
    setCharge(true);
    try {
      const reponse = await fetch("/api/auth/inscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, email, motDePasse }),
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        setErreur(donnees.message ?? "Inscription impossible.");
        return;
      }
      if (donnees.verificationRequise) {
        setSucces({
          message: donnees.message,
          lienDemo: donnees.lienDemo,
        });
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setErreur("Erreur réseau — réessayez.");
    } finally {
      setCharge(false);
    }
  };

  if (succes) {
    return (
      <div className="rounded-lg border border-success/50 bg-success/10 p-6 text-center">
        <IconMailForward size={36} stroke={1.6} className="text-success mx-auto mb-3" />
        <h1 className="text-xl font-extrabold">Un e-mail de confirmation vous attend</h1>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{succes.message}</p>
        {succes.lienDemo && (
          <p className="mt-4 text-xs break-all">
            Mode prévisualisation (SMTP non configuré) —{" "}
            <a href={succes.lienDemo} className="text-primary font-semibold underline">
              confirmer mon e-mail maintenant
            </a>
          </p>
        )}
        <Link href="/connexion" className="mt-5 inline-block text-sm font-semibold text-primary hover:underline">
          Retour à la connexion
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">Créer votre compte</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Gratuit. Vos XP, votre rang et vos certificats vous attendent.
      </p>

      <form onSubmit={soumettre} className="mt-8 space-y-4" noValidate>
        <div>
          <label htmlFor="inscription-nom" className="block text-sm font-medium mb-1.5">
            Nom complet / Pseudo
          </label>
          <div className="relative">
            <IconUser size={17} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="inscription-nom"
              type="text"
              required
              autoComplete="name"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              onBlur={(e) => revalider("nom", e.target.value)}
              aria-invalid={Boolean(erreursChamps.nom)}
              aria-describedby={erreursChamps.nom ? "inscription-nom-erreur" : undefined}
              placeholder="Ex. : Camille Durand"
              className="w-full border border-input rounded-md pl-10 pr-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
          </div>
          {erreursChamps.nom && (
            <p id="inscription-nom-erreur" className="mt-1.5 text-xs font-medium text-danger">
              {erreursChamps.nom}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="inscription-email" className="block text-sm font-medium mb-1.5">
            Adresse e-mail
          </label>
          <div className="relative">
            <IconMail size={17} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="inscription-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={(e) => revalider("email", e.target.value)}
              aria-invalid={Boolean(erreursChamps.email)}
              aria-describedby={erreursChamps.email ? "inscription-email-erreur" : undefined}
              placeholder="vous@exemple.fr"
              className="w-full border border-input rounded-md pl-10 pr-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
          </div>
          {erreursChamps.email && (
            <p id="inscription-email-erreur" className="mt-1.5 text-xs font-medium text-danger">
              {erreursChamps.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="inscription-mdp" className="block text-sm font-medium mb-1.5">
            Mot de passe
          </label>
          <div className="relative">
            <IconLock size={17} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="inscription-mdp"
              type={afficher ? "text" : "password"}
              required
              autoComplete="new-password"
              value={motDePasse}
              onChange={(e) => {
                setMotDePasse(e.target.value);
                revalider("motDePasse", e.target.value);
              }}
              aria-invalid={Boolean(erreursChamps.motDePasse)}
              aria-describedby={erreursChamps.motDePasse ? "inscription-mdp-erreur" : undefined}
              placeholder="8 caractères min., majuscule, minuscule, chiffre"
              className="w-full border border-input rounded-md pl-10 pr-10 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={() => setAfficher((v) => !v)}
              aria-label={afficher ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {afficher ? <IconEyeOff size={17} stroke={1.8} /> : <IconEye size={17} stroke={1.8} />}
            </button>
          </div>

          {erreursChamps.motDePasse && (
            <p id="inscription-mdp-erreur" className="mt-1.5 text-xs font-medium text-danger">
              {erreursChamps.motDePasse}
            </p>
          )}

          {/* Indicateur de robustesse en temps réel */}
          <div className="mt-2" aria-live="polite">
            <div className="flex gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    motDePasse && i < force.niveau ? force.couleur : "bg-border"
                  }`}
                />
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Robustesse : <span className="font-semibold text-foreground">{motDePasse ? force.libelle : "—"}</span>
              {force.niveau >= 4 && <IconCircleCheck size={14} stroke={1.8} className="inline ml-1 text-success" />}
            </p>
          </div>
        </div>

        {erreur && (
          <p className="flex items-start gap-2 text-sm text-danger bg-danger/10 border border-danger/40 rounded-md p-3">
            <IconAlertCircle size={16} stroke={1.8} className="shrink-0 mt-0.5" />
            {erreur}
          </p>
        )}

        <button
          type="submit"
          disabled={charge}
          className="w-full bg-primary hover:bg-primary-hover disabled:opacity-60 text-primary-foreground font-semibold py-2.5 rounded-md text-sm transition-colors"
        >
          {charge ? "Création du compte…" : "Commencer gratuitement"}
        </button>

        <p className="text-xs text-muted-foreground leading-relaxed">
          En créant un compte, vous acceptez que vos exercices et votre progression soient
          enregistrés. FailleLab est un environnement pédagogique : aucune donnée réelle
          n&apos;est traitée dans les simulations.
        </p>
      </form>

      <p className="mt-6 text-sm text-muted-foreground text-center">
        Déjà inscrit ?{" "}
        <Link href="/connexion" className="text-primary font-semibold hover:underline">
          Se connecter
        </Link>
      </p>
    </div>
  );
}
