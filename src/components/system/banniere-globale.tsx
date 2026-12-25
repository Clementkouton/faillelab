// Bannière d'annonce globale (SystemConfig.globalBanner*) — affichée tout
// en haut de la Landing Page et du Dashboard quand globalBannerActive = true.
// Fond bleu électrique #1769FF (charte, zéro dégradé).

import { IconSpeakerphone } from "@tabler/icons-react";

export default function BanniereGlobale({ texte }: { texte: string }) {
  return (
    <div
      role="status"
      className="bg-[#1769FF] text-white px-4 py-2.5 text-sm font-medium flex items-center justify-center gap-2 text-center"
    >
      <IconSpeakerphone size={17} stroke={1.8} className="shrink-0" aria-hidden="true" />
      <span>{texte}</span>
    </div>
  );
}
