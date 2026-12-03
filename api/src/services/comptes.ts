// Actions sur les comptes : chacune dans une transaction, historique compris (R10).
import type { CompteAdministre, Page, ReponseReinitialisation } from '@ged/commun';
import type { Pool, PoolClient } from 'pg';
import {
  actionsPossibles,
  refuserSiRolesIncompatibles,
  refuserSiSonCompte,
  statutApres,
  type ActionCompte,
  type Role,
} from '../domaine/comptes.js';
import { ErreurMetier } from '../domaine/erreurs.js';
import type { ActionHistorique } from '../domaine/historique.js';
import { ajouterHistorique } from '../donnees/historique.js';
import { fermerSessions } from '../donnees/sessions.js';
import { enTransaction } from '../donnees/transaction.js';
import {
  changerStatut,
  creerUtilisateur,
  enregistrerMotDePasse,
  lireComptes,
  remplacerRoles,
  trouverParId,
  type Compte,
} from '../donnees/utilisateurs.js';
import { genererMotDePasse, hacherMotDePasse } from './motsDePasse.js';

export interface AdministrateurCree {
  id: number;
  // Affiché une seule fois par le script ; seul son hash est gardé en base.
  motDePasse: string;
}

export async function creerAdministrateur(
  pool: Pool,
  nom: string,
  email: string,
): Promise<AdministrateurCree> {
  const motDePasse = genererMotDePasse();
  // Hacher avant d'ouvrir la transaction : argon2 prend du temps, la connexion reste libre.
  const motDePasseHash = await hacherMotDePasse(motDePasse);
  const id = await enTransaction(pool, async (client) => {
    const nouvelId = await creerUtilisateur(client, {
      nom,
      email,
      motDePasseHash,
      statut: 'ACTIF',
      roles: ['ADMIN'],
    });
    // acteurId null : le premier administrateur est créé par un script, pas par une personne.
    await ajouterHistorique(client, {
      acteurId: null,
      action: 'CREER_COMPTE',
      objetType: 'UTILISATEUR',
      objetId: nouvelId,
      details: { roles: ['ADMIN'] },
    });
    return nouvelId;
  });
  return { id, motDePasse };
}

export async function listerComptes(
  pool: Pool,
  acteurId: number,
  { page, limite }: { page: number; limite: number },
): Promise<Page<CompteAdministre>> {
  // Les comptes à activer d'abord : c'est la tâche de l'administrateur qui arrive.
  const { comptes, total } = await lireComptes(pool, { page, limite, statutEnTete: 'EN_ATTENTE' });
  return {
    elements: comptes.map(({ id, nom, email, statut, roles }) => ({
      id,
      nom,
      email,
      statut,
      roles,
      actions: actionsPossibles(statut, id === acteurId),
    })),
    page,
    limite,
    total,
  };
}

export type Modification =
  | { action: 'ACTIVER' | 'CHANGER_ROLES'; roles: Role[] }
  | { action: 'DESACTIVER' | 'REINITIALISER_MOT_DE_PASSE' };

const ACTION_HISTORIQUE: Record<ActionCompte, ActionHistorique> = {
  ACTIVER: 'ACTIVER_COMPTE',
  CHANGER_ROLES: 'CHANGER_ROLES',
  DESACTIVER: 'DESACTIVER_COMPTE',
  REINITIALISER_MOT_DE_PASSE: 'REINITIALISER_MOT_DE_PASSE',
};

// Renvoie le mot de passe provisoire d'une réinitialisation, à afficher une seule fois ;
// null pour les autres actions.
export async function modifierCompte(
  pool: Pool,
  acteurId: number,
  compteId: number,
  modification: Modification,
): Promise<ReponseReinitialisation | null> {
  refuserSiSonCompte(acteurId, compteId);
  if ('roles' in modification) refuserSiRolesIncompatibles(modification.roles);
  const motDePasseProvisoire =
    modification.action === 'REINITIALISER_MOT_DE_PASSE' ? genererMotDePasse() : null;
  // Hacher avant d'ouvrir la transaction : argon2 prend du temps, la connexion reste libre.
  const hash = motDePasseProvisoire === null ? null : await hacherMotDePasse(motDePasseProvisoire);
  await enTransaction(pool, async (client) => {
    const compte = await trouverParId(client, compteId);
    if (compte === null) throw new ErreurMetier('INTROUVABLE', '404', 'Compte introuvable.');
    await appliquer(client, compte, modification, hash);
    await ajouterHistorique(client, {
      acteurId,
      action: ACTION_HISTORIQUE[modification.action],
      objetType: 'UTILISATEUR',
      objetId: compteId,
      details: 'roles' in modification ? { avant: compte.roles, apres: modification.roles } : {},
    });
  });
  return motDePasseProvisoire === null ? null : { motDePasseProvisoire };
}

async function appliquer(
  client: PoolClient,
  compte: Compte,
  modification: Modification,
  hash: string | null,
): Promise<void> {
  const vers = statutApres(compte.statut, modification.action);
  if (!(await changerStatut(client, compte.id, compte.statut, vers))) {
    throw new ErreurMetier(
      'CONFLIT',
      '409',
      "Ce compte vient d'être modifié par quelqu'un d'autre. Rechargez la liste.",
    );
  }
  if ('roles' in modification) await remplacerRoles(client, compte.id, modification.roles);
  if (hash !== null) await enregistrerMotDePasse(client, compte.id, hash);
  // Désactivé ou mot de passe réinitialisé : plus aucune session ouverte ne doit servir.
  if (vers !== 'ACTIF' || hash !== null) await fermerSessions(client, compte.id, null);
}
