// Documents : enregistrement avec son PDF, refus des faux fichiers, recherche, et R9.
import { readdir, rm } from 'node:fs/promises';
import type { DocumentDetail, DocumentResume, Page, Role } from '@ged/commun';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { lireConfig } from '../src/config.js';
import { creerAppTest, creerPoolTest, preparerBase } from './base.js';
import { creerCompte, seConnecter } from './comptesDeTest.js';

const pool = creerPoolTest();
const { dossierPdf } = lireConfig();
const VRAI_PDF = Buffer.from('%PDF-1.7\n1 0 obj << >> endobj\n%%EOF');

beforeEach(async () => {
  await preparerBase(pool);
  await rm(dossierPdf, { recursive: true, force: true });
});
afterAll(() => pool.end());

async function connecte(role: Role) {
  const email = `${role.toLowerCase()}@exemple.test`;
  await creerCompte(pool, email, { roles: [role] });
  const agent = request.agent(creerAppTest(pool));
  await seConnecter(agent, email);
  return agent;
}

// Un archiviste, et une boîte rangée en R1-N1-E1 où classer les documents.
async function archivisteEtBoite() {
  const agent = await connecte('ARCHIVISTE');
  const rack = await agent
    .post('/api/racks')
    .send({ code: 'R1', nbNiveaux: 1, emplacementsParNiveau: 1 });
  const detail = await agent.get(`/api/racks/${String((rack.body as { id: number }).id)}`);
  const emplacementId = (detail.body as { emplacements: { id: number }[] }).emplacements[0]?.id;
  const boite = await agent
    .post('/api/boites')
    .send({ code: 'B-0042', intitule: 'Contrats', emplacementId });
  return { agent, boiteId: (boite.body as { id: number }).id };
}

function enregistrer(
  agent: request.Agent,
  boiteId: number,
  {
    titre = 'Contrat de prestation Atlas',
    client = 'Société Atlas Logistique',
    confidentiel = false,
    pdf = VRAI_PDF,
  } = {},
) {
  return agent
    .post('/api/documents')
    .field('titre', titre)
    .field('type', 'CONTRAT_PRESTATION')
    .field('dateDocument', '2026-03-15')
    .field('client', client)
    .field('confidentiel', String(confidentiel))
    .field('boiteId', String(boiteId))
    .attach('pdf', pdf, 'contrat.pdf');
}

async function fichiersSurLeDisque(): Promise<string[]> {
  return readdir(dossierPdf).catch(() => []);
}

describe('accès', () => {
  it('répond 401 sans session, sur chaque route', async () => {
    const app = creerAppTest(pool);

    const reponses = await Promise.all([
      request(app).post('/api/documents').field('titre', 'Sans session'),
      request(app).get('/api/documents'),
      request(app).get('/api/documents/clients?debut=soc'),
      request(app).get('/api/documents/1'),
      request(app).get('/api/documents/1/pdf'),
    ]);

    expect(reponses.map((reponse) => reponse.status)).toEqual([401, 401, 401, 401, 401]);
  });

  it('répond 403 à un administrateur, sur chaque route de lecture : il ne consulte pas les documents', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    const id = String(((await enregistrer(agent, boiteId)).body as { id: number }).id);
    const administrateur = await connecte('ADMIN');

    const reponses = await Promise.all([
      administrateur.get('/api/documents'),
      administrateur.get('/api/documents/clients?debut=soc'),
      administrateur.get(`/api/documents/${id}`),
      administrateur.get(`/api/documents/${id}/pdf`),
    ]);

    expect(reponses.map((reponse) => reponse.status)).toEqual([403, 403, 403, 403]);
  });

  it('répond 404 pour une fiche qui n’existe pas', async () => {
    const archiviste = await connecte('ARCHIVISTE');

    const reponse = await archiviste.get('/api/documents/999');

    expect(reponse.status).toBe(404);
    expect(reponse.body).toEqual({ erreurs: [{ code: '404', message: 'Document introuvable.' }] });
  });
});

describe('enregistrement', () => {
  it('enregistre la fiche et son PDF, sous un nom généré, et l’écrit dans l’historique', async () => {
    const { agent, boiteId } = await archivisteEtBoite();

    const reponse = await enregistrer(agent, boiteId);

    expect(reponse.status).toBe(201);
    const fichiers = await fichiersSurLeDisque();
    expect(fichiers).toHaveLength(1);
    expect(fichiers[0]).toMatch(/^[0-9a-f-]{36}\.pdf$/);
    const fiche = (await agent.get(`/api/documents/${String((reponse.body as { id: number }).id)}`))
      .body as DocumentDetail;
    expect(fiche).toMatchObject({
      titre: 'Contrat de prestation Atlas',
      dateDocument: '2026-03-15',
      boite: { code: 'B-0042' },
      emplacement: { code: 'R1-N1-E1' },
      pdfLisible: true,
    });
    const historique = await pool.query("SELECT 1 FROM historique WHERE action = 'CREER_DOCUMENT'");
    expect(historique.rowCount).toBe(1);
  });

  it('refuse un faux PDF, reconnu à ses premiers octets malgré son nom', async () => {
    const { agent, boiteId } = await archivisteEtBoite();

    const reponse = await enregistrer(agent, boiteId, {
      pdf: Buffer.from('<html>pas un pdf</html>'),
    });

    expect(reponse.status).toBe(422);
    expect(reponse.body).toEqual({
      erreurs: [{ code: '422', champ: 'pdf', message: "Ce fichier n'est pas un PDF." }],
    });
    expect(await fichiersSurLeDisque()).toEqual([]);
  });

  it('refuse un PDF de plus de 10 Mo', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    const tropGros = Buffer.concat([VRAI_PDF, Buffer.alloc(10 * 1024 * 1024)]);

    const reponse = await enregistrer(agent, boiteId, { pdf: tropGros });

    expect(reponse.status).toBe(413);
  });

  it('répond 400, pas 500, à un envoi coupé en cours de route', async () => {
    const { agent } = await archivisteEtBoite();

    const reponse = await agent
      .post('/api/documents')
      .set('Content-Type', 'multipart/form-data; boundary=XX')
      .send('--XX\r\nContent-Disposition: form-data; name="titre"\r\n\r\nabc');

    expect(reponse.status).toBe(400);
    expect(await fichiersSurLeDisque()).toEqual([]);
  });

  it('refuse une fiche sans PDF', async () => {
    const { agent, boiteId } = await archivisteEtBoite();

    const reponse = await agent
      .post('/api/documents')
      .field('titre', 'Sans fichier')
      .field('type', 'AVENANT')
      .field('dateDocument', '2026-03-15')
      .field('client', 'Banque Sahel')
      .field('boiteId', String(boiteId));

    expect(reponse.status).toBe(400);
  });

  it('ne laisse aucun fichier sur le disque quand la fiche est refusée', async () => {
    const { agent } = await archivisteEtBoite();

    const reponse = await enregistrer(agent, 999);

    expect(reponse.status).toBe(422);
    expect(await fichiersSurLeDisque()).toEqual([]);
  });

  it.each(['DEMANDEUR', 'RESPONSABLE', 'ADMIN'] as const)(
    'refuse à un %s d’enregistrer un document',
    async (role) => {
      const { boiteId } = await archivisteEtBoite();
      const autre = await connecte(role);

      const reponse = await enregistrer(autre, boiteId);

      expect(reponse.status).toBe(403);
      expect(await fichiersSurLeDisque()).toEqual([]);
    },
  );

  it('refuse un champ démesuré, sans le garder en mémoire', async () => {
    const { agent, boiteId } = await archivisteEtBoite();

    const reponse = await enregistrer(agent, boiteId, { titre: 'x'.repeat(5000) });

    expect(reponse.status).toBe(400);
    expect(await fichiersSurLeDisque()).toEqual([]);
  });
});

describe('recherche', () => {
  it('trouve sans tenir compte des accents ni des majuscules, et filtre', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    await enregistrer(agent, boiteId);
    await enregistrer(agent, boiteId, { titre: 'Avenant Sahel', client: 'Banque Sahel' });

    const parTexte = (await agent.get('/api/documents?recherche=SOCIETE'))
      .body as Page<DocumentResume>;
    const parClient = (await agent.get('/api/documents?client=banque%20sahel'))
      .body as Page<DocumentResume>;
    const aucun = (await agent.get('/api/documents?annee=2020')).body as Page<DocumentResume>;

    expect(parTexte.elements.map((document) => document.titre)).toEqual([
      'Contrat de prestation Atlas',
    ]);
    expect(parClient.elements.map((document) => document.titre)).toEqual(['Avenant Sahel']);
    expect(aucun.total).toBe(0);
  });

  it('traite le texte cherché comme du texte, jamais comme du SQL', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    await enregistrer(agent, boiteId);

    const reponse = await agent.get(
      `/api/documents?recherche=${encodeURIComponent("' OR 1=1 --")}`,
    );

    expect(reponse.status).toBe(200);
    expect((reponse.body as Page<DocumentResume>).total).toBe(0);
  });

  it('cherche % et _ comme des caractères, pas comme des jokers', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    await enregistrer(agent, boiteId, { titre: 'Remise 100 % Atlas' });
    await enregistrer(agent, boiteId, { titre: 'Avenant Sahel', client: 'Banque Sahel' });

    const pourcent = (await agent.get('/api/documents?recherche=%25')).body as Page<DocumentResume>;
    const souligne = (await agent.get('/api/documents?client=Banque_Sahel'))
      .body as Page<DocumentResume>;
    const clients = (await agent.get('/api/documents/clients?debut=%25')).body as string[];

    expect(pourcent.elements.map((document) => document.titre)).toEqual(['Remise 100 % Atlas']);
    expect(souligne.total).toBe(0);
    expect(clients).toEqual([]);
  });

  it('cherche aussi ％, ＿ et ＼ (pleine chasse) comme des caractères', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    await enregistrer(agent, boiteId);

    const reponses = await Promise.all(
      ['recherche=％', 'recherche=＿', 'client=＼', 'client=％'].map((critere) =>
        agent.get(`/api/documents?${encodeURI(critere)}`),
      ),
    );
    const suggestions = await agent.get(`/api/documents/clients?debut=${encodeURIComponent('＼')}`);

    expect(reponses.map((reponse) => reponse.status)).toEqual([200, 200, 200, 200]);
    expect(reponses.map((reponse) => (reponse.body as Page<DocumentResume>).total)).toEqual([
      0, 0, 0, 0,
    ]);
    expect(suggestions.body).toEqual([]);
  });

  it('suggère les clients déjà saisis', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    await enregistrer(agent, boiteId);

    const reponse = await agent.get('/api/documents/clients?debut=soc');

    expect(reponse.body).toEqual(['Société Atlas Logistique']);
  });
});

describe('R9 : le PDF confidentiel', () => {
  async function documentConfidentiel() {
    const { agent, boiteId } = await archivisteEtBoite();
    const reponse = await enregistrer(agent, boiteId, {
      titre: 'Avenant secret',
      confidentiel: true,
    });
    return { archiviste: agent, id: (reponse.body as { id: number }).id };
  }

  it('est lisible par l’archiviste, avec les en-têtes d’un PDF', async () => {
    const { archiviste, id } = await documentConfidentiel();

    const reponse = await archiviste.get(`/api/documents/${String(id)}/pdf`);

    expect(reponse.status).toBe(200);
    expect(reponse.headers['content-type']).toBe('application/pdf');
    expect(reponse.headers['x-content-type-options']).toBe('nosniff');
    expect(reponse.headers['cache-control']).toBe('private, no-store');
    expect(reponse.headers['content-disposition']).toBe(
      "inline; filename*=UTF-8''Avenant%20secret.pdf",
    );
  });

  it('nettoie le titre avant de l’écrire dans le nom du fichier', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    const piege = 'Avenant "x"\r\nSet-Cookie: a=b';
    const cree = await enregistrer(agent, boiteId, { titre: piege });

    const reponse = await agent.get(
      `/api/documents/${String((cree.body as { id: number }).id)}/pdf`,
    );

    expect(reponse.headers['content-disposition']).toBe(
      "inline; filename*=UTF-8''Avenant%20xSet-Cookie%20ab.pdf",
    );
    // Le cookie de session est renouvelé à chaque réponse ; aucun autre ne doit s'y glisser.
    expect(String(reponse.headers['set-cookie'])).not.toContain('a=b');
  });

  it.each([
    ['ARCHIVISTE', true],
    ['RESPONSABLE', true],
    ['DEMANDEUR', false],
  ] as const)('dit sur la fiche si un %s peut lire le PDF : %s', async (role, lisible) => {
    const { archiviste, id } = await documentConfidentiel();
    // L'archiviste est déjà connecté : c'est lui qui a enregistré le document.
    const agent = role === 'ARCHIVISTE' ? archiviste : await connecte(role);

    const fiche = (await agent.get(`/api/documents/${String(id)}`)).body as DocumentDetail;

    expect(fiche.pdfLisible).toBe(lisible);
  });

  it('est lisible par le responsable', async () => {
    const { id } = await documentConfidentiel();
    const responsable = await connecte('RESPONSABLE');

    expect((await responsable.get(`/api/documents/${String(id)}/pdf`)).status).toBe(200);
  });

  it('répond 404 à un demandeur, comme pour un document qui n’existe pas', async () => {
    const { id } = await documentConfidentiel();
    const demandeur = await connecte('DEMANDEUR');

    const pdf = await demandeur.get(`/api/documents/${String(id)}/pdf`);
    const fiche = (await demandeur.get(`/api/documents/${String(id)}`)).body as DocumentDetail;
    const inexistant = await demandeur.get('/api/documents/999/pdf');

    expect(pdf.status).toBe(404);
    expect(pdf.body).toEqual(inexistant.body);
    // La fiche reste visible, avec son badge ; seul le PDF est fermé.
    expect(fiche).toMatchObject({ confidentiel: true, pdfLisible: false });
  });

  it('laisse un demandeur lire le PDF d’un document normal', async () => {
    const { agent, boiteId } = await archivisteEtBoite();
    const reponse = await enregistrer(agent, boiteId);
    const demandeur = await connecte('DEMANDEUR');

    const pdf = await demandeur.get(
      `/api/documents/${String((reponse.body as { id: number }).id)}/pdf`,
    );

    expect(pdf.status).toBe(200);
  });

  it('répond 401 sans session', async () => {
    const { id } = await documentConfidentiel();

    expect((await request(creerAppTest(pool)).get(`/api/documents/${String(id)}/pdf`)).status).toBe(
      401,
    );
  });
});
