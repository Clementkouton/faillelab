"use client";

// Panneau latéral du Tuteur IA (Groq) : chat libre contextuel + actions rapides.
// Le streaming est consommé depuis /api/assistant (réponse en texte brut).

import { useCallback, useRef, useState } from "react";
import {
  IconBrain,
  IconX,
  IconSend,
  IconBulb,
  IconShieldCheck,
  IconCrosshair,
  IconLoader2,
} from "@tabler/icons-react";

export interface ContexteAssistantProps {
  leconSlug: string;
  nomLecon: string;
  libelleEtape: string;
  langage: string;
  payload: string;
  code: string;
}

interface Message {
  role: "user" | "assistant";
  contenu: string;
}

export default function AssistantPanel({
  contexte,
  ouvert,
  onFermer,
}: {
  contexte: ContexteAssistantProps;
  ouvert: boolean;
  onFermer: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [saisie, setSaisie] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [niveauIndice, setNiveauIndice] = useState<1 | 2 | 3>(1);
  const idFluxRef = useRef(0);

  const envoyer = useCallback(
    async (texteUtilisateur: string) => {
      const idFlux = ++idFluxRef.current;
      setMessages((m) => [...m, { role: "user", contenu: texteUtilisateur }, { role: "assistant", contenu: "" }]);
      setEnCours(true);
      try {
        const reponse = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: texteUtilisateur,
            leconSlug: contexte.leconSlug,
            nomLecon: contexte.nomLecon,
            etape: contexte.libelleEtape,
            langage: contexte.langage,
            payload: contexte.payload,
            code: contexte.code,
          }),
        });
        if (!reponse.ok || !reponse.body) {
          throw new Error("réponse invalide");
        }
        const lecteur = reponse.body.getReader();
        const decodeur = new TextDecoder();
        let fini = false;
        while (!fini && idFluxRef.current === idFlux) {
          const { done, value } = await lecteur.read();
          if (done) break;
          const morceau = decodeur.decode(value, { stream: true });
          if (morceau) {
            setMessages((m) => {
              const copie = [...m];
              copie[copie.length - 1] = {
                role: "assistant",
                contenu: copie[copie.length - 1].contenu + morceau,
              };
              return copie;
            });
          }
        }
      } catch {
        setMessages((m) => {
          const copie = [...m];
          copie[copie.length - 1] = {
            role: "assistant",
            contenu: "Le tuteur IA est momentanément indisponible. Réessayez dans quelques instants.",
          };
          return copie;
        });
      } finally {
        if (idFluxRef.current === idFlux) setEnCours(false);
      }
    },
    [contexte]
  );

  const demanderPayload = () => {
    if (!contexte.payload) {
      setMessages((m) => [
        ...m,
        { role: "assistant", contenu: "Saisissez d'abord une charge utile dans le simulateur de l'étape 1, puis relancez « Expliquer mon payload »." },
      ]);
      return;
    }
    void envoyer(`Explique mon payload : ${contexte.payload}`);
  };

  const demanderIndice = () => {
    void envoyer(`Donne-moi l'indice niveau ${niveauIndice} pour cette étape du lab.`);
    setNiveauIndice((n) => (n === 1 ? 2 : n === 2 ? 3 : 1));
  };

  const verifierCode = () => {
    if (!contexte.code.trim()) {
      setMessages((m) => [
        ...m,
        { role: "assistant", contenu: "Votre éditeur de correctif est vide : rendez-vous à l'étape 4 (Blue Team) pour écrire votre code." },
      ]);
      return;
    }
    void envoyer("Vérifie mon correctif et dis-moi s'il bloque l'attaque sans casser la fonctionnalité légitime.");
  };

  if (!ouvert) return null;

  return (
    <div className="fixed inset-0 z-50 lg:inset-y-0 lg:right-0 lg:left-auto lg:w-[420px]">
      <button type="button" className="absolute inset-0 bg-black/50" onClick={onFermer} aria-label="Fermer le tuteur IA" />
      <aside className="absolute right-0 top-0 bottom-0 w-full lg:w-[420px] bg-background border-l border-border flex flex-col shadow-2xl">
        <header className="flex items-center gap-2 px-4 h-14 border-b border-border bg-[#111827]">
          <IconBrain size={20} stroke={1.8} className="text-[#1769FF]" />
          <div className="min-w-0">
            <p className="text-white text-sm font-bold leading-tight">Tuteur IA — Groq</p>
            <p className="text-[10px] text-[#9CA3AF] truncate">{contexte.nomLecon}</p>
          </div>
          <button type="button" onClick={onFermer} aria-label="Fermer" className="ml-auto text-[#9CA3AF] hover:text-white">
            <IconX size={20} stroke={1.8} />
          </button>
        </header>

        <div className="p-3 border-b border-border grid grid-cols-3 gap-2 bg-surface">
          <button
            type="button"
            onClick={demanderPayload}
            disabled={enCours}
            className="flex flex-col items-center gap-1 rounded-md border border-border bg-background px-2 py-2.5 text-[11px] font-semibold hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
          >
            <IconCrosshair size={16} stroke={1.8} className="text-danger" />
            Expliquer mon payload
          </button>
          <button
            type="button"
            onClick={demanderIndice}
            disabled={enCours}
            className="flex flex-col items-center gap-1 rounded-md border border-border bg-background px-2 py-2.5 text-[11px] font-semibold hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
          >
            <IconBulb size={16} stroke={1.8} className="text-[#F59E0B]" />
            Indice (niv. {niveauIndice})
          </button>
          <button
            type="button"
            onClick={verifierCode}
            disabled={enCours}
            className="flex flex-col items-center gap-1 rounded-md border border-border bg-background px-2 py-2.5 text-[11px] font-semibold hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
          >
            <IconShieldCheck size={16} stroke={1.8} className="text-success" />
            Vérifier mon code
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-semibold text-foreground">Bonjour, je suis votre tuteur sécurité.</p>
              <p className="leading-relaxed">
                Je connais cette leçon, votre étape en cours ({contexte.libelleEtape}) et votre langage ({contexte.langage}).
                Posez vos questions, demandez un indice à 3 niveaux, ou faites analyser votre payload.
              </p>
              <p className="text-xs leading-relaxed">
                Rappel éthique : je vous accompagne uniquement dans les environnements simulés de FailleLab.
                Je refuse toute aide visant un vrai système externe.
              </p>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={`max-w-[92%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-primary text-white"
                    : "bg-surface border border-border text-foreground"
                }`}
              >
                {m.contenu || (
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <IconLoader2 size={14} className="animate-spin" />
                    Le tuteur réfléchit…
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          className="p-3 border-t border-border flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const texte = saisie.trim();
            if (!texte || enCours) return;
            setSaisie("");
            void envoyer(texte);
          }}
        >
          <input
            type="text"
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            placeholder="Posez votre question au tuteur…"
            aria-label="Message au tuteur IA"
            className="flex-1 border border-input rounded-md px-3 py-2.5 text-sm bg-background focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={enCours || !saisie.trim()}
            aria-label="Envoyer"
            className="bg-primary hover:bg-primary-hover disabled:opacity-50 text-white rounded-md px-3.5 transition-colors"
          >
            <IconSend size={18} stroke={1.8} />
          </button>
        </form>
      </aside>
    </div>
  );
}
