"use client";

// FAQ interactive — accordéon sans dépendance, accessible au clavier.

import { useState } from "react";
import { IconChevronDown } from "@tabler/icons-react";

const QUESTIONS = [
  {
    q: "FailleLab est-il un outil de piratage ?",
    r: "Non. FailleLab est une plateforme éducative : toutes les simulations se déroulent dans des environnements factices (.local) hébergés dans le laboratoire. Vous apprenez à comprendre et corriger les failles, jamais à attaquer des systèmes réels. Le tuteur IA refuse d'ailleurs toute demande visant un vrai domaine.",
  },
  {
    q: "Faut-il des connaissances préalables pour commencer ?",
    r: "Les leçons « Débutant » (Injection SQL, XSS, hachage faible) supposent seulement de connaître les bases du HTML et d'un langage serveur. Chaque lab explique la vulnérabilité pas à pas, avec des indices à trois niveaux et un mémo téléchargeable à la fin.",
  },
  {
    q: "Comment fonctionne le tuteur IA propulsé par Groq ?",
    r: "Un modèle LLM (llama-3.3-70b-versatile) est branché en temps réel sur chaque leçon : il connaît l'étape en cours, votre payload et votre langage préféré. Il peut expliquer votre payload, donner un indice à 3 niveaux ou vérifier votre correctif — sans jamais vous donner la solution d'un coup.",
  },
  {
    q: "Quels langages sont couverts par les correctifs ?",
    r: "Node.js (Express), PHP (PDO), Python (Flask/Django) et Java (Spring/JSP). À chaque étape « Défense », vous comparez le code vulnérable et le code sécurisé dans votre langage, puis vous écrivez votre propre correctif dans l'éditeur Monaco.",
  },
  {
    q: "Le certificat de fin de parcours est-il vérifiable ?",
    r: "Oui. Une fois les 6 modules du parcours fondamental terminés, un certificat avec un code unique est généré. Il est imprimable en PDF et publiquement vérifiable sur une page dédiée — pratique à partager avec un recruteur.",
  },
  {
    q: "Mes données et mes exercices sont-ils conservés ?",
    r: "Votre progression, vos XP, votre rang et l'historique de l'auditeur de code sont stockés dans une base PostgreSQL Neon. Vous pouvez demander la suppression complète de votre compte depuis la page Paramètres à tout moment.",
  },
];

export default function FaqAccordeon() {
  const [ouvert, setOuvert] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {QUESTIONS.map((item, idx) => {
        const actif = ouvert === idx;
        return (
          <div
            key={idx}
            className={`rounded-lg border overflow-hidden transition-colors ${
              actif ? "border-primary/60 bg-surface" : "border-border bg-background"
            }`}
          >
            <button
              type="button"
              aria-expanded={actif}
              aria-controls={`faq-panneau-${idx}`}
              onClick={() => setOuvert(actif ? null : idx)}
              className="w-full flex items-center justify-between gap-4 text-left px-5 py-4 font-semibold text-sm sm:text-base"
            >
              <span>{item.q}</span>
              <IconChevronDown
                size={18}
                stroke={2}
                className={`shrink-0 text-muted-foreground transition-transform ${actif ? "rotate-180 text-primary" : ""}`}
              />
            </button>
            {actif && (
              <div id={`faq-panneau-${idx}`} className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">
                {item.r}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
