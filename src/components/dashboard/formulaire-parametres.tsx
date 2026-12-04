"use client";

// Paramètres : profil (nom, e-mail), mot de passe, langage préféré des correctifs.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconSettings, IconLoader2, IconCircleCheck, IconAlertCircle } from "@tabler/icons-react";

const LANGAGES = [
  { id: "javascript", label: "JavaScript / Node.js" },
  { id: "php", label: "PHP" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
];

export default function FormulaireParametres({
  nomInitial,
  emailInitial,
  langageInitial,
}: {
  nomInitial: string;
  emailInitial: string;
  langageInitial: string;
}) {
  const router = useRouter();
  const [nom, setNom] = useState(nomInitial);
  const [email, setEmail] = useState(emailInitial);
  const [langage, setLangage] = useState(langageInitial);
  const [motDePasseActuel, setMotDePasseActuel] = useState("");
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [message, setMessage] = useState<{ texte: string; type: "succes" | "erreur" } | null>(null);
  const [charge, setCharge] = useState(false);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setCharge(true);
    try {
      const reponse = await fetch("/api/parametres", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom,
          email,
          langage,
          ...(nouveauMotDePasse ? { motDePasseActuel, nouveauMotDePasse } : {}),
        }),
      });
      const donnees = await reponse.json();
      if (reponse.ok) {
        setMessage({ texte: donnees.message ?? "Paramètres enregistrés.", type: "succes" });
        setMotDePasseActuel("");
        setNouveauMotDePasse("");
        router.refresh();
      } else {
        setMessage({ texte: donnees.message ?? "Enregistrement impossible.", type: "erreur" });
      }
    } catch {
      setMessage({ texte: "Erreur réseau — réessayez.", type: "erreur" });
    } finally {
      setCharge(false);
    }
  };

  return (
    <form onSubmit={enregistrer} className="space-y-6 max-w-2xl">
      <div className="rounded-lg border border-border bg-surface p-6">
        <h2 className="flex items-center gap-2 font-bold mb-5">
          <IconSettings size={18} stroke={1.8} className="text-primary" />
          Profil
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="param-nom" className="block text-sm font-medium mb-1.5">Nom complet / Pseudo</label>
            <input
              id="param-nom"
              type="text"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full border border-input rounded-md px-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="param-email" className="block text-sm font-medium mb-1.5">Adresse e-mail</label>
            <input
              id="param-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-input rounded-md px-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="mt-5">
          <p className="text-sm font-medium mb-2">Langage préféré des correctifs (labs & auditeur)</p>
          <div className="flex flex-wrap gap-2">
            {LANGAGES.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLangage(l.id)}
                className={`px-3.5 py-2 rounded-md text-sm font-semibold border transition-colors ${
                  langage === l.id ? "bg-primary text-white border-primary" : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface p-6">
        <h2 className="font-bold mb-5">Changer de mot de passe</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="param-mdp-actuel" className="block text-sm font-medium mb-1.5">Mot de passe actuel</label>
            <input
              id="param-mdp-actuel"
              type="password"
              value={motDePasseActuel}
              onChange={(e) => setMotDePasseActuel(e.target.value)}
              autoComplete="current-password"
              className="w-full border border-input rounded-md px-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="param-nouveau-mdp" className="block text-sm font-medium mb-1.5">
              Nouveau mot de passe <span className="text-muted-foreground text-xs">(8 car. min, majuscule, minuscule, chiffre)</span>
            </label>
            <input
              id="param-nouveau-mdp"
              type="password"
              value={nouveauMotDePasse}
              onChange={(e) => setNouveauMotDePasse(e.target.value)}
              autoComplete="new-password"
              className="w-full border border-input rounded-md px-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      {message && (
        <p
          className={`flex items-center gap-2 text-sm rounded-md border px-4 py-3 ${
            message.type === "succes"
              ? "border-success/50 bg-success/10 text-success"
              : "border-danger/50 bg-danger/10 text-danger"
          }`}
        >
          {message.type === "succes" ? <IconCircleCheck size={16} stroke={1.8} /> : <IconAlertCircle size={16} stroke={1.8} />}
          {message.texte}
        </p>
      )}

      <button
        type="submit"
        disabled={charge}
        className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
      >
        {charge && <IconLoader2 size={16} className="animate-spin" />}
        Enregistrer les modifications
      </button>
    </form>
  );
}
