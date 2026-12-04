// Routes d'administration des comptes : liste, activation, rôles, désactivation, mot de passe.
import { Router } from 'express';
import type { Pool } from 'pg';
import { z } from 'zod';
import {
  ACTIONS_AVEC_ROLES,
  ACTIONS_SANS_ROLES,
  ROLES,
  STATUTS_COMPTE,
} from '../domaine/comptes.js';
import { listerComptes, modifierCompte } from '../services/comptes.js';
import { exigerRole, lireUtilisateurConnecte } from './session.js';
import { lireEntree, schemaIdentifiant, schemaPagination } from './validation.js';

const champRoles = z
  .array(z.enum(ROLES, { error: 'Rôle inconnu.' }), { error: 'Les rôles sont obligatoires.' })
  .min(1, 'Choisissez au moins un rôle.')
  // Un rôle coché deux fois n'en fait qu'un.
  .transform((roles) => [...new Set(roles)]);

// Les deux listes viennent du domaine : une nouvelle action y est acceptée sans retoucher ici.
const schemaModification = z.discriminatedUnion(
  'action',
  [
    z.object({ action: z.enum(ACTIONS_AVEC_ROLES), roles: champRoles }),
    z.object({ action: z.enum(ACTIONS_SANS_ROLES) }),
  ],
  { error: 'Action inconnue.' },
);

// Le filtre par statut sert par exemple à compter les comptes en attente.
const schemaListe = schemaPagination.extend({
  statut: z.enum(STATUTS_COMPTE, { error: 'Statut inconnu.' }).optional(),
});

export function routeurUtilisateurs(pool: Pool): Router {
  const routeur = Router();

  routeur.get('/utilisateurs', async (req, res) => {
    const moi = await lireUtilisateurConnecte(pool, req, res);
    exigerRole(moi, 'ADMIN');
    const { page, limite, statut } = lireEntree(schemaListe, req.query);
    res.json(await listerComptes(pool, moi.id, { page, limite, statut }));
  });

  routeur.patch('/utilisateurs/:id', async (req, res) => {
    const moi = await lireUtilisateurConnecte(pool, req, res);
    exigerRole(moi, 'ADMIN');
    const { id } = lireEntree(schemaIdentifiant, req.params);
    const reinitialisation = await modifierCompte(
      pool,
      moi.id,
      id,
      lireEntree(schemaModification, req.body),
    );
    // Seule la réinitialisation a quelque chose à dire : le mot de passe provisoire.
    if (reinitialisation === null) res.status(204).end();
    else res.json(reinitialisation);
  });

  return routeur;
}
