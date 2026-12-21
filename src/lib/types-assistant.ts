// Types auxiliaires partagés par le tuteur IA et le moteur de leçons.

export interface LeconSeedMinimal {
  mission?: string;
  indices?: string[];
}

export interface ContexteAssistant {
  leconSlug?: string;
  nomLecon?: string;
  etape?: number;
  libelleEtape?: string;
  langage?: string;
  payload?: string;
  code?: string;
  action?: 'chat' | 'payload' | 'indice' | 'verifier';
  niveauIndice?: 1 | 2 | 3;
}

export function indicesDepuisContenu(contenu: unknown): string[] {
  if (!contenu || typeof contenu !== 'object') return [];
  const mission = (contenu as { mission?: string }).mission ?? '';
  const contexte = (contenu as { contexte?: string }).contexte ?? '';
  return [contexte, mission].filter(Boolean);
}
