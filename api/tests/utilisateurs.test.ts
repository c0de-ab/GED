// Administration des comptes : garde de rôle, liste, activation, rôles, désactivation, mot de passe.
import type { CompteAdministre, Page } from '@ged/commun';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Role, StatutCompte } from '../src/domaine/comptes.js';
import { creerAppTest, creerPoolTest, preparerBase } from './base.js';
import { creerCompte, seConnecter } from './comptesDeTest.js';

const pool = creerPoolTest();

beforeEach(() => preparerBase(pool));
afterAll(() => pool.end());

// Un administrateur connecté, et un agent qui garde son cookie de session.
async function administrateur() {
  const id = await creerCompte(pool, 'admin@exemple.test', { roles: ['ADMIN'], nom: 'Admin' });
  const agent = request.agent(creerAppTest(pool));
  await seConnecter(agent, 'admin@exemple.test');
  return { id, agent };
}

function compte(email: string, statut: StatutCompte, roles: Role[] = [], nom?: string) {
  return creerCompte(pool, email, nom === undefined ? { statut, roles } : { statut, roles, nom });
}

async function lireCompte(id: number) {
  const resultat = await pool.query<{ statut: string; roles: string[] }>(
    `SELECT u.statut, coalesce(array_agg(r.role ORDER BY r.role) FILTER (WHERE r.role IS NOT NULL), '{}') AS roles
       FROM utilisateurs u LEFT JOIN utilisateur_roles r ON r.utilisateur_id = u.id
      WHERE u.id = $1 GROUP BY u.id`,
    [id],
  );
  return resultat.rows[0];
}

async function historique(action: string) {
  const resultat = await pool.query<{ acteur_id: number; objet_id: number; details: unknown }>(
    'SELECT acteur_id, objet_id, details FROM historique WHERE action = $1',
    [action],
  );
  return resultat.rows;
}

describe('garde de rôle', () => {
  it('répond 401 sans session, sur chaque route', async () => {
    const app = creerAppTest(pool);

    const liste = await request(app).get('/api/utilisateurs');
    const modification = await request(app)
      .patch('/api/utilisateurs/1')
      .send({ action: 'DESACTIVER' });

    expect([liste.status, modification.status]).toEqual([401, 401]);
  });

  it('répond 403 à un demandeur', async () => {
    await compte('demandeur@exemple.test', 'ACTIF', ['DEMANDEUR']);
    const agent = request.agent(creerAppTest(pool));
    await seConnecter(agent, 'demandeur@exemple.test');

    const liste = await agent.get('/api/utilisateurs');
    const modification = await agent.patch('/api/utilisateurs/1').send({ action: 'DESACTIVER' });

    expect(liste.status).toBe(403);
    expect(modification.status).toBe(403);
  });
});

describe('GET /api/utilisateurs', () => {
  it('liste les comptes en attente en premier, avec les actions permises', async () => {
    const { id, agent } = await administrateur();
    const zoe = await compte('zoe@exemple.test', 'EN_ATTENTE', [], 'Zoé Martin');
    const bruno = await compte('bruno@exemple.test', 'DESACTIVE', ['DEMANDEUR'], 'Bruno Petit');

    const reponse = await agent.get('/api/utilisateurs');

    expect(reponse.status).toBe(200);
    expect(reponse.body).toMatchObject({ page: 1, limite: 50, total: 3 });
    // Zoé d'abord, car en attente, malgré l'ordre alphabétique ; puis Admin et Bruno.
    expect((reponse.body as Page<CompteAdministre>).elements).toEqual([
      expect.objectContaining({ id: zoe, statut: 'EN_ATTENTE', actions: ['ACTIVER'] }),
      // Son propre compte : aucune action.
      expect.objectContaining({ id, statut: 'ACTIF', roles: ['ADMIN'], actions: [] }),
      expect.objectContaining({ id: bruno, statut: 'DESACTIVE', actions: ['ACTIVER'] }),
    ]);
  });

  it("trie les noms à la française : accents et majuscules n'y changent rien", async () => {
    const { agent } = await administrateur();
    await compte('zoe@exemple.test', 'ACTIF', ['DEMANDEUR'], 'zoé Petit');
    await compte('elodie@exemple.test', 'ACTIF', ['DEMANDEUR'], 'Élodie Martin');
    await compte('bruno@exemple.test', 'ACTIF', ['DEMANDEUR'], 'bruno Diallo');

    const reponse = await agent.get('/api/utilisateurs');

    expect((reponse.body as Page<CompteAdministre>).elements.map((compte) => compte.nom)).toEqual([
      'Admin',
      'bruno Diallo',
      'Élodie Martin',
      'zoé Petit',
    ]);
  });

  it('pagine la liste', async () => {
    const { agent } = await administrateur();
    await compte('a@exemple.test', 'EN_ATTENTE');
    await compte('b@exemple.test', 'EN_ATTENTE');

    const reponse = await agent.get('/api/utilisateurs?page=2&limite=2');

    expect(reponse.body).toMatchObject({ page: 2, limite: 2, total: 3 });
    expect((reponse.body as Page<CompteAdministre>).elements).toHaveLength(1);
  });

  it('filtre par statut, ce qui donne le nombre de comptes en attente', async () => {
    const { agent } = await administrateur();
    await compte('a@exemple.test', 'EN_ATTENTE');
    await compte('b@exemple.test', 'EN_ATTENTE');

    const reponse = await agent.get('/api/utilisateurs?statut=EN_ATTENTE&limite=1');
    const inconnu = await agent.get('/api/utilisateurs?statut=PERDU');

    expect(reponse.body).toMatchObject({ total: 2 });
    expect((reponse.body as Page<CompteAdministre>).elements).toEqual([
      expect.objectContaining({ statut: 'EN_ATTENTE' }),
    ]);
    expect(inconnu.status).toBe(400);
  });

  it('refuse une page hors des bornes', async () => {
    const { agent } = await administrateur();

    const reponse = await agent.get('/api/utilisateurs?page=100001');

    expect(reponse.status).toBe(400);
  });

  it('refuse plus de 50 lignes par page', async () => {
    const { agent } = await administrateur();

    const reponse = await agent.get('/api/utilisateurs?limite=51');

    expect(reponse.status).toBe(400);
    expect(reponse.body).toEqual({
      erreurs: [{ code: '400', champ: 'limite', message: '50 lignes au plus par page.' }],
    });
  });
});

describe('PATCH /api/utilisateurs/:id', () => {
  it('active un compte avec ses rôles, qui peut alors se connecter', async () => {
    const { id: adminId, agent } = await administrateur();
    const fatou = await compte('fatou@exemple.test', 'EN_ATTENTE');

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(fatou)}`)
      .send({ action: 'ACTIVER', roles: ['ARCHIVISTE', 'ARCHIVISTE'] });

    expect(reponse.status).toBe(204);
    expect(await lireCompte(fatou)).toEqual({
      statut: 'ACTIF',
      roles: ['ARCHIVISTE'],
    });
    const connexion = await seConnecter(request.agent(creerAppTest(pool)), 'fatou@exemple.test');
    expect(connexion.status).toBe(200);
    expect(await historique('ACTIVER_COMPTE')).toEqual([
      {
        acteur_id: adminId,
        objet_id: fatou,
        details: { avant: [], apres: ['ARCHIVISTE'] },
      },
    ]);
  });

  it('réactive un compte désactivé', async () => {
    const { agent } = await administrateur();
    const bruno = await compte('bruno@exemple.test', 'DESACTIVE', ['DEMANDEUR']);

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(bruno)}`)
      .send({ action: 'ACTIVER', roles: ['DEMANDEUR'] });

    expect(reponse.status).toBe(204);
    expect((await lireCompte(bruno))?.statut).toBe('ACTIF');
  });

  it('change les rôles et l’écrit dans l’historique', async () => {
    const { agent } = await administrateur();
    const karim = await compte('karim@exemple.test', 'ACTIF', ['DEMANDEUR']);

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(karim)}`)
      .send({ action: 'CHANGER_ROLES', roles: ['RESPONSABLE'] });

    expect(reponse.status).toBe(204);
    expect((await lireCompte(karim))?.roles).toEqual(['RESPONSABLE']);
    expect(await historique('CHANGER_ROLES')).toEqual([
      expect.objectContaining({ details: { avant: ['DEMANDEUR'], apres: ['RESPONSABLE'] } }),
    ]);
  });

  it('désactive un compte : sa session tombe et il ne peut plus se connecter', async () => {
    const { agent } = await administrateur();
    const moussa = await compte('moussa@exemple.test', 'ACTIF', ['DEMANDEUR']);
    const agentMoussa = request.agent(creerAppTest(pool));
    await seConnecter(agentMoussa, 'moussa@exemple.test');

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(moussa)}`)
      .send({ action: 'DESACTIVER' });

    expect(reponse.status).toBe(204);
    expect((await agentMoussa.get('/api/auth/moi')).status).toBe(401);
    const connexion = await seConnecter(request.agent(creerAppTest(pool)), 'moussa@exemple.test');
    expect(connexion.status).toBe(403);
    expect(await historique('DESACTIVER_COMPTE')).toHaveLength(1);
  });

  it('réinitialise le mot de passe : le provisoire remplace l’ancien, les sessions tombent', async () => {
    const { agent } = await administrateur();
    const awa = await compte('awa@exemple.test', 'ACTIF', ['DEMANDEUR']);
    const agentAwa = request.agent(creerAppTest(pool));
    await seConnecter(agentAwa, 'awa@exemple.test');

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(awa)}`)
      .send({ action: 'REINITIALISER_MOT_DE_PASSE' });

    expect(reponse.status).toBe(200);
    const { motDePasseProvisoire } = reponse.body as { motDePasseProvisoire: string };
    expect(motDePasseProvisoire).toHaveLength(20);
    expect((await agentAwa.get('/api/auth/moi')).status).toBe(401);
    const app = creerAppTest(pool);
    expect((await seConnecter(request.agent(app), 'awa@exemple.test')).status).toBe(401);
    expect(
      (await seConnecter(request.agent(app), 'awa@exemple.test', motDePasseProvisoire)).status,
    ).toBe(200);
    expect(await historique('REINITIALISER_MOT_DE_PASSE')).toHaveLength(1);
  });

  it('refuse une action sur son propre compte', async () => {
    const { id, agent } = await administrateur();

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(id)}`)
      .send({ action: 'DESACTIVER' });

    expect(reponse.status).toBe(403);
    expect((await lireCompte(id))?.statut).toBe('ACTIF');
  });

  it.each([
    [['RESPONSABLE', 'ARCHIVISTE'], 'Un responsable ne peut pas être aussi archiviste.'],
    [['RESPONSABLE', 'ADMIN'], 'Un responsable ne peut pas être aussi administrateur.'],
  ])('refuse les rôles incompatibles %j', async (roles, message) => {
    const { agent } = await administrateur();
    const fatou = await compte('fatou@exemple.test', 'EN_ATTENTE');

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(fatou)}`)
      .send({ action: 'ACTIVER', roles });

    expect(reponse.status).toBe(422);
    expect(reponse.body).toEqual({ erreurs: [{ code: '422', champ: 'roles', message }] });
    expect((await lireCompte(fatou))?.statut).toBe('EN_ATTENTE');
  });

  it('refuse une activation sans rôle', async () => {
    const { agent } = await administrateur();
    const fatou = await compte('fatou@exemple.test', 'EN_ATTENTE');

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(fatou)}`)
      .send({ action: 'ACTIVER', roles: [] });

    expect(reponse.status).toBe(400);
    expect(reponse.body).toEqual({
      erreurs: [{ code: '400', champ: 'roles', message: 'Choisissez au moins un rôle.' }],
    });
  });

  it('refuse une action impossible depuis le statut actuel', async () => {
    const { agent } = await administrateur();
    const fatou = await compte('fatou@exemple.test', 'EN_ATTENTE');

    const reponse = await agent
      .patch(`/api/utilisateurs/${String(fatou)}`)
      .send({ action: 'DESACTIVER' });

    expect(reponse.status).toBe(409);
    expect(reponse.body).toEqual({
      erreurs: [{ code: '409', message: 'Action impossible : le compte est en attente.' }],
    });
  });

  it('répond 404 pour un compte introuvable, 400 pour un identifiant mal formé', async () => {
    const { agent } = await administrateur();

    const introuvable = await agent.patch('/api/utilisateurs/999').send({ action: 'DESACTIVER' });
    const malForme = await agent.patch('/api/utilisateurs/abc').send({ action: 'DESACTIVER' });

    expect(introuvable.status).toBe(404);
    expect(malForme.status).toBe(400);
  });

  // La garde SQL contre un statut périmé est prouvée par donneesUtilisateurs.test.ts ; ici, le
  // comportement vu de l'extérieur : deux administrateurs, une seule activation.
  it('ne laisse passer qu’une de deux activations du même compte', async () => {
    const { agent } = await administrateur();
    await compte('admin2@exemple.test', 'ACTIF', ['ADMIN']);
    const autreAdmin = request.agent(creerAppTest(pool));
    await seConnecter(autreAdmin, 'admin2@exemple.test');
    const fatou = await compte('fatou@exemple.test', 'EN_ATTENTE');

    const reponses = await Promise.all(
      [agent, autreAdmin].map((qui) =>
        qui
          .patch(`/api/utilisateurs/${String(fatou)}`)
          .send({ action: 'ACTIVER', roles: ['DEMANDEUR'] }),
      ),
    );

    expect(reponses.map((reponse) => reponse.status).sort()).toEqual([204, 409]);
    expect(await historique('ACTIVER_COMPTE')).toHaveLength(1);
  });
});
