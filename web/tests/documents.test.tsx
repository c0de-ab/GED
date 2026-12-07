// Écrans des documents : recherche par l'adresse de la page, fiche, et PDF ouvert selon R9.
import type { DocumentDetail, DocumentResume, Page, UtilisateurConnecte } from '@ged/commun';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { dateEnLettres } from '../src/libelles';
import { afficher, utilisateurDeTest } from './afficher';
import { AWA, simulerApi, type ReponsePrevue } from './fauxServeur';

const CONTRAT: DocumentResume = {
  id: 1,
  titre: 'Contrat de prestation Atlas',
  type: 'CONTRAT_PRESTATION',
  dateDocument: '2026-03-15',
  client: 'Société Atlas Logistique',
  confidentiel: false,
  boite: { id: 1, code: 'B-0042' },
  emplacement: { id: 17, code: 'R1-N3-E5' },
};
const AVENANT: DocumentResume = {
  ...CONTRAT,
  id: 2,
  titre: 'Avenant secret',
  type: 'AVENANT',
  confidentiel: true,
};

function page(elements: DocumentResume[]): ReponsePrevue {
  const corps: Page<DocumentResume> = { elements, page: 1, limite: 50, total: elements.length };
  return { statut: 200, corps };
}

function ouvrir(adresse: string, routes: Record<string, ReponsePrevue | ReponsePrevue[]>) {
  const appels = simulerApi({ 'GET /api/auth/moi': { statut: 200, corps: AWA }, ...routes });
  afficher(adresse);
  return { appels, utilisateur: utilisateurDeTest() };
}

describe('recherche', () => {
  it('montre les documents, leur emplacement et le badge des confidentiels', async () => {
    ouvrir('/recherche', { 'GET /api/documents': page([CONTRAT, AVENANT]) });

    const ligne = (await screen.findByRole('link', { name: 'Avenant secret' })).closest('tr');

    expect(ligne).not.toBeNull();
    if (ligne === null) return;
    expect(within(ligne).getByText('Confidentiel')).toBeDefined();
    expect(within(ligne).getByText('R1-N3-E5 · B-0042')).toBeDefined();
    // Tout le monde cherche : le menu du demandeur mène aussi à cette page.
    expect(screen.getByRole('link', { name: 'Recherche' }).getAttribute('href')).toBe('/recherche');
    expect(
      screen.getByRole('link', { name: 'Contrat de prestation Atlas' }).getAttribute('href'),
    ).toBe('/documents/1');
  });

  it('envoie les critères saisis à l’API, et repart de la première page', async () => {
    const { appels, utilisateur } = ouvrir('/recherche?page=2', {
      'GET /api/documents?page=2': page([CONTRAT]),
      'GET /api/documents?recherche=atlas&type=AVENANT': page([AVENANT]),
    });
    await screen.findByRole('link', { name: 'Contrat de prestation Atlas' });

    await utilisateur.type(screen.getByLabelText('Mot-clé'), 'atlas');
    await utilisateur.selectOptions(screen.getByLabelText('Type de document'), 'Avenant');
    await utilisateur.click(screen.getByRole('button', { name: 'Rechercher' }));

    expect(await screen.findByRole('link', { name: 'Avenant secret' })).toBeDefined();
    expect(appels.at(-1)?.route).toBe('GET /api/documents?recherche=atlas&type=AVENANT');
  });

  it('dit qu’aucun document ne correspond, et réinitialise les filtres', async () => {
    const { utilisateur } = ouvrir('/recherche?annee=2020', {
      'GET /api/documents?annee=2020': page([]),
      'GET /api/documents': page([CONTRAT]),
    });

    await utilisateur.click(
      await screen.findByRole('button', { name: 'Réinitialiser les filtres' }),
    );

    expect(await screen.findByRole('link', { name: 'Contrat de prestation Atlas' })).toBeDefined();
  });

  it('montre le filtre venu d’un lien, et le retire d’un clic', async () => {
    const { utilisateur } = ouvrir('/recherche?client=Banque+Sahel', {
      'GET /api/documents?client=Banque+Sahel': page([]),
      'GET /api/documents': page([CONTRAT]),
    });

    await utilisateur.click(
      await screen.findByRole('button', { name: 'Retirer le filtre Client : Banque Sahel' }),
    );

    expect(await screen.findByRole('link', { name: 'Contrat de prestation Atlas' })).toBeDefined();
  });
});

describe('fiche d’un document', () => {
  const FICHE: DocumentDetail = { ...CONTRAT, pdfLisible: true };

  it('donne l’emplacement, les informations, et le lien vers le PDF', async () => {
    ouvrir('/documents/1', { 'GET /api/documents/1': { statut: 200, corps: FICHE } });

    const lien = await screen.findByRole('link', { name: 'Ouvrir le PDF' });

    expect(lien.getAttribute('href')).toBe('/api/documents/1/pdf');
    expect(lien.getAttribute('target')).toBe('_blank');
    expect(screen.getByText('R1-N3-E5')).toBeDefined();
    expect(screen.getByText('15 mars 2026')).toBeDefined();
    expect(
      screen.getByRole('link', { name: 'Société Atlas Logistique' }).getAttribute('href'),
    ).toBe('/recherche?client=Soci%C3%A9t%C3%A9+Atlas+Logistique');
  });

  it('ferme le PDF quand l’API dit qu’il n’est pas lisible', async () => {
    ouvrir('/documents/2', {
      'GET /api/documents/2': { statut: 200, corps: { ...AVENANT, pdfLisible: false } },
    });

    expect(await screen.findByText(/son PDF est réservé/)).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Ouvrir le PDF' })).toBeNull();
  });

  it('dit qu’un document est introuvable', async () => {
    ouvrir('/documents/999', {
      'GET /api/documents/999': { statut: 404, corps: { erreurs: [] } },
    });

    expect(await screen.findByText('Ce document est introuvable.')).toBeDefined();
  });
});

describe('administrateur', () => {
  const ADMIN: UtilisateurConnecte = { ...AWA, roles: ['ADMIN'] };

  it('ne voit pas la recherche : son menu ne la propose pas, et son adresse le ramène à l’accueil', async () => {
    const appels = simulerApi({ 'GET /api/auth/moi': { statut: 200, corps: ADMIN } });
    afficher('/recherche');

    expect(await screen.findByRole('link', { name: 'Comptes' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Recherche' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Recherche de documents' })).toBeNull();
    expect(appels.map((appel) => appel.route)).not.toContain('GET /api/documents');
  });
});

describe('dates', () => {
  it('écrit la date en lettres sans la décaler d’un jour', () => {
    expect(dateEnLettres('2026-01-01')).toBe('1 janvier 2026');
    expect(dateEnLettres('2026-12-31')).toBe('31 décembre 2026');
  });
});
