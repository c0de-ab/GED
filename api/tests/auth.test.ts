// Inscription, connexion, déconnexion et lecture de l'utilisateur connecté.
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { creerAppTest, creerPoolTest, preparerBase } from './base.js';
import { creerCompte, MOT_DE_PASSE_DE_TEST } from './comptesDeTest.js';

const pool = creerPoolTest();

beforeEach(() => preparerBase(pool));
afterAll(() => pool.end());

const INSCRIPTION = {
  nom: 'Fatou Sow',
  email: 'fatou@exemple.test',
  motDePasse: 'un-mot-de-passe-long',
};
const REPONSE_INSCRIPTION = {
  message: 'Inscription enregistrée. Un administrateur doit activer votre compte.',
};
const IDENTIFIANTS_FAUX = {
  erreurs: [{ code: '401', message: 'E-mail ou mot de passe incorrect.' }],
};

function seConnecter(agent: request.Agent, email: string, motDePasse = MOT_DE_PASSE_DE_TEST) {
  return agent.post('/api/auth/connexion').send({ email, motDePasse });
}

describe('POST /api/auth/inscription', () => {
  it('crée un compte en attente, sans rôle, et l’écrit dans l’historique', async () => {
    const reponse = await request(creerAppTest(pool))
      .post('/api/auth/inscription')
      .send(INSCRIPTION);

    expect(reponse.status).toBe(201);
    expect(reponse.body).toEqual(REPONSE_INSCRIPTION);
    const comptes = await pool.query<{ id: number; statut: string }>(
      'SELECT id, statut FROM utilisateurs',
    );
    expect(comptes.rows).toEqual([{ id: expect.any(Number) as number, statut: 'EN_ATTENTE' }]);
    const roles = await pool.query('SELECT * FROM utilisateur_roles');
    expect(roles.rowCount).toBe(0);
    const historique = await pool.query('SELECT acteur_id, action, objet_id FROM historique');
    const id = comptes.rows[0]?.id;
    expect(historique.rows).toEqual([{ acteur_id: id, action: 'INSCRIRE', objet_id: id }]);
  });

  it('répond de la même façon si l’e-mail a déjà un compte, sans en créer un second', async () => {
    const app = creerAppTest(pool);
    await request(app).post('/api/auth/inscription').send(INSCRIPTION);

    const reponse = await request(app)
      .post('/api/auth/inscription')
      .send({ ...INSCRIPTION, email: 'FATOU@exemple.test' });

    expect(reponse.status).toBe(201);
    expect(reponse.body).toEqual(REPONSE_INSCRIPTION);
    const comptes = await pool.query('SELECT * FROM utilisateurs');
    expect(comptes.rowCount).toBe(1);
  });

  it('refuse une entrée mal formée en nommant chaque champ en cause', async () => {
    const reponse = await request(creerAppTest(pool))
      .post('/api/auth/inscription')
      .send({ nom: ' ', email: 'pas-un-email', motDePasse: 'court' });

    expect(reponse.status).toBe(400);
    expect(reponse.body).toEqual({
      erreurs: [
        { code: '400', champ: 'nom', message: 'Le nom est obligatoire.' },
        { code: '400', champ: 'email', message: "L'e-mail n'est pas valide." },
        {
          code: '400',
          champ: 'motDePasse',
          message: 'Le mot de passe doit faire au moins 12 caractères.',
        },
      ],
    });
  });
});

describe('messages de validation', () => {
  it('nomme chaque champ obligatoire manquant', async () => {
    const reponse = await request(creerAppTest(pool)).post('/api/auth/inscription').send({});

    expect(reponse.status).toBe(400);
    expect(reponse.body).toEqual({
      erreurs: [
        { code: '400', champ: 'nom', message: 'Le nom est obligatoire.' },
        { code: '400', champ: 'email', message: "L'e-mail est obligatoire." },
        { code: '400', champ: 'motDePasse', message: 'Le mot de passe est obligatoire.' },
      ],
    });
  });
  it('donne son propre message à un champ trop long', async () => {
    const reponse = await request(creerAppTest(pool))
      .post('/api/auth/inscription')
      .send({ ...INSCRIPTION, nom: 'x'.repeat(101) });

    expect(reponse.status).toBe(400);
    expect(reponse.body).toEqual({
      erreurs: [
        { code: '400', champ: 'nom', message: 'Le nom doit faire au plus 100 caractères.' },
      ],
    });
  });
});

describe('POST /api/auth/connexion', () => {
  it('ouvre une session et renvoie l’utilisateur, avec un cookie protégé', async () => {
    const id = await creerCompte(pool, 'awa@exemple.test', { roles: ['ARCHIVISTE'] });

    const reponse = await seConnecter(request.agent(creerAppTest(pool)), 'Awa@Exemple.test');

    expect(reponse.status).toBe(200);
    expect(reponse.body).toEqual({
      id,
      nom: 'Compte de test',
      email: 'awa@exemple.test',
      roles: ['ARCHIVISTE'],
    });
    const cookie = reponse.headers['set-cookie']?.[0] ?? '';
    expect(cookie).toMatch(/^ged\.session=/);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
  });

  it('refuse un mauvais mot de passe', async () => {
    await creerCompte(pool, 'awa@exemple.test');

    const reponse = await seConnecter(
      request.agent(creerAppTest(pool)),
      'awa@exemple.test',
      'pas-le-bon-mot-de-passe',
    );

    expect(reponse.status).toBe(401);
    expect(reponse.body).toEqual(IDENTIFIANTS_FAUX);
  });

  it('refuse un e-mail inconnu avec le même message qu’un mauvais mot de passe', async () => {
    const reponse = await seConnecter(request.agent(creerAppTest(pool)), 'inconnu@exemple.test');

    expect(reponse.status).toBe(401);
    expect(reponse.body).toEqual(IDENTIFIANTS_FAUX);
  });

  it('refuse un compte en attente, en disant pourquoi', async () => {
    await creerCompte(pool, 'awa@exemple.test', { statut: 'EN_ATTENTE', roles: [] });

    const reponse = await seConnecter(request.agent(creerAppTest(pool)), 'awa@exemple.test');

    expect(reponse.status).toBe(403);
    expect(reponse.body).toEqual({
      erreurs: [
        { code: '403', message: 'Votre compte attend son activation par un administrateur.' },
      ],
    });
  });

  it('bloque la onzième tentative du quart d’heure', async () => {
    const agent = request.agent(creerAppTest(pool));
    for (let essai = 1; essai <= 10; essai++) {
      expect((await seConnecter(agent, 'inconnu@exemple.test')).status).toBe(401);
    }

    const reponse = await seConnecter(agent, 'inconnu@exemple.test');

    expect(reponse.status).toBe(429);
    expect(reponse.body).toEqual({
      erreurs: [{ code: '429', message: 'Trop de tentatives. Réessayez dans un quart d’heure.' }],
    });
  });
});

describe('limite des tentatives derrière le relais', () => {
  it('compte les tentatives par adresse transmise par le relais', async () => {
    const app = creerAppTest(pool);
    const depuis = (adresse: string) =>
      request(app)
        .post('/api/auth/connexion')
        .set('X-Forwarded-For', adresse)
        .send({ email: 'inconnu@exemple.test', motDePasse: 'x' });
    for (let essai = 1; essai <= 10; essai++) {
      expect((await depuis('203.0.113.1')).status).toBe(401);
    }

    expect((await depuis('203.0.113.1')).status).toBe(429);
    expect((await depuis('203.0.113.2')).status).toBe(401);
  });
});

describe('GET /api/auth/moi et POST /api/auth/deconnexion', () => {
  it('répond 401 sans session', async () => {
    const reponse = await request(creerAppTest(pool)).get('/api/auth/moi');

    expect(reponse.status).toBe(401);
    expect(reponse.body).toEqual({ erreurs: [{ code: '401', message: 'Connexion requise.' }] });
  });

  it('renvoie l’utilisateur connecté, puis 401 après la déconnexion', async () => {
    await creerCompte(pool, 'awa@exemple.test');
    const agent = request.agent(creerAppTest(pool));
    await seConnecter(agent, 'awa@exemple.test');

    const connecte = await agent.get('/api/auth/moi');
    const deconnexion = await agent.post('/api/auth/deconnexion');
    const apres = await agent.get('/api/auth/moi');

    expect(connecte.status).toBe(200);
    expect(connecte.body).toMatchObject({ email: 'awa@exemple.test' });
    expect(deconnexion.status).toBe(204);
    expect(apres.status).toBe(401);
  });

  it('ferme la session d’un compte désactivé dès sa requête suivante', async () => {
    const id = await creerCompte(pool, 'awa@exemple.test');
    const agent = request.agent(creerAppTest(pool));
    await seConnecter(agent, 'awa@exemple.test');

    await pool.query("UPDATE utilisateurs SET statut = 'DESACTIVE' WHERE id = $1", [id]);
    const reponse = await agent.get('/api/auth/moi');

    expect(reponse.status).toBe(401);
    const sessions = await pool.query('SELECT * FROM sessions');
    expect(sessions.rowCount).toBe(0);
  });
});

describe('POST /api/auth/mot-de-passe', () => {
  const NOUVEAU = 'un-nouveau-mot-de-passe';

  async function agentConnecte() {
    const agent = request.agent(creerAppTest(pool));
    await seConnecter(agent, 'awa@exemple.test');
    return agent;
  }

  function changer(agent: request.Agent, motDePasseActuel: string, nouveauMotDePasse = NOUVEAU) {
    return agent.post('/api/auth/mot-de-passe').send({ motDePasseActuel, nouveauMotDePasse });
  }

  it('remplace le mot de passe et l’écrit dans l’historique', async () => {
    const id = await creerCompte(pool, 'awa@exemple.test');
    const agent = await agentConnecte();

    const reponse = await changer(agent, MOT_DE_PASSE_DE_TEST);

    expect(reponse.status).toBe(204);
    const autreAgent = request.agent(creerAppTest(pool));
    expect((await seConnecter(autreAgent, 'awa@exemple.test')).status).toBe(401);
    expect((await seConnecter(autreAgent, 'awa@exemple.test', NOUVEAU)).status).toBe(200);
    const historique = await pool.query(
      "SELECT acteur_id, objet_id FROM historique WHERE action = 'CHANGER_MOT_DE_PASSE'",
    );
    expect(historique.rows).toEqual([{ acteur_id: id, objet_id: id }]);
  });

  it('garde la session courante et ferme les autres', async () => {
    await creerCompte(pool, 'awa@exemple.test');
    const ici = await agentConnecte();
    const ailleurs = await agentConnecte();

    await changer(ici, MOT_DE_PASSE_DE_TEST);

    expect((await ici.get('/api/auth/moi')).status).toBe(200);
    expect((await ailleurs.get('/api/auth/moi')).status).toBe(401);
  });

  it('refuse un mot de passe actuel faux, sans rien changer', async () => {
    await creerCompte(pool, 'awa@exemple.test');
    const agent = await agentConnecte();

    const reponse = await changer(agent, 'pas-le-bon-mot-de-passe');

    expect(reponse.status).toBe(422);
    expect(reponse.body).toEqual({
      erreurs: [
        {
          code: '422',
          champ: 'motDePasseActuel',
          message: 'Le mot de passe actuel est incorrect.',
        },
      ],
    });
    const autreAgent = request.agent(creerAppTest(pool));
    expect((await seConnecter(autreAgent, 'awa@exemple.test')).status).toBe(200);
  });

  it('refuse un nouveau mot de passe trop court', async () => {
    await creerCompte(pool, 'awa@exemple.test');
    const agent = await agentConnecte();

    const reponse = await changer(agent, MOT_DE_PASSE_DE_TEST, 'court');

    expect(reponse.status).toBe(400);
    expect(reponse.body).toEqual({
      erreurs: [
        {
          code: '400',
          champ: 'nouveauMotDePasse',
          message: 'Le mot de passe doit faire au moins 12 caractères.',
        },
      ],
    });
  });

  it('répond 401 sans session', async () => {
    const reponse = await changer(request.agent(creerAppTest(pool)), MOT_DE_PASSE_DE_TEST);

    expect(reponse.status).toBe(401);
  });

  it('bloque la onzième tentative du quart d’heure', async () => {
    await creerCompte(pool, 'awa@exemple.test');
    const agent = await agentConnecte();
    for (let essai = 1; essai <= 10; essai++) {
      expect((await changer(agent, 'pas-le-bon-mot-de-passe')).status).toBe(422);
    }

    expect((await changer(agent, 'pas-le-bon-mot-de-passe')).status).toBe(429);
  });
});
