// Routes des documents : enregistrer (archiviste), chercher et lire (connecté), ouvrir le PDF (R9).
import { Router, type Request, type RequestHandler, type Response } from 'express';
import multer from 'multer';
import type { Pool } from 'pg';
import { z } from 'zod';
import {
  ROLES_LECTEURS_DOCUMENTS,
  TAILLE_MAXIMALE_PDF,
  TYPES_DOCUMENT,
} from '../domaine/documents.js';
import {
  chercherDocuments,
  enregistrerDocument,
  lireUnDocument,
  proposerClients,
  trouverLePdf,
} from '../services/documents.js';
import { erreurApi, ErreurHttp } from './erreurs.js';
import { exigerRole, lireUtilisateurConnecte } from './session.js';
import { lireEntree, schemaIdentifiant, schemaPagination } from './validation.js';

const champTexte = (nom: string, maximum: number) =>
  z
    .string({ error: `${nom} est obligatoire.` })
    .trim()
    .min(1, `${nom} est obligatoire.`)
    .max(maximum, `${nom} fait au plus ${String(maximum)} caractères.`);

const champType = z.enum(TYPES_DOCUMENT, { error: 'Type de document inconnu.' });

// Un formulaire avec fichier envoie tout en texte : les nombres et les oui-non sont convertis ici.
const champOuiNon = z.enum(['true', 'false']).transform((valeur) => valeur === 'true');

const schemaFiche = z.object({
  titre: champTexte('Le titre', 200),
  type: champType,
  dateDocument: z.iso.date({ error: 'La date est au format AAAA-MM-JJ.' }),
  client: champTexte('Le client', 120),
  confidentiel: champOuiNon.default(false),
  boiteId: z.coerce
    .number({ error: 'La boîte est obligatoire.' })
    .int('La boîte est obligatoire.')
    .positive('La boîte est obligatoire.'),
});

const schemaRecherche = schemaPagination.extend({
  recherche: z.string().trim().min(1).max(100).optional(),
  type: champType.optional(),
  client: z.string().trim().min(1).max(120).optional(),
  annee: z.coerce.number().int().min(1900).max(2100).optional(),
  boite: z.coerce.number().int().positive().optional(),
  confidentiel: champOuiNon.optional(),
});

const schemaSuggestions = z.object({ debut: z.string().trim().min(1).max(120) });

// En mémoire, borné : un seul fichier, 10 Mo au plus, et des champs courts (le plus long, le
// titre, fait 200 caractères). Les octets sont vérifiés par le service avant d'être écrits.
const recevoirLePdf = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAILLE_MAXIMALE_PDF, files: 1, fields: 10, fieldSize: 4 * 1024 },
}).single('pdf');

// Le fichier reste en mémoire : toute erreur à cette étape vient donc de la requête elle-même
// (trop gros, plusieurs fichiers, corps coupé ou mal formé), jamais du serveur.
const recevoirUnPdf: RequestHandler = (req, res, next) => {
  recevoirLePdf(req, res, (erreur: unknown) => {
    if (erreur === undefined) {
      next();
      return;
    }
    next(
      erreur instanceof multer.MulterError && erreur.code === 'LIMIT_FILE_SIZE'
        ? new ErreurHttp(413, [erreurApi('413', 'Le PDF fait au plus 10 Mo.', 'pdf')])
        : new ErreurHttp(400, [
            erreurApi('400', 'Envoi incomplet : joignez un seul PDF, dans le champ pdf.', 'pdf'),
          ]),
    );
  });
};

// Un nom de fichier lisible pour le téléchargement, sans caractère qui casserait l'en-tête.
function nomTelecharge(titre: string): string {
  return `${titre.replace(/[^\p{L}\p{N} ._-]+/gu, '').trim() || 'document'}.pdf`;
}

export function routeurDocuments(pool: Pool, dossierPdf: string): Router {
  const routeur = Router();

  // La personne connectée, si son rôle lui permet de consulter les documents.
  async function lecteur(req: Request, res: Response) {
    const moi = await lireUtilisateurConnecte(pool, req, res);
    exigerRole(moi, ...ROLES_LECTEURS_DOCUMENTS);
    return moi;
  }

  // Avant de recevoir le fichier : une personne sans droit ne fait rien charger en mémoire.
  const reserveAuxArchivistes: RequestHandler = async (req, res, next) => {
    exigerRole(await lireUtilisateurConnecte(pool, req, res), 'ARCHIVISTE');
    next();
  };

  routeur.post('/documents', reserveAuxArchivistes, recevoirUnPdf, async (req, res) => {
    const moi = await lireUtilisateurConnecte(pool, req, res);
    const fiche = lireEntree(schemaFiche, req.body);
    if (req.file === undefined) {
      throw new ErreurHttp(400, [erreurApi('400', 'Le PDF est obligatoire.', 'pdf')]);
    }
    const id = await enregistrerDocument(
      pool,
      { acteurId: moi.id, dossierPdf },
      fiche,
      req.file.buffer,
    );
    res.status(201).json({ id });
  });

  routeur.get('/documents', async (req, res) => {
    await lecteur(req, res);
    const { page, limite, recherche, type, client, annee, boite, confidentiel } = lireEntree(
      schemaRecherche,
      req.query,
    );
    res.json(
      await chercherDocuments(
        pool,
        { recherche, type, client, annee, boiteId: boite, confidentiel },
        { page, limite },
      ),
    );
  });

  // Avant /documents/:id, sinon « clients » serait lu comme un identifiant.
  routeur.get('/documents/clients', async (req, res) => {
    await lecteur(req, res);
    res.json(await proposerClients(pool, lireEntree(schemaSuggestions, req.query).debut));
  });

  routeur.get('/documents/:id', async (req, res) => {
    const moi = await lecteur(req, res);
    res.json(await lireUnDocument(pool, lireEntree(schemaIdentifiant, req.params).id, moi.roles));
  });

  routeur.get('/documents/:id/pdf', async (req, res) => {
    const moi = await lecteur(req, res);
    const { fichierPdf, titre } = await trouverLePdf(
      pool,
      lireEntree(schemaIdentifiant, req.params).id,
      moi.roles,
    );
    // root : le fichier est cherché dans ce dossier seulement, jamais ailleurs sur le serveur.
    res.sendFile(fichierPdf, {
      root: dossierPdf,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(nomTelecharge(titre))}`,
        // Un PDF confidentiel ne reste dans aucun cache partagé.
        'Cache-Control': 'private, no-store',
      },
    });
  });

  return routeur;
}
