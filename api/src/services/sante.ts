// État de l'application pour la route de santé : l'API répond-elle, et sa base aussi ?
import type { Pool } from 'pg';
import { verifierBase } from '../donnees/connexion.js';

export async function baseRepond(pool: Pool): Promise<boolean> {
  try {
    await verifierBase(pool);
    return true;
  } catch (erreur) {
    // La cause va dans le journal ; la réponse dit seulement que la base ne répond pas.
    console.error(erreur);
    return false;
  }
}
