// Règles des comptes, testées sans base de données.
import { describe, expect, it } from 'vitest';
import { refuserSiConnexionImpossible } from '../src/domaine/comptes.js';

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
