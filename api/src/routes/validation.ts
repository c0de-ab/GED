// Vérifie une entrée (corps, paramètres, requête) avant d'appeler un service : sinon 400.
import { z } from 'zod';
import { erreurApi, ErreurHttp } from './erreurs.js';

// Messages de zod en français pour les champs qui n'en donnent pas un eux-mêmes.
z.config(z.locales.fr());

export function lireEntree<T>(schema: z.ZodType<T>, valeur: unknown): T {
  const resultat = schema.safeParse(valeur);
  if (resultat.success) return resultat.data;
  throw new ErreurHttp(
    400,
    resultat.error.issues.map((probleme) =>
      erreurApi('400', probleme.message, probleme.path.join('.')),
    ),
  );
}

// Toutes les listes sont paginées : 50 lignes au plus, pour que la réponse reste légère.
const LIMITE_MAXIMALE = 50;

export const schemaPagination = z.object({
  page: z.coerce
    .number({ error: 'La page doit être un nombre.' })
    .int('La page doit être un nombre entier.')
    .min(1, 'La page commence à 1.')
    .default(1),
  limite: z.coerce
    .number({ error: 'La limite doit être un nombre.' })
    .int('La limite doit être un nombre entier.')
    .min(1, 'La limite vaut au moins 1.')
    .max(LIMITE_MAXIMALE, `${String(LIMITE_MAXIMALE)} lignes au plus par page.`)
    .default(LIMITE_MAXIMALE),
});

// Identifiant dans l'adresse, par exemple /utilisateurs/12.
export const schemaIdentifiant = z.object({
  id: z.coerce
    .number({ error: "L'identifiant doit être un nombre." })
    .int("L'identifiant doit être un nombre entier.")
    .positive("L'identifiant doit être positif."),
});
