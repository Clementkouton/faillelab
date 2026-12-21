// Données partagées de l'accordéon interactif de code
// (InteractiveCodeAccordion) : comparaison Code vulnérable vs Code
// sécurisé pour les 4 langages supportés par FailleLab.

export type LangageCode = "nodejs" | "php" | "python" | "java";

export interface LangageDef {
  id: LangageCode;
  nom: string;
  /** Libellé secondaire affiché dans le panneau déployé. */
  sousTitre: string;
  vulnere: string;
  securise: string;
}

export const LANGAGES_CODE: LangageDef[] = [
  {
    id: "nodejs",
    nom: "Node.js",
    sousTitre: "Requêtes préparées avec mysql2 / pg",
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
  {
    id: "php",
    nom: "PHP",
    sousTitre: "PDO préparé avec paramètres nommés",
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
  {
    id: "python",
    nom: "Python",
    sousTitre: "Paramètres transmis séparément au driver",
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
  {
    id: "java",
    nom: "Java",
    sousTitre: "PreparedStatement + setString",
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
];
