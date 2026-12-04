// Un choix d'emplacement commencé mais pas terminé est refusé avant tout envoi.
import type { Envoi } from '@/hooks/useEnvoi';
import type { Choix } from './ChoixEmplacement';

export function emplacementValide(choix: Choix, envoi: Envoi): choix is number | null {
  if (choix !== undefined) return true;
  envoi.signaler('emplacementId', 'Choisissez un emplacement libre, ou aucun rack.');
  return false;
}
