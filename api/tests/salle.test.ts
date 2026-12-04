// Racks et boîtes : garde de rôle, création, lecture de la salle, rangement et R1.
import type { Boite, Page, RackDetail, RackResume } from '@ged/commun';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { creerAppTest, creerPoolTest, preparerBase } from './base.js';
import { creerCompte, seConnecter } from './comptesDeTest.js';

const pool = creerPoolTest();

beforeEach(() => preparerBase(pool));
afterAll(() => pool.end());

async function connecte(email: string, role: 'ARCHIVISTE' | 'DEMANDEUR') {
  await creerCompte(pool, email, { roles: [role] });
  const agent = request.agent(creerAppTest(pool));
  await seConnecter(agent, email);
  return agent;
}

const archiviste = () => connecte('archiviste@exemple.test', 'ARCHIVISTE');

async function creerUnRack(
  agent: request.Agent,
  code = 'R2',
  nbNiveaux = 2,
  emplacementsParNiveau = 3,
) {
  const reponse = await agent.post('/api/racks').send({ code, nbNiveaux, emplacementsParNiveau });
  return (reponse.body as { id: number }).id;
}

async function emplacementDe(agent: request.Agent, rackId: number, code: string) {
  const rack = (await agent.get(`/api/racks/${String(rackId)}`)).body as RackDetail;
  const emplacement = rack.emplacements.find((candidat) => candidat.code === code);
  if (emplacement === undefined) throw new Error(`Emplacement ${code} introuvable.`);
  return emplacement.id;
}

async function historique(action: string) {
  const resultat = await pool.query<{ details: unknown }>(
    'SELECT details FROM historique WHERE action = $1 ORDER BY id',
    [action],
  );
  return resultat.rows.map((ligne) => ligne.details);
}

describe('accès', () => {
  it('répond 401 sans session, sur chaque route', async () => {
    const app = creerAppTest(pool);

    const reponses = await Promise.all([
      request(app).post('/api/racks').send({ code: 'R1', nbNiveaux: 1, emplacementsParNiveau: 1 }),
      request(app).get('/api/racks'),
      request(app).get('/api/racks/1'),
      request(app).post('/api/boites').send({ code: 'B-1', intitule: 'Contrats' }),
      request(app).get('/api/boites'),
      request(app).patch('/api/boites/1/emplacement').send({ emplacementId: null }),
    ]);

    expect(reponses.map((reponse) => reponse.status)).toEqual([401, 401, 401, 401, 401, 401]);
  });

  it('refuse à un demandeur de créer ou de ranger, mais le laisse lire la salle', async () => {
    const demandeur = await connecte('demandeur@exemple.test', 'DEMANDEUR');

    const rack = await demandeur
      .post('/api/racks')
      .send({ code: 'R1', nbNiveaux: 1, emplacementsParNiveau: 1 });
    const boite = await demandeur.post('/api/boites').send({ code: 'B-1', intitule: 'Contrats' });
    const rangement = await demandeur
      .patch('/api/boites/1/emplacement')
      .send({ emplacementId: null });
    const lecture = await demandeur.get('/api/racks');

    expect([rack.status, boite.status, rangement.status]).toEqual([403, 403, 403]);
    expect(lecture.status).toBe(200);
  });
});

describe('racks', () => {
  it('crée un rack avec tous ses emplacements, et l’écrit dans l’historique', async () => {
    const agent = await archiviste();

    const reponse = await agent
      .post('/api/racks')
      .send({ code: ' r2 ', nbNiveaux: 2, emplacementsParNiveau: 3 });

    expect(reponse.status).toBe(201);
    const rack = (await agent.get(`/api/racks/${String((reponse.body as { id: number }).id)}`))
      .body as RackDetail;
    expect(rack.code).toBe('R2');
    expect(rack.emplacements.map((emplacement) => emplacement.code)).toEqual([
      'R2-N1-E1',
      'R2-N1-E2',
      'R2-N1-E3',
      'R2-N2-E1',
      'R2-N2-E2',
      'R2-N2-E3',
    ]);
    expect(await historique('CREER_RACK')).toEqual([
      { code: 'R2', nbNiveaux: 2, emplacementsParNiveau: 3 },
    ]);
  });

  it('refuse un code déjà pris et des dimensions hors des bornes', async () => {
    const agent = await archiviste();
    await creerUnRack(agent, 'R1');

    const doublon = await agent
      .post('/api/racks')
      .send({ code: 'R1', nbNiveaux: 1, emplacementsParNiveau: 1 });
    const tropGrand = await agent
      .post('/api/racks')
      .send({ code: 'R9', nbNiveaux: 11, emplacementsParNiveau: 1 });

    expect(doublon.status).toBe(409);
    expect(doublon.body).toEqual({
      erreurs: [{ code: '409', champ: 'code', message: 'Un rack porte déjà ce code.' }],
    });
    expect(tropGrand.status).toBe(400);
  });

  it('liste les racks avec leur occupation, et répond 404 pour un rack inconnu', async () => {
    const agent = await archiviste();
    const rackId = await creerUnRack(agent, 'R1', 1, 4);
    await agent.post('/api/boites').send({
      code: 'B-1',
      intitule: 'Contrats',
      emplacementId: await emplacementDe(agent, rackId, 'R1-N1-E2'),
    });

    const liste = (await agent.get('/api/racks')).body as Page<RackResume>;
    const inconnu = await agent.get('/api/racks/999');

    expect(liste.elements).toEqual([
      {
        id: rackId,
        code: 'R1',
        nbNiveaux: 1,
        emplacementsParNiveau: 4,
        nbEmplacements: 4,
        nbOccupes: 1,
      },
    ]);
    expect(inconnu.status).toBe(404);
  });

  it('trie les racks et les boîtes en comparant les nombres comme des nombres', async () => {
    const agent = await archiviste();
    for (const code of ['R10', 'R2', 'R1']) await creerUnRack(agent, code, 1, 1);
    for (const code of ['B-10', 'B-9']) {
      await agent.post('/api/boites').send({ code, intitule: 'Contrats' });
    }

    const racks = (await agent.get('/api/racks')).body as Page<RackResume>;
    const boites = (await agent.get('/api/boites')).body as Page<Boite>;

    expect(racks.elements.map((rack) => rack.code)).toEqual(['R1', 'R2', 'R10']);
    expect(boites.elements.map((boite) => boite.code)).toEqual(['B-9', 'B-10']);
  });
});

describe('boîtes', () => {
  it('crée une boîte à ranger, puis la liste en premier', async () => {
    const agent = await archiviste();
    const rackId = await creerUnRack(agent);
    await agent.post('/api/boites').send({
      code: 'B-1',
      intitule: 'Rangée',
      emplacementId: await emplacementDe(agent, rackId, 'R2-N1-E1'),
    });

    const creation = await agent
      .post('/api/boites')
      .send({ code: 'b-2', intitule: 'Contrats 2026' });
    const liste = (await agent.get('/api/boites')).body as Page<Boite>;

    expect(creation.status).toBe(201);
    expect(liste.elements.map((boite) => [boite.code, boite.emplacement?.code ?? null])).toEqual([
      ['B-2', null],
      ['B-1', 'R2-N1-E1'],
    ]);
  });

  it('ne garde que les boîtes à ranger avec aRanger=true', async () => {
    const agent = await archiviste();
    const rackId = await creerUnRack(agent);
    await agent.post('/api/boites').send({
      code: 'B-1',
      intitule: 'Rangée',
      emplacementId: await emplacementDe(agent, rackId, 'R2-N1-E1'),
    });
    await agent.post('/api/boites').send({ code: 'B-2', intitule: 'À ranger' });

    const reponse = await agent.get('/api/boites?aRanger=true');
    const inconnu = await agent.get('/api/boites?aRanger=peut-etre');

    expect(reponse.body).toMatchObject({ total: 1 });
    expect((reponse.body as Page<Boite>).elements.map((boite) => boite.code)).toEqual(['B-2']);
    expect(inconnu.status).toBe(400);
  });

  it('range, déplace puis retire une boîte, en écrivant chaque déplacement', async () => {
    const agent = await archiviste();
    const rackId = await creerUnRack(agent);
    const creation = await agent.post('/api/boites').send({ code: 'B-1', intitule: 'Contrats' });
    const chemin = `/api/boites/${String((creation.body as { id: number }).id)}/emplacement`;

    await agent
      .patch(chemin)
      .send({ emplacementId: await emplacementDe(agent, rackId, 'R2-N1-E1') });
    await agent
      .patch(chemin)
      .send({ emplacementId: await emplacementDe(agent, rackId, 'R2-N2-E3') });
    const retrait = await agent.patch(chemin).send({ emplacementId: null });

    expect(retrait.status).toBe(204);
    expect(await historique('DEPLACER_BOITE')).toEqual([
      { depuis: null, vers: 'R2-N1-E1' },
      { depuis: 'R2-N1-E1', vers: 'R2-N2-E3' },
      { depuis: 'R2-N2-E3', vers: null },
    ]);
  });

  it('R1 : refuse une deuxième boîte sur un emplacement occupé', async () => {
    const agent = await archiviste();
    const rackId = await creerUnRack(agent);
    const emplacementId = await emplacementDe(agent, rackId, 'R2-N1-E1');
    await agent.post('/api/boites').send({ code: 'B-1', intitule: 'Première', emplacementId });
    const seconde = await agent.post('/api/boites').send({ code: 'B-2', intitule: 'Seconde' });

    const reponse = await agent
      .patch(`/api/boites/${String((seconde.body as { id: number }).id)}/emplacement`)
      .send({ emplacementId });

    expect(reponse.status).toBe(409);
    expect(reponse.body).toEqual({
      erreurs: [
        { code: 'R1', champ: 'emplacementId', message: 'Cet emplacement contient déjà une boîte.' },
      ],
    });
  });

  it('refuse une référence déjà prise et un emplacement qui n’existe pas', async () => {
    const agent = await archiviste();
    await agent.post('/api/boites').send({ code: 'B-1', intitule: 'Contrats' });

    const doublon = await agent.post('/api/boites').send({ code: 'B-1', intitule: 'Autre' });
    const inexistant = await agent
      .post('/api/boites')
      .send({ code: 'B-2', intitule: 'Autre', emplacementId: 999 });

    expect(doublon.status).toBe(409);
    expect(inexistant.status).toBe(422);
  });

  it('répond 404 pour une boîte inconnue', async () => {
    const agent = await archiviste();

    const reponse = await agent.patch('/api/boites/999/emplacement').send({ emplacementId: null });

    expect(reponse.status).toBe(404);
  });
});
