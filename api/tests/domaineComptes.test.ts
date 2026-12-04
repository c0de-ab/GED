// Règles des comptes, testées sans base de données.
import { describe, expect, it } from 'vitest';
import {
  actionsPossibles,
  ROLES,
  refuserSiConnexionImpossible,
  refuserSiRolesIncompatibles,
  refuserSiSonCompte,
  statutApres,
  type ActionCompte,
  type StatutCompte,
} from '../src/domaine/comptes.js';

describe('refuserSiConnexionImpossible', () => {
  it('laisse passer un compte actif', () => {
    expect(() => {
      refuserSiConnexionImpossible('ACTIF');
    }).not.toThrow();
  });

  it('refuse un compte en attente, en disant pourquoi', () => {
    expect(() => {
      refuserSiConnexionImpossible('EN_ATTENTE');
    }).toThrow('Votre compte attend son activation par un administrateur.');
  });

  it('refuse un compte désactivé, en disant pourquoi', () => {
    expect(() => {
      refuserSiConnexionImpossible('DESACTIVE');
    }).toThrow('Votre compte est désactivé.');
  });
});

describe('statutApres', () => {
  it.each<[StatutCompte, ActionCompte, StatutCompte]>([
    ['EN_ATTENTE', 'ACTIVER', 'ACTIF'],
    ['DESACTIVE', 'ACTIVER', 'ACTIF'],
    ['ACTIF', 'CHANGER_ROLES', 'ACTIF'],
    ['ACTIF', 'DESACTIVER', 'DESACTIVE'],
    ['ACTIF', 'REINITIALISER_MOT_DE_PASSE', 'ACTIF'],
  ])('%s, action %s : le compte devient %s', (depuis, action, vers) => {
    expect(statutApres(depuis, action)).toBe(vers);
  });

  it.each<[StatutCompte, ActionCompte]>([
    ['ACTIF', 'ACTIVER'],
    ['EN_ATTENTE', 'CHANGER_ROLES'],
    ['EN_ATTENTE', 'DESACTIVER'],
    ['DESACTIVE', 'DESACTIVER'],
    ['EN_ATTENTE', 'REINITIALISER_MOT_DE_PASSE'],
    ['DESACTIVE', 'REINITIALISER_MOT_DE_PASSE'],
  ])('%s, action %s : refusée avec un conflit', (depuis, action) => {
    expect(() => statutApres(depuis, action)).toThrow(
      expect.objectContaining({ nature: 'CONFLIT' }) as Error,
    );
  });
});

describe('actionsPossibles', () => {
  it('propose les actions permises par le statut', () => {
    expect(actionsPossibles('EN_ATTENTE', false)).toEqual(['ACTIVER']);
    expect(actionsPossibles('ACTIF', false)).toEqual([
      'CHANGER_ROLES',
      'DESACTIVER',
      'REINITIALISER_MOT_DE_PASSE',
    ]);
    expect(actionsPossibles('DESACTIVE', false)).toEqual(['ACTIVER']);
  });

  it('ne propose rien sur son propre compte', () => {
    expect(actionsPossibles('ACTIF', true)).toEqual([]);
  });
});

describe('refuserSiRolesIncompatibles', () => {
  it.each([
    [['RESPONSABLE', 'ARCHIVISTE'], 'Un responsable ne peut pas être aussi archiviste.'],
    [['ADMIN', 'RESPONSABLE'], 'Un responsable ne peut pas être aussi administrateur.'],
    [['DEMANDEUR', 'RESPONSABLE'], 'Un responsable ne peut pas être aussi demandeur.'],
    [['ARCHIVISTE', 'DEMANDEUR'], 'Un archiviste ne peut pas être aussi demandeur.'],
    [['ADMIN', 'ARCHIVISTE'], 'Un administrateur ne peut pas être aussi archiviste.'],
    [['DEMANDEUR', 'ADMIN'], 'Un administrateur ne peut pas être aussi demandeur.'],
  ] as const)('refuse %j', (roles, message) => {
    expect(() => {
      refuserSiRolesIncompatibles(roles);
    }).toThrow(message);
  });

  it('accepte chaque rôle seul', () => {
    for (const role of ROLES) {
      expect(() => {
        refuserSiRolesIncompatibles([role]);
      }).not.toThrow();
    }
  });
});

describe('refuserSiSonCompte', () => {
  it('refuse une action sur son propre compte, accepte celle sur un autre', () => {
    expect(() => {
      refuserSiSonCompte(1, 1);
    }).toThrow('Vous ne pouvez pas modifier votre propre compte.');
    expect(() => {
      refuserSiSonCompte(1, 2);
    }).not.toThrow();
  });
});
