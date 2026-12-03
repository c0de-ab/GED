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
