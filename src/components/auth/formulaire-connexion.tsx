"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconLock, IconMail, IconAlertCircle, IconInfoCircle, IconEye, IconEyeOff } from "@tabler/icons-react";

export default function FormulaireConnexion({
  redirection,
  verification,
}: {
  redirection?: string;
  verification?: "ok" | "expire";
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [afficher, setAfficher] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(
    verification === "ok"
      ? "E-mail vérifié avec succès ! Votre compte est activé, connectez-vous."
      : verification === "expire"
        ? "Ce lien de vérification est invalide ou déjà utilisé. Connectez-vous, ou recréez un compte."
        : null
  );
  const [charge, setCharge] = useState(false);

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setInfo(null);
    setCharge(true);
    try {
      const reponse = await fetch("/api/auth/connexion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, motDePasse }),
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        setErreur(donnees.message ?? "Connexion impossible.");
        return;
      }
      router.push(redirection || "/dashboard");
      router.refresh();
    } catch {
      setErreur("Erreur réseau — réessayez.");
    } finally {
      setCharge(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">Content de vous revoir</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Connectez-vous pour reprendre votre progression et vos labs en cours.
      </p>

      <form onSubmit={soumettre} className="mt-8 space-y-4" noValidate>
        <div>
          <label htmlFor="connexion-email" className="block text-sm font-medium mb-1.5">
            Adresse e-mail
          </label>
          <div className="relative">
            <IconMail size={17} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="connexion-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.fr"
              className="w-full border border-input rounded-md pl-10 pr-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="connexion-mdp" className="block text-sm font-medium">
              Mot de passe
            </label>
            <Link href="/mot-de-passe-oublie" className="text-xs font-medium text-primary hover:underline">
              Mot de passe oublié ?
            </Link>
          </div>
          <div className="relative">
            <IconLock size={17} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="connexion-mdp"
              type={afficher ? "text" : "password"}
              required
              autoComplete="current-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              placeholder="Votre mot de passe"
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
        </div>

        {erreur && (
          <p className="flex items-start gap-2 text-sm text-danger bg-danger/10 border border-danger/40 rounded-md p-3">
            <IconAlertCircle size={16} stroke={1.8} className="shrink-0 mt-0.5" />
            {erreur}
          </p>
        )}
        {info && (
          <p className="flex items-start gap-2 text-sm text-muted-foreground bg-surface border border-border rounded-md p-3">
            <IconInfoCircle size={16} stroke={1.8} className="shrink-0 mt-0.5 text-primary" />
            {info}
          </p>
        )}

        <button
          type="submit"
          disabled={charge}
          className="w-full bg-primary hover:bg-primary-hover disabled:opacity-60 text-primary-foreground font-semibold py-2.5 rounded-md text-sm transition-colors"
        >
          {charge ? "Connexion…" : "Se connecter"}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted-foreground text-center">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="text-primary font-semibold hover:underline">
          Créer un compte gratuit
        </Link>
      </p>

      <div className="mt-6 rounded-md border border-border bg-surface p-3.5 text-xs text-muted-foreground">
        <p className="font-semibold text-foreground mb-1">Compte de démonstration</p>
        <p>
          E-mail : <code className="font-mono text-primary">demo@faillelab.fr</code> — Mot de passe :{" "}
          <code className="font-mono text-primary">Demo1234!</code>
        </p>
      </div>
    </div>
  );
}
