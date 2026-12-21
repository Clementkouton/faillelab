"use client";

// Éditeur de correctif : Monaco Editor synchronisé avec le bouton Soleil /
// Lune (next-themes). Passe dynamiquement du thème sombre (base « vs-dark »)
// au thème clair (base « vs », équivalent de « light ») avec les couleurs de
// la charte FailleLab. Repli automatique sur une zone de texte stylisée si le
// CDN n'est pas joignable (6 secondes).

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { IconBrandCodesandbox, IconCodePlus, IconPencilOff } from "@tabler/icons-react";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-surface text-muted-foreground text-sm">
      Chargement de Monaco…
    </div>
  ),
});

const LANGUES_MONACO: Record<string, string> = {
  nodejs: "javascript",
  php: "php",
  python: "python",
  java: "java",
};

export default function EditeurCorrectif({
  valeur,
  onChange,
  langage,
  hauteur = 380,
}: {
  valeur: string;
  onChange: (valeur: string) => void;
  langage: string;
  hauteur?: number;
}) {
  const [monacoPret, setMonacoPret] = useState(false);
  const [repliForce, setRepliForce] = useState(false);
  const minuteurRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Thème actuel de la plateforme : sombre par défaut (defaultTheme="dark"),
  // bascule instantanément au clic sur le bouton Soleil / Lune.
  const { resolvedTheme } = useTheme();
  const sombreActif = resolvedTheme !== "light";
  const themeMonaco = sombreActif ? "faillelab-sombre" : "faillelab-clair";

  useEffect(() => {
    minuteurRef.current = setTimeout(() => {
      setRepliForce((v) => (monacoPret ? v : true));
    }, 6000);
    return () => {
      if (minuteurRef.current) clearTimeout(minuteurRef.current);
    };
  }, [monacoPret]);

  const langMonaco = LANGUES_MONACO[langage] ?? "javascript";

  return (
    <div className="relative rounded-lg overflow-hidden border border-border">
      {repliForce && !monacoPret ? (
        <div>
          <p className="flex items-center gap-2 text-xs text-muted-foreground bg-surface border-b border-border px-3 py-2">
            <IconPencilOff size={14} stroke={1.8} />
            Éditeur simple (Monaco indisponible) — vos modifications sont conservées.
          </p>
          <textarea
            value={valeur}
            onChange={(e) => onChange(e.target.value)}
            spellCheck={false}
            aria-label="Éditeur de correctif"
            style={{ height: hauteur }}
            className="w-full bg-white text-[#111827] font-mono text-[13px] leading-relaxed p-4 focus:outline-none resize-y dark:bg-[#0b1220] dark:text-[#E5E7EB]"
          />
        </div>
      ) : (
        <>
          <MonacoEditor
            height={`${hauteur}px`}
            language={langMonaco}
            theme={themeMonaco}
            value={valeur}
            onChange={(v) => onChange(v ?? "")}
            onMount={() => {
              setMonacoPret(true);
              if (minuteurRef.current) clearTimeout(minuteurRef.current);
            }}
            beforeMount={(monaco) => {
              // Mode sombre — base « vs-dark », fond terminal de la charte.
              monaco.editor.defineTheme("faillelab-sombre", {
                base: "vs-dark",
                inherit: true,
                rules: [{ token: "comment", foreground: "6B7280", fontStyle: "italic" }],
                colors: {
                  "editor.background": "#0B1220",
                  "editorLineNumber.foreground": "#374151",
                  "editor.selectionBackground": "#1769FF55",
                },
              });
              // Mode clair — base « vs » (thème light), fond blanc strict.
              monaco.editor.defineTheme("faillelab-clair", {
                base: "vs",
                inherit: true,
                rules: [{ token: "comment", foreground: "6B7280", fontStyle: "italic" }],
                colors: {
                  "editor.background": "#FFFFFF",
                  "editorLineNumber.foreground": "#9CA3AF",
                  "editor.selectionBackground": "#1769FF33",
                },
              });
            }}
            options={{
              fontSize: 13,
              minimap: { enabled: false },
              lineNumbers: "on",
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              padding: { top: 12, bottom: 12 },
            }}
          />
          {!monacoPret && !repliForce && (
            <button
              type="button"
              onClick={() => setRepliForce(true)}
              className="absolute top-2 right-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-background border border-border rounded px-2 py-1 hover:text-foreground"
            >
              <IconCodePlus size={13} stroke={1.8} />
              Utiliser l&apos;éditeur simple
            </button>
          )}
        </>
      )}
      <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground bg-surface border-t border-border px-3 py-1.5">
        <IconBrandCodesandbox size={12} stroke={1.8} />
        Étape Blue Team — éditez le code serveur ci-dessus, puis testez votre correctif.
      </p>
    </div>
  );
}
