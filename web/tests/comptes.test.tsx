// Écran d'administration : boutons venus de l'API, fenêtres des rôles, confirmations, mot de passe.
import type { CompteAdministre, Page, UtilisateurConnecte } from '@ged/commun';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { afficher } from './afficher';
import { AWA, simulerApi, type ReponsePrevue } from './fauxServeur';

const ADMIN: UtilisateurConnecte = {
  id: 1,
  nom: 'Karim Benali',
  email: 'karim@exemple.test',
  roles: ['ADMIN'],
};

const FATOU: CompteAdministre = {
  id: 2,
  nom: 'Fatou Sow',
  email: 'fatou@exemple.test',
  statut: 'EN_ATTENTE',
  roles: [],
  actions: ['ACTIVER'],
};
const MOUSSA: CompteAdministre = {
  id: 3,
  nom: 'Moussa Traoré',
  email: 'moussa@exemple.test',
  statut: 'ACTIF',
  roles: ['DEMANDEUR'],
  actions: ['CHANGER_ROLES', 'DESACTIVER', 'REINITIALISER_MOT_DE_PASSE'],
};

function page(elements: CompteAdministre[], numero = 1, total = elements.length): ReponsePrevue {
  const corps: Page<CompteAdministre> = { elements, page: numero, limite: 50, total };
  return { statut: 200, corps };
}

function ligne(nom: string) {
  const cellule = screen.getByRole('cell', { name: nom });
  const rangee = cellule.closest('tr');
  if (rangee === null) throw new Error(`Ligne de ${nom} introuvable.`);
  return within(rangee);
}

async function ouvrirComptes(routes: Record<string, ReponsePrevue | ReponsePrevue[]>) {
  const appels = simulerApi({ 'GET /api/auth/moi': { statut: 200, corps: ADMIN }, ...routes });
  afficher('/comptes');
  await screen.findByRole('cell', { name: 'Fatou Sow' });
  return { appels, utilisateur: userEvent.setup() };
}

describe('liste des comptes', () => {
  it("n'affiche que les boutons des actions reçues de l'API", async () => {
    await ouvrirComptes({ 'GET /api/utilisateurs?page=1': page([FATOU, MOUSSA]) });

    expect(
      ligne('Fatou Sow')
        .getAllByRole('button')
        .map((bouton) => bouton.textContent),
    ).toEqual(['Activer']);
    expect(
      ligne('Moussa Traoré')
        .getAllByRole('button')
        .map((bouton) => bouton.textContent),
    ).toEqual(['Modifier les rôles', 'Réinitialiser le mot de passe', 'Désactiver']);
  });

  it('passe à la page suivante', async () => {
    const { utilisateur } = await ouvrirComptes({
      'GET /api/utilisateurs?page=1': page([FATOU], 1, 51),
      'GET /api/utilisateurs?page=2': page([{ ...MOUSSA, nom: 'Zoé Martin' }], 2, 51),
    });

    expect(screen.getByText('Page 1 sur 2 · 51 comptes')).toBeDefined();
    await utilisateur.click(screen.getByRole('button', { name: 'Suivant' }));

    expect(await screen.findByRole('cell', { name: 'Zoé Martin' })).toBeDefined();
  });
});

describe('fenêtre des rôles', () => {
  it('active un compte avec les rôles cochés, puis relit la liste', async () => {
    const { appels, utilisateur } = await ouvrirComptes({
      'GET /api/utilisateurs?page=1': [
        page([FATOU]),
        page([{ ...FATOU, statut: 'ACTIF', actions: [] }]),
      ],
      'PATCH /api/utilisateurs/2': { statut: 204 },
    });

    await utilisateur.click(ligne('Fatou Sow').getByRole('button', { name: 'Activer' }));
    await utilisateur.click(screen.getByRole('checkbox', { name: 'Archiviste' }));
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText('Compte activé.')).toBeDefined();
    expect(appels.find((appel) => appel.route === 'PATCH /api/utilisateurs/2')?.corps).toEqual({
      action: 'ACTIVER',
      roles: ['DEMANDEUR', 'ARCHIVISTE'],
    });
    expect(appels.filter((appel) => appel.route === 'GET /api/utilisateurs?page=1')).toHaveLength(
      2,
    );
  });

  it('rend indisponibles les rôles incompatibles avec ceux cochés', async () => {
    const { utilisateur } = await ouvrirComptes({ 'GET /api/utilisateurs?page=1': page([FATOU]) });

    await utilisateur.click(ligne('Fatou Sow').getByRole('button', { name: 'Activer' }));
    await utilisateur.click(screen.getByRole('checkbox', { name: 'Responsable' }));

    expect(screen.getByRole('checkbox', { name: 'Archiviste' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('checkbox', { name: 'Administrateur' })).toHaveProperty(
      'disabled',
      true,
    );
    expect(screen.getByRole('checkbox', { name: 'Demandeur' })).toHaveProperty('disabled', false);
  });

  it("affiche un refus de l'API dans la fenêtre", async () => {
    const message = "Ce compte vient d'être modifié par quelqu'un d'autre. Rechargez la liste.";
    const { utilisateur } = await ouvrirComptes({
      'GET /api/utilisateurs?page=1': page([FATOU]),
      'PATCH /api/utilisateurs/2': { statut: 409, corps: { erreurs: [{ code: '409', message }] } },
    });

    await utilisateur.click(ligne('Fatou Sow').getByRole('button', { name: 'Activer' }));
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(within(await screen.findByRole('dialog')).getByText(message)).toBeDefined();
  });
});

describe('actions confirmées', () => {
  it('désactive un compte seulement après confirmation', async () => {
    const { appels, utilisateur } = await ouvrirComptes({
      'GET /api/utilisateurs?page=1': page([FATOU, MOUSSA]),
      'PATCH /api/utilisateurs/3': { statut: 204 },
    });

    await utilisateur.click(ligne('Moussa Traoré').getByRole('button', { name: 'Désactiver' }));
    expect(
      screen.getByRole('alertdialog', { name: 'Désactiver le compte de Moussa Traoré ?' }),
    ).toBeDefined();
    expect(appels.map((appel) => appel.route)).not.toContain('PATCH /api/utilisateurs/3');
    await utilisateur.click(screen.getByRole('button', { name: 'Désactiver le compte' }));

    expect(await screen.findByText('Compte désactivé.')).toBeDefined();
    expect(appels.find((appel) => appel.route === 'PATCH /api/utilisateurs/3')?.corps).toEqual({
      action: 'DESACTIVER',
    });
  });

  it('affiche le mot de passe provisoire une fois la réinitialisation confirmée', async () => {
    const { utilisateur } = await ouvrirComptes({
      'GET /api/utilisateurs?page=1': page([FATOU, MOUSSA]),
      'PATCH /api/utilisateurs/3': {
        statut: 200,
        corps: { motDePasseProvisoire: 'Provisoire-1234567' },
      },
    });

    await utilisateur.click(
      ligne('Moussa Traoré').getByRole('button', { name: 'Réinitialiser le mot de passe' }),
    );
    await utilisateur.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Réinitialiser le mot de passe',
      }),
    );

    expect(await screen.findByText('Provisoire-1234567')).toBeDefined();
    expect(
      screen.getByText('Ce mot de passe ne sera plus affiché. Transmettez-le en main propre.'),
    ).toBeDefined();
  });
});

describe('accès', () => {
  it("ne montre pas « Comptes » à un demandeur, et le renvoie à l'accueil", async () => {
    simulerApi({ 'GET /api/auth/moi': { statut: 200, corps: AWA } });
    afficher('/comptes');

    expect(await screen.findByRole('heading', { name: 'Bonjour, Awa Diallo' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Comptes' })).toBeNull();
  });

  it("annonce à l'administrateur, dès l'accueil, les comptes en attente", async () => {
    simulerApi({
      'GET /api/auth/moi': { statut: 200, corps: ADMIN },
      'GET /api/utilisateurs?page=1&statut=EN_ATTENTE': page([FATOU], 1, 2),
    });
    afficher('/');

    expect(await screen.findByText('2 comptes en attente d’activation.')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Voir les comptes à activer' })).toHaveProperty(
      'pathname',
      '/comptes',
    );
  });
});
