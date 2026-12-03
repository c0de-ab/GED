// Script qui crée le premier administrateur : npm run creer-admin -- --nom "…" --email "…".
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { lireConfig } from './config.js';
import { creerPool } from './donnees/connexion.js';
import { ErreurMetier } from './domaine/erreurs.js';
import { creerAdministrateur } from './services/comptes.js';

const schemaArguments = z.object({
  nom: z.string().trim().min(1, 'Le nom est obligatoire.'),
  // En minuscules : l'e-mail sert d'identifiant de connexion, sa casse ne doit pas compter.
  email: z.string().trim().toLowerCase().pipe(z.email("L'e-mail n'est pas valide.")),
});

const { values } = parseArgs({ options: { nom: { type: 'string' }, email: { type: 'string' } } });
const lecture = schemaArguments.safeParse(values);
if (!lecture.success) {
  console.error(z.prettifyError(lecture.error));
  process.exit(1);
}
const { nom, email } = lecture.data;

const pool = creerPool(lireConfig().urlBase);
try {
  const { id, motDePasseTemporaire } = await creerAdministrateur(pool, nom, email);
  console.log(`Administrateur n° ${String(id)} créé pour ${email}.`);
  console.log(`Mot de passe temporaire, affiché une seule fois : ${motDePasseTemporaire}`);
  console.log('Il devra être changé à la première connexion.');
} catch (erreur) {
  // Un refus métier, comme un e-mail déjà pris, se lit sans pile d'appels.
  if (!(erreur instanceof ErreurMetier)) throw erreur;
  console.error(erreur.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
