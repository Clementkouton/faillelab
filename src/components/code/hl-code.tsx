// Coloration syntaxique maison (aucune dépendance externe).
// Couvre JavaScript/TypeScript, PHP, Python, Java, SQL et HTML simple.

const MOTSCLEFS: Record<string, Set<string>> = {
  nodejs: new Set([
    "import", "from", "export", "default", "const", "let", "var", "function", "async", "await",
    "return", "if", "else", "for", "while", "new", "class", "extends", "try", "catch", "finally",
    "throw", "typeof", "of", "in", "null", "undefined", "true", "false", "this", "switch", "case", "break", "continue",
  ]),
  php: new Set([
    "php", "function", "return", "if", "else", "elseif", "foreach", "for", "while", "echo", "print",
    "null", "true", "false", "new", "class", "public", "private", "protected", "static", "try", "catch",
    "throw", "require", "include", "use", "exit", "int", "string", "bool", "float", "declare", "strict_types",
  ]),
  python: new Set([
    "def", "return", "if", "elif", "else", "for", "while", "import", "from", "as", "class", "try",
    "except", "finally", "raise", "with", "lambda", "None", "True", "False", "and", "or", "not", "in", "is", "pass", "yield", "async", "await",
  ]),
  java: new Set([
    "public", "private", "protected", "class", "interface", "extends", "implements", "new", "return",
    "if", "else", "for", "while", "try", "catch", "finally", "throw", "throws", "static", "final",
    "void", "int", "long", "double", "boolean", "String", "var", "null", "true", "false", "this", "import", "package", "Optional",
  ]),
  sql: new Set([
    "SELECT", "FROM", "WHERE", "AND", "OR", "INSERT", "INTO", "VALUES", "UPDATE", "SET", "DELETE",
    "JOIN", "LEFT", "INNER", "ON", "GROUP", "BY", "ORDER", "LIMIT", "UNION", "NULL", "AS", "CREATE", "TABLE", "DROP", "COMMIT",
  ]),
};

interface Jeton {
  texte: string;
  classe: string;
}

function classePour(mot: string, langage: string, suiviParenthese: boolean): string {
  const clefs = MOTSCLEFS[langage] ?? MOTSCLEFS.nodejs;
  const maj = mot.toUpperCase();
  if (langage === "sql" && clefs.has(maj)) return "hl-motclef";
  if (clefs.has(mot) || (langage !== "sql" && clefs.has(maj))) return "hl-motclef";
  if (suiviParenthese) return "hl-fonction";
  return "hl-identifiant";
}

function tokeniserLigne(ligne: string, langage: string): Jeton[] {
  const jetons: Jeton[] = [];
  let i = 0;
  const estPythonOuPhp = langage === "python" || langage === "php";

  while (i < ligne.length) {
    const reste = ligne.slice(i);

    // Commentaires ligne (// sauf dans une URL https://)
    if (reste.startsWith("//") && (i === 0 || /\s|[({;,=]/.test(ligne[i - 1]))) {
      jetons.push({ texte: reste, classe: "hl-commentaire" });
      break;
    }
    if (estPythonOuPhp && reste.startsWith("#")) {
      jetons.push({ texte: reste, classe: "hl-commentaire" });
      break;
    }
    // Commentaires bloc /* ... */
    if (reste.startsWith("/*")) {
      const fin = reste.indexOf("*/", 2);
      const morceau = fin === -1 ? reste : reste.slice(0, fin + 2);
      jetons.push({ texte: morceau, classe: "hl-commentaire" });
      i += morceau.length;
      continue;
    }
    // Balises HTML/JSX simples
    if (/^<\/?[A-Za-z][\w-]*/.test(reste)) {
      const m = reste.match(/^<\/?[A-Za-z][\w-]*/) as RegExpMatchArray;
      jetons.push({ texte: m[0], classe: "hl-motclef" });
      i += m[0].length;
      continue;
    }
    // Chaînes ' " `
    const guillemet = reste[0];
    if (guillemet === '"' || guillemet === "'" || guillemet === "`") {
      let j = 1;
      while (j < reste.length) {
        if (reste[j] === "\\") { j += 2; continue; }
        if (reste[j] === guillemet) { j += 1; break; }
        j += 1;
      }
      jetons.push({ texte: reste.slice(0, j), classe: "hl-chaine" });
      i += j;
      continue;
    }
    // Nombres
    const nombre = reste.match(/^\d+(?:\.\d+)?/);
    if (nombre) {
      jetons.push({ texte: nombre[0], classe: "hl-nombre" });
      i += nombre[0].length;
      continue;
    }
    // Identifiants / mots-clefs
    const mot = reste.match(/^[A-Za-z_À-ÿ][\wÀ-ÿ]*/);
    if (mot) {
      const apres = reste.slice(mot[0].length).match(/^\s*\(/);
      jetons.push({ texte: mot[0], classe: classePour(mot[0], langage, Boolean(apres)) });
      i += mot[0].length;
      continue;
    }
    // Un caractère quelconque
    jetons.push({ texte: reste[0], classe: "hl-identifiant" });
    i += 1;
  }

  return jetons;
}

export function HlCode({
  code,
  langage = "nodejs",
  lignesSurlignees,
  numerosDeLigne = false,
  ligneCliquable,
  surClicLigne,
}: {
  code: string;
  langage?: string;
  /** Numéros de lignes (1-indexés) à surligner. */
  lignesSurlignees?: { ligne: number; type: "vulnere" | "succes" }[];
  numerosDeLigne?: boolean;
  /** Numéro de ligne sélectionné (revue de code). */
  ligneCliquable?: number | null;
  surClicLigne?: (ligne: number) => void;
}) {
  const lignes = code.replace(/\n$/, "").split("\n");
  const mapSurligne = new Map(lignesSurlignees?.map((l) => [l.ligne, l.type]) ?? []);

  return (
    <pre className="hl-cadre text-[13px] leading-relaxed overflow-x-auto p-4 rounded-lg border border-[#374151] font-mono min-w-0">
      <code className="block">
        {lignes.map((ligne, idx) => {
          const numero = idx + 1;
          const surligne = mapSurligne.get(numero);
          const selectionnee = ligneCliquable === numero;
          const jetons = tokeniserLigne(ligne, langage);
          return (
            <div
              key={numero}
              className={[
                "flex",
                surligne === "vulnere" ? "bg-[rgba(239,68,68,0.16)]" : "",
                surligne === "succes" ? "bg-[rgba(16,185,129,0.14)]" : "",
                surClicLigne ? "cursor-pointer hover:bg-[rgba(23,105,255,0.12)]" : "",
                selectionnee ? "bg-[rgba(23,105,255,0.22)] ring-1 ring-[#1769FF]" : "",
              ].join(" ")}
              onClick={surClicLigne ? () => surClicLigne(numero) : undefined}
              role={surClicLigne ? "button" : undefined}
              aria-label={surClicLigne ? `Ligne ${numero}` : undefined}
            >
              {numerosDeLigne && (
                <span className="select-none text-[#6b7280] w-9 shrink-0 text-right pr-3 tabular-nums">{numero}</span>
              )}
              <span className="whitespace-pre">
                {jetons.length === 0 ? " " : jetons.map((t, k) => <span key={k} className={t.classe}>{t.texte}</span>)}
              </span>
            </div>
          );
        })}
      </code>
    </pre>
  );
}

export default HlCode;
