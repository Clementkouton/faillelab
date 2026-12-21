"use client";

import { useState } from "react";
import Link from "next/link";
import { IconMail, IconAlertCircle, IconCircleCheck, IconMailForward } from "@tabler/icons-react";

export default function FormulaireMotDePasseOublie() {
  const [email, setEmail] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [charge, setCharge] = useState(false);
  const [succes, setSucces] = useState<{ message: string; lienDemo?: string } | null>(null);

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setCharge(true);
    try {
      const reponse = await fetch("/api/auth/mot-de-passe-oublie", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const donnees = await reponse.json();
      setSucces({ message: donnees.message ?? "Demande enregistrée.", lienDemo: donnees.lienDemo });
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
        <h1 className="text-xl font-extrabold">Demande enregistrée</h1>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{succes.message}</p>
        {succes.lienDemo && (
          <p className="mt-4 text-xs break-all">
            Mode prévisualisation (SMTP non configuré) —{" "}
            <a href={succes.lienDemo} className="text-primary font-semibold underline">
              réinitialiser mon mot de passe maintenant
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
      <h1 className="text-2xl font-extrabold tracking-tight">Mot de passe oublié ?</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Saisissez votre e-mail : nous vous envoyons un lien de réinitialisation valable 1 heure.
      </p>

      <form onSubmit={soumettre} className="mt-8 space-y-4" noValidate>
        <div>
          <label htmlFor="oubli-email" className="block text-sm font-medium mb-1.5">
            Adresse e-mail
          </label>
          <div className="relative">
            <IconMail size={17} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="oubli-email"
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
          {charge ? "Envoi…" : "Envoyer le lien de réinitialisation"}
        </button>
      </form>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <IconCircleCheck size={14} stroke={1.8} className="text-success" />
        Aucun changement de mot de passe ne se fait sans ce lien : votre compte reste protégé.
      </p>
    </div>
  );
}
