// Seule source des rôles et des statuts d'un compte ; la base répète ces listes, un test les compare.
import { ErreurMetier } from './erreurs.js';

export const ROLES = ['DEMANDEUR', 'ARCHIVISTE', 'RESPONSABLE', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const STATUTS_COMPTE = ['EN_ATTENTE', 'ACTIF', 'DESACTIVE'] as const;
export type StatutCompte = (typeof STATUTS_COMPTE)[number];

// Lue aussi par l'écran, par commun/, pour cocher la règle pendant la saisie.
export const LONGUEUR_MINIMALE_MOT_DE_PASSE = 12;

// Appelée seulement après un mot de passe juste : dire pourquoi l'accès est refusé ne révèle rien.
export function refuserSiConnexionImpossible(statut: StatutCompte): void {
  if (statut === 'EN_ATTENTE') {
    throw new ErreurMetier(
      'INTERDIT',
      '403',
      'Votre compte attend son activation par un administrateur.',
    );
  }
  if (statut === 'DESACTIVE') {
    throw new ErreurMetier('INTERDIT', '403', 'Votre compte est désactivé.');
  }
}

// Les actions qui attribuent des rôles, et les autres : la route, le type partagé et l'écran
// en déduisent ce qu'ils attendent.
export const ACTIONS_AVEC_ROLES = ['ACTIVER', 'CHANGER_ROLES'] as const;
export const ACTIONS_SANS_ROLES = ['DESACTIVER', 'REINITIALISER_MOT_DE_PASSE'] as const;
export type ActionAvecRoles = (typeof ACTIONS_AVEC_ROLES)[number];
export type ActionSansRoles = (typeof ACTIONS_SANS_ROLES)[number];
export type ActionCompte = ActionAvecRoles | ActionSansRoles;
export const ACTIONS_COMPTE: readonly ActionCompte[] = [
  ...ACTIONS_AVEC_ROLES,
  ...ACTIONS_SANS_ROLES,
];

export function attribueDesRoles(action: ActionCompte): action is ActionAvecRoles {
  return (ACTIONS_AVEC_ROLES as readonly ActionCompte[]).includes(action);
}

// Table des transitions d'un compte : seule source des actions possibles et de leur effet.
const TRANSITIONS_COMPTE: Record<
  ActionCompte,
  { depuis: readonly StatutCompte[]; vers: StatutCompte }
> = {
  // Depuis DESACTIVE, c'est une réactivation : la personne revient, avec de nouveaux rôles.
  ACTIVER: { depuis: ['EN_ATTENTE', 'DESACTIVE'], vers: 'ACTIF' },
  CHANGER_ROLES: { depuis: ['ACTIF'], vers: 'ACTIF' },
  DESACTIVER: { depuis: ['ACTIF'], vers: 'DESACTIVE' },
  REINITIALISER_MOT_DE_PASSE: { depuis: ['ACTIF'], vers: 'ACTIF' },
};

const STATUTS_EN_TOUTES_LETTRES: Record<StatutCompte, string> = {
  EN_ATTENTE: 'en attente',
  ACTIF: 'actif',
  DESACTIVE: 'désactivé',
};

// Personne n'agit sur son propre compte : un administrateur ne peut pas se retirer lui-même ses
// droits. Deux administrateurs pourraient encore se désactiver l'un l'autre : le script
// creer-admin permet alors d'en recréer un.
export function actionsPossibles(statut: StatutCompte, estSonCompte: boolean): ActionCompte[] {
  if (estSonCompte) return [];
  return ACTIONS_COMPTE.filter((action) => TRANSITIONS_COMPTE[action].depuis.includes(statut));
}

export function statutApres(statut: StatutCompte, action: ActionCompte): StatutCompte {
  const transition = TRANSITIONS_COMPTE[action];
  if (!transition.depuis.includes(statut)) {
    throw new ErreurMetier(
      'CONFLIT',
      '409',
      `Action impossible : le compte est ${STATUTS_EN_TOUTES_LETTRES[statut]}.`,
    );
  }
  return transition.vers;
}

export function refuserSiSonCompte(acteurId: number, compteId: number): void {
  if (acteurId === compteId) {
    throw new ErreurMetier('INTERDIT', '403', 'Vous ne pouvez pas modifier votre propre compte.');
  }
}

// Pour l'instant, un compte n'a qu'un seul rôle : chaque paire est interdite. Le responsable
// décide de l'accès au confidentiel, il ne valide pas aussi comme archiviste ni ne demande ; un
// archiviste ne fait pas de demande, donc n'a jamais à valider la sienne (R5) ; l'administrateur
// distribue les droits sans s'en servir. Autoriser une paire plus tard : retirer sa ligne et son
// test. Lue aussi par l'écran, par commun/, pour griser les cases.
export const ROLES_INCOMPATIBLES: readonly { roles: readonly [Role, Role]; message: string }[] = [
  {
    roles: ['RESPONSABLE', 'ARCHIVISTE'],
    message: 'Un responsable ne peut pas être aussi archiviste.',
  },
  {
    roles: ['RESPONSABLE', 'ADMIN'],
    message: 'Un responsable ne peut pas être aussi administrateur.',
  },
  {
    roles: ['RESPONSABLE', 'DEMANDEUR'],
    message: 'Un responsable ne peut pas être aussi demandeur.',
  },
  {
    roles: ['ARCHIVISTE', 'DEMANDEUR'],
    message: 'Un archiviste ne peut pas être aussi demandeur.',
  },
  {
    roles: ['ADMIN', 'ARCHIVISTE'],
    message: 'Un administrateur ne peut pas être aussi archiviste.',
  },
  { roles: ['ADMIN', 'DEMANDEUR'], message: 'Un administrateur ne peut pas être aussi demandeur.' },
];

export function refuserSiRolesIncompatibles(roles: readonly Role[]): void {
  for (const {
    roles: [premier, second],
    message,
  } of ROLES_INCOMPATIBLES) {
    if (roles.includes(premier) && roles.includes(second)) {
      throw new ErreurMetier('INVALIDE', '422', message, 'roles');
    }
  }
}
