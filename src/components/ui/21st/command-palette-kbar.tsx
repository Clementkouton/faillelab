"use client";

// ============================================================
// CommandPaletteKbar — inspiré de « Command Menu ⌘K » du catalogue
// communautaire 21st.dev, construit sur cmdk + Radix Dialog.
//
// Modale de recherche rapide globale : Ctrl+K / ⌘K depuis la Navbar
// publique ou le Header du Dashboard, ou clic sur le bouton
// « Rechercher » (fonction ouvrirPalette()). Permet d'ouvrir
// instantanément n'importe lequel des 31 labs, des outils SecOps
// ou des pages de navigation.
//
// Le composant reçoit ses données en props depuis les layouts
// serveur (chargerCatalogue) : aucune clé API, aucune requête
// réseau à l'ouverture.
// ============================================================

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { IconArrowRight, IconFlask2, IconSearch, IconTool, IconWorld } from "@tabler/icons-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

/** Entrée de recherche : lab, outil ou page. */
export interface EntreePalette {
  titre: string;
  href: string;
  /** Ligne secondaire (parcours, XP, description courte). */
  meta?: string;
  /** Nom du groupe (ex. « 1. Injections & Web ») — labs uniquement. */
  groupe?: string;
}

interface CommandPaletteKbarProps {
  labs: EntreePalette[];
  outils: EntreePalette[];
  navigation: EntreePalette[];
}

/** Ouvre la palette depuis n'importe quel bouton déclencheur du DOM. */
export function ouvrirPalette() {
  window.dispatchEvent(new CustomEvent("faillelab:palette-ouvrir"));
}

export default function CommandPaletteKbar({ labs, outils, navigation }: CommandPaletteKbarProps) {
  const [ouvert, setOuvert] = useState(false);
  const router = useRouter();

  // Raccourci global ⌘K / Ctrl+K + écoute des déclencheurs externes.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOuvert((v) => !v);
      }
    };
    const surEvenement = () => setOuvert(true);
    window.addEventListener("keydown", surTouche);
    window.addEventListener("faillelab:palette-ouvrir", surEvenement);
    return () => {
      window.removeEventListener("keydown", surTouche);
      window.removeEventListener("faillelab:palette-ouvrir", surEvenement);
    };
  }, []);

  // Regroupement des labs par parcours métier (ordre conservé).
  const labsParGroupe = useMemo(() => {
    const map = new Map<string, EntreePalette[]>();
    for (const lab of labs) {
      const cle = lab.groupe ?? "Labs";
      if (!map.has(cle)) map.set(cle, []);
      map.get(cle)!.push(lab);
    }
    return [...map.entries()];
  }, [labs]);

  const allerVers = (href: string) => {
    setOuvert(false);
    router.push(href);
  };

  return (
    <CommandDialog
      open={ouvert}
      onOpenChange={setOuvert}
      title="Recherche rapide FailleLab"
      description="Recherchez un lab, un outil SecOps ou une page puis validez pour naviguer."
      className="top-[12%] max-h-[75vh] translate-y-0 sm:top-[12%]"
    >
      <CommandInput placeholder="Rechercher un lab, un outil, une page…" />
      <CommandList>
        <CommandEmpty>Aucun résultat. Essayez « SQLi », « JWT » ou « SOC ».</CommandEmpty>

        {labsParGroupe.map(([groupe, items]) => (
          <CommandGroup
            key={groupe}
            heading={groupe}
            className="[&_[cmdk-group-heading]]:text-[#1769FF] [&_[cmdk-group-heading]]:font-semibold"
          >
            {items.map((lab) => (
              <CommandItem
                key={lab.href}
                value={`${lab.titre} ${lab.meta ?? ""}`}
                onSelect={() => allerVers(lab.href)}
              >
                <IconFlask2 size={16} stroke={1.7} className="text-[#1769FF]" />
                <span className="flex flex-col min-w-0">
                  <span className="truncate font-medium">{lab.titre}</span>
                  {lab.meta && (
                    <span className="truncate text-xs text-muted-foreground">{lab.meta}</span>
                  )}
                </span>
                <IconArrowRight size={14} stroke={2} className="ml-auto text-muted-foreground" />
              </CommandItem>
            ))}
          </CommandGroup>
        ))}

        <CommandSeparator />
        <CommandGroup heading="Outils SecOps & IA">
          {outils.map((outil) => (
            <CommandItem
              key={outil.href}
              value={`${outil.titre} ${outil.meta ?? ""}`}
              onSelect={() => allerVers(outil.href)}
            >
              <IconTool size={16} stroke={1.7} className="text-[#1769FF]" />
              <span className="flex flex-col min-w-0">
                <span className="truncate font-medium">{outil.titre}</span>
                {outil.meta && (
                  <span className="truncate text-xs text-muted-foreground">{outil.meta}</span>
                )}
              </span>
              <IconArrowRight size={14} stroke={2} className="ml-auto text-muted-foreground" />
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup heading="Navigation">
          {navigation.map((page) => (
            <CommandItem
              key={page.href}
              value={`${page.titre} ${page.meta ?? ""}`}
              onSelect={() => allerVers(page.href)}
            >
              <IconWorld size={16} stroke={1.7} className="text-muted-foreground" />
              <span className="truncate font-medium">{page.titre}</span>
              <IconArrowRight size={14} stroke={2} className="ml-auto text-muted-foreground" />
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

/** Bouton déclencheur stylé ⌘K, réutilisé par la Navbar et la Topbar. */
export function BoutonPalette({ compact = false }: { compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={ouvrirPalette}
      aria-label="Ouvrir la recherche rapide (Ctrl+K)"
      className={cnBouton(compact)}
    >
      <IconSearch size={16} stroke={1.8} />
      {!compact && <span className="text-sm font-medium">Rechercher…</span>}
      {!compact && (
        <kbd className="ml-6 hidden md:inline-flex items-center gap-0.5 rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
          Ctrl K
        </kbd>
      )}
    </button>
  );
}

function cnBouton(compact: boolean) {
  return compact
    ? "inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-surface transition-colors"
    : "inline-flex h-9 items-center gap-2 rounded-md border border-border bg-background px-3 text-muted-foreground hover:text-foreground hover:bg-surface transition-colors w-56";
}
