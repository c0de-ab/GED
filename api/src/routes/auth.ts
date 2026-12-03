// Routes de connexion : inscription, connexion, déconnexion, mot de passe, utilisateur connecté.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Pool } from 'pg';
import { z } from 'zod';
import { LONGUEUR_MINIMALE_MOT_DE_PASSE } from '../domaine/comptes.js';
import { changerMotDePasse, inscrire, verifierIdentifiants } from '../services/authentification.js';
import { ErreurHttp } from './erreurs.js';
import { fermerSession, lireUtilisateurConnecte, ouvrirSession } from './session.js';
import { lireEntree } from './validation.js';

// En minuscules : la casse d'un e-mail ne compte pas. Chaque contrôle a son message : avec zod,
// le message donné à string() remplacerait sinon celui des contrôles qui n'en ont pas.
const champEmail = z
  .string({ error: "L'e-mail est obligatoire." })
  .trim()
  .toLowerCase()
  .pipe(
    z.email("L'e-mail n'est pas valide.").max(254, "L'e-mail doit faire au plus 254 caractères."),
  );

// 128 au plus : un mot de passe immense ferait travailler argon2 pour rien.
const champNouveauMotDePasse = z
  .string({ error: 'Le mot de passe est obligatoire.' })
  .min(
    LONGUEUR_MINIMALE_MOT_DE_PASSE,
    `Le mot de passe doit faire au moins ${String(LONGUEUR_MINIMALE_MOT_DE_PASSE)} caractères.`,
  )
  .max(128, 'Le mot de passe doit faire au plus 128 caractères.');

const champMotDePasseSaisi = z
  .string({ error: 'Le mot de passe est obligatoire.' })
  .min(1, 'Le mot de passe est obligatoire.')
  .max(128, 'Le mot de passe doit faire au plus 128 caractères.');

const schemaInscription = z.object({
  nom: z
    .string({ error: 'Le nom est obligatoire.' })
    .trim()
    .min(1, 'Le nom est obligatoire.')
    .max(100, 'Le nom doit faire au plus 100 caractères.'),
  email: champEmail,
  motDePasse: champNouveauMotDePasse,
});

const schemaConnexion = z.object({
  email: champEmail,
  motDePasse: champMotDePasseSaisi,
});

const schemaChangementMotDePasse = z.object({
  motDePasseActuel: champMotDePasseSaisi,
  nouveauMotDePasse: champNouveauMotDePasse,
});

// 10 essais par quart d'heure et par adresse : deviner un mot de passe devient trop long.
function limiterTentatives() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new ErreurHttp(429, [
          { code: '429', message: 'Trop de tentatives. Réessayez dans un quart d’heure.' },
        ]),
      );
    },
  });
}

export function routeurAuth(pool: Pool): Router {
  const routeur = Router();

  routeur.post('/auth/inscription', limiterTentatives(), async (req, res) => {
    await inscrire(pool, lireEntree(schemaInscription, req.body));
    // Même réponse si l'e-mail avait déjà un compte : on ne révèle pas qui est inscrit.
    res
      .status(201)
      .json({ message: 'Inscription enregistrée. Un administrateur doit activer votre compte.' });
  });

  routeur.post('/auth/connexion', limiterTentatives(), async (req, res) => {
    const { email, motDePasse } = lireEntree(schemaConnexion, req.body);
    const utilisateur = await verifierIdentifiants(pool, email, motDePasse);
    await ouvrirSession(req, utilisateur.id);
    res.json(utilisateur);
  });

  routeur.post('/auth/deconnexion', async (req, res) => {
    await fermerSession(req, res);
    res.status(204).end();
  });

  routeur.post('/auth/mot-de-passe', limiterTentatives(), async (req, res) => {
    // Connexion vérifiée avant le corps : un visiteur reçoit 401, quoi qu'il envoie.
    const utilisateur = await lireUtilisateurConnecte(pool, req, res);
    const saisie = lireEntree(schemaChangementMotDePasse, req.body);
    await changerMotDePasse(pool, {
      utilisateurId: utilisateur.id,
      ...saisie,
      sessionCourante: req.sessionID,
    });
    // Nouvel identifiant pour la session gardée, comme à la connexion.
    await ouvrirSession(req, utilisateur.id);
    res.status(204).end();
  });

  routeur.get('/auth/moi', async (req, res) => {
    res.json(await lireUtilisateurConnecte(pool, req, res));
  });

  return routeur;
}
