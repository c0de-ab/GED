// La configuration refuse au démarrage un secret trop court ou resté à sa valeur d'exemple.
import { describe, expect, it } from 'vitest';
import { lireConfig } from '../src/config.js';

const VALIDE = {
  DATABASE_URL: 'postgres://ged:un-vrai-mot-de-passe@localhost:5432/ged',
  SESSION_SECRET: 'un-secret-de-session-assez-long-pour-etre-sur',
};

describe('lireConfig', () => {
  it('accepte une configuration complète', () => {
    expect(lireConfig(VALIDE)).toEqual({
      urlBase: VALIDE.DATABASE_URL,
      port: 3000,
      secretSession: VALIDE.SESSION_SECRET,
      dossierPdf: expect.stringMatching(/fichiers$/) as string,
    });
  });

  it.each([
    ['SESSION_SECRET', 'change-moi-change-moi-change-moi-change-moi'],
    ['DATABASE_URL', 'postgres://ged:change-moi@localhost:5432/ged'],
  ])("refuse %s resté à la valeur d'exemple", (nom, valeur) => {
    expect(() => lireConfig({ ...VALIDE, [nom]: valeur })).toThrow(
      `${nom} garde la valeur d'exemple`,
    );
  });

  it('refuse un secret de session trop court', () => {
    expect(() => lireConfig({ ...VALIDE, SESSION_SECRET: 'court' })).toThrow(
      'au moins 32 caractères',
    );
  });
});
