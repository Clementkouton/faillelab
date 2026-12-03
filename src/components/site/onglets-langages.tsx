"use client";

// Onglets interactifs Node.js / PHP / Python / Java — comparaison code vulnérable vs sécurisé.

import { useState } from "react";
import HlCode from "@/components/code/hl-code";
import { IconAlertTriangle, IconShieldCheck } from "@tabler/icons-react";

type Langage = "nodejs" | "php" | "python" | "java";

const LANGUES: { id: Langage; nom: string }[] = [
  { id: "nodejs", nom: "Node.js" },
  { id: "php", nom: "PHP" },
  { id: "python", nom: "Python" },
  { id: "java", nom: "Java" },
];

const CODES: Record<Langage, { vulnere: string; securise: string }> = {
  nodejs: {
    vulnere: `// ❌ La saisie utilisateur est collée dans le SQL
const sql = "SELECT * FROM utilisateurs\n WHERE email = '" + email + "'\n   AND motdepasse = '" + motdepasse + "'";
const [lignes] = await db.query(sql);

// Un payload ' OR '1'='1 ouvre la session admin
if (lignes.length > 0) {
  ouvrirSession(lignes[0]);
}`,
    securise: `// ✅ Requête préparée : structure et données séparées
const sql = 'SELECT * FROM utilisateurs\n WHERE email = ? AND motdepasse = ?';
const [lignes] = await db.query(sql, [email, motdepasse]);

// Le payload ' OR '1'='1 devient une simple valeur inoffensive
if (lignes.length > 0) {
  ouvrirSession(lignes[0]);
}`,
  },
  php: {
    vulnere: `<?php
// ❌ Interpolation directe dans la requête
$sql = "SELECT * FROM utilisateurs\n WHERE email = '$email'\n   AND motdepasse = '$motdepasse'";
$resultat = $pdo->query($sql)->fetch();

// Injection possible : ' OR '1'='1 --`,
    securise: `<?php
// ✅ PDO préparé avec paramètres nommés
$stmt = $pdo->prepare(
  'SELECT * FROM utilisateurs\n   WHERE email = :email AND motdepasse = :mdp'
);
$stmt->execute(['email' => $email, 'mdp' => $motdepasse]);
$resultat = $stmt->fetch();`,
  },
  python: {
    vulnere: `# ❌ f-string : la saisie devient du code SQL
curseur.execute(
  f"SELECT * FROM utilisateurs\n   WHERE email = '{email}'\n     AND motdepasse = '{motdepasse}'"
)
utilisateur = curseur.fetchone()`,
    securise: `# ✅ Paramètres %s transmis séparément par le driver
curseur.execute(
  'SELECT * FROM utilisateurs\n   WHERE email = %s AND motdepasse = %s',
  (email, motdepasse),
)
utilisateur = curseur.fetchone()`,
  },
  java: {
    vulnere: `// ❌ Statement + concaténation de chaînes
String sql = "SELECT * FROM utilisateurs\n WHERE email = '" + email
   + "' AND motdepasse = '" + motdepasse + "'";
Statement stmt = connexion.createStatement();
ResultSet rs = stmt.executeQuery(sql);`,
    securise: `// ✅ PreparedStatement + setString
String sql = "SELECT * FROM utilisateurs\n WHERE email = ? AND motdepasse = ?";
PreparedStatement stmt = connexion.prepareStatement(sql);
stmt.setString(1, email);
stmt.setString(2, motdepasse);
ResultSet rs = stmt.executeQuery();`,
  },
};

export default function OngletsLangages() {
  const [actif, setActif] = useState<Langage>("nodejs");
  const { vulnere, securise } = CODES[actif];

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Choix du langage">
        {LANGUES.map(({ id, nom }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={actif === id}
            onClick={() => setActif(id)}
            className={`px-4 py-2.5 rounded-md text-sm font-semibold transition-colors border ${
              actif === id
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-surface text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {nom}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-danger/50 overflow-hidden">
          <p className="flex items-center gap-2 text-sm font-semibold text-danger bg-danger/10 px-4 py-2.5 border-b border-danger/40">
            <IconAlertTriangle size={16} stroke={1.8} />
            Code vulnérable
          </p>
          <HlCode code={vulnere} langage={actif} lignesSurlignees={[{ ligne: 2, type: "vulnere" }]} />
        </div>
        <div className="rounded-lg border border-success/50 overflow-hidden">
          <p className="flex items-center gap-2 text-sm font-semibold text-success bg-success/10 px-4 py-2.5 border-b border-success/40">
            <IconShieldCheck size={16} stroke={1.8} />
            Code sécurisé
          </p>
          <HlCode code={securise} langage={actif} lignesSurlignees={[{ ligne: 2, type: "succes" }]} />
        </div>
      </div>
    </div>
  );
}
