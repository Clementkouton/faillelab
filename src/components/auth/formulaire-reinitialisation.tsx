"use client";

import { useState } from "react";
import Link from "next/link";
import { IconLock, IconAlertCircle, IconCircleCheck } from "@tabler/icons-react";

export default function FormulaireReinitialisation({ token }: { token: string }) {
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [charge, setCharge] = useState(false);
  const [reussi, setReussi] = useState(false);

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);

    if (motDePasse !== confirmation) {
      setErreur("Les deux mots de passe ne correspondent pas.");
      return;
    }
    if (motDePasse.length < 8 || !/[A-Z]/.test(motDePasse) || !/[a-z]/.test(motDePasse) || !/[0-9]/.test(motDePasse)) {
      setErreur("Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule et un chiffre.");
      return;
    }

    setCharge(true);
    try {
      const reponse = await fetch("/api/auth/reinitialiser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, motDePasse }),
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        setErreur(donnees.message ?? "Réinitialisation impossible.");
        return;
      }
      setReussi(true);
    } catch {
      setErreur("Erreur réseau — réessayez.");
    } finally {
      setCharge(false);
    }
  };

  if (!token) {
    return (
      <div className="rounded-lg border border-danger/50 bg-danger/10 p-6 text-center">
        <IconAlertCircle size={36} stroke={1.6} className="text-danger mx-auto mb-3" />
        <h1 className="text-xl font-extrabold">Lien invalide</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Aucun jeton de réinitialisation détecté. Demandez un nouveau lien depuis la page
          « Mot de passe oublié ».
        </p>
        <Link href="/mot-de-passe-oublie" className="mt-5 inline-block text-sm font-semibold text-primary hover:underline">
          Demander un nouveau lien
        </Link>
      </div>
    );
  }

  if (reussi) {
    return (
      <div className="rounded-lg border border-success/50 bg-success/10 p-6 text-center">
        <IconCircleCheck size={36} stroke={1.6} className="text-success mx-auto mb-3" />
        <h1 className="text-xl font-extrabold">Mot de passe réinitialisé</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
        </p>
        <Link
          href="/connexion"
          className="mt-5 inline-block bg-primary hover:bg-primary-hover text-white font-semibold px-6 py-2.5 rounded-md text-sm transition-colors"
        >
          Se connecter
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">Nouveau mot de passe</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Choisissez un mot de passe robuste : 8 caractères minimum, avec majuscule, minuscule et chiffre.
      </p>

      <form onSubmit={soumettre} className="mt-8 space-y-4" noValidate>
        <div>
          <label htmlFor="reinit-mdp" className="block text-sm font-medium mb-1.5">
            Nouveau mot de passe
          </label>
          <div className="relative">
            <IconLock size={17} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="reinit-mdp"
              type="password"
              required
              autoComplete="new-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              className="w-full border border-input rounded-md pl-10 pr-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
          </div>
        </div>
        <div>
          <label htmlFor="reinit-confirm" className="block text-sm font-medium mb-1.5">
            Confirmer le mot de passe
          </label>
          <div className="relative">
            <IconLock size={17} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="reinit-confirm"
              type="password"
              required
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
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
          {charge ? "Réinitialisation…" : "Réinitialiser mon mot de passe"}
        </button>
      </form>
    </div>
  );
}
