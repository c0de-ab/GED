// Appels des routes /api/utilisateurs : liste des comptes et actions de l'administrateur.
import type {
  CompteAdministre,
  ModificationCompte,
  Page,
  ReponseReinitialisation,
  StatutCompte,
} from '@ged/commun';
import { envoyer, lireJson } from './client';

export async function lireComptes(
  page: number,
  { statut, limite }: { statut?: StatutCompte; limite?: number } = {},
): Promise<Page<CompteAdministre>> {
  const parametres = new URLSearchParams({ page: String(page) });
  if (statut !== undefined) parametres.set('statut', statut);
  if (limite !== undefined) parametres.set('limite', String(limite));
  return lireJson(await envoyer('GET', `/api/utilisateurs?${parametres.toString()}`));
}

// Renvoie le mot de passe provisoire d'une réinitialisation ; null pour les autres actions.
export async function modifierCompte(
  id: number,
  modification: ModificationCompte,
): Promise<ReponseReinitialisation | null> {
  const reponse = await envoyer('PATCH', `/api/utilisateurs/${String(id)}`, modification);
  return reponse.status === 204 ? null : lireJson<ReponseReinitialisation>(reponse);
}
