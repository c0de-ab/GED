// Routes de la salle : racks et boîtes, réservées à l'archiviste. Le demandeur voit l'emplacement
// d'un document dans sa fiche ; le plan de la salle lui ouvrira la lecture des racks.
import { Router, type Request, type Response } from 'express';
import type { Pool } from 'pg';
import { z } from 'zod';
import { EMPLACEMENTS_PAR_NIVEAU_MAXIMUM, NIVEAUX_MAXIMUM } from '../domaine/salle.js';
import {
  creerBoite,
  creerRack,
  deplacerBoite,
  lireUnRack,
  listerBoites,
  listerRacks,
} from '../services/salle.js';
import { exigerRole, lireUtilisateurConnecte } from './session.js';
import { lireEntree, schemaIdentifiant, schemaPagination } from './validation.js';

// En majuscules : « r2 » et « R2 » désignent le même rack.
function champCode(longueur: number) {
  return z
    .string({ error: 'Le code est obligatoire.' })
    .trim()
    .toUpperCase()
    .regex(
      new RegExp(`^[A-Z0-9-]{1,${String(longueur)}}$`),
      `Le code contient des lettres, des chiffres ou des tirets, ${String(longueur)} au plus.`,
    );
}

function champNombre(nom: string, maximum: number) {
  return z
    .number({ error: `${nom} est obligatoire.` })
    .int(`${nom} est un nombre entier.`)
    .min(1, `${nom} vaut au moins 1.`)
    .max(maximum, `${nom} vaut au plus ${String(maximum)}.`);
}

const schemaRack = z.object({
  code: champCode(12),
  nbNiveaux: champNombre('Le nombre de niveaux', NIVEAUX_MAXIMUM),
  emplacementsParNiveau: champNombre(
    "Le nombre d'emplacements par niveau",
    EMPLACEMENTS_PAR_NIVEAU_MAXIMUM,
  ),
});

// null : la boîte n'est pas rangée.
const champEmplacement = z
  .number({ error: "L'emplacement est un identifiant, ou null pour une boîte à ranger." })
  .int()
  .positive()
  .nullable();

const schemaBoite = z.object({
  code: champCode(20),
  intitule: z
    .string({ error: 'Le libellé est obligatoire.' })
    .trim()
    .min(1, 'Le libellé est obligatoire.')
    .max(120, 'Le libellé fait au plus 120 caractères.'),
  emplacementId: champEmplacement.default(null),
});

const schemaDeplacement = z.object({ emplacementId: champEmplacement });

// ?aRanger=true ne garde que les boîtes sans emplacement : l'accueil de l'archiviste les compte.
const schemaListeBoites = schemaPagination.extend({
  aRanger: z
    .enum(['true', 'false'], { error: 'aRanger vaut true ou false.' })
    .default('false')
    .transform((valeur) => valeur === 'true'),
});

export function routeurSalle(pool: Pool): Router {
  const routeur = Router();

  // La personne connectée, si elle est archiviste.
  async function archiviste(req: Request, res: Response) {
    const moi = await lireUtilisateurConnecte(pool, req, res);
    exigerRole(moi, 'ARCHIVISTE');
    return moi;
  }

  routeur.post('/racks', async (req, res) => {
    const moi = await archiviste(req, res);
    const id = await creerRack(pool, moi.id, lireEntree(schemaRack, req.body));
    res.status(201).json({ id });
  });

  routeur.get('/racks', async (req, res) => {
    await archiviste(req, res);
    res.json(await listerRacks(pool, lireEntree(schemaPagination, req.query)));
  });

  routeur.get('/racks/:id', async (req, res) => {
    await archiviste(req, res);
    res.json(await lireUnRack(pool, lireEntree(schemaIdentifiant, req.params).id));
  });

  routeur.post('/boites', async (req, res) => {
    const moi = await archiviste(req, res);
    const id = await creerBoite(pool, moi.id, lireEntree(schemaBoite, req.body));
    res.status(201).json({ id });
  });

  routeur.get('/boites', async (req, res) => {
    await archiviste(req, res);
    res.json(await listerBoites(pool, lireEntree(schemaListeBoites, req.query)));
  });

  routeur.patch('/boites/:id/emplacement', async (req, res) => {
    const moi = await archiviste(req, res);
    const { id } = lireEntree(schemaIdentifiant, req.params);
    const { emplacementId } = lireEntree(schemaDeplacement, req.body);
    await deplacerBoite(pool, moi.id, id, emplacementId);
    res.status(204).end();
  });

  return routeur;
}
