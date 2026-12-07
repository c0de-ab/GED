// Point d'entrée : lit la configuration, ouvre la base et démarre le serveur HTTP.
import { creerApp } from './app.js';
import { lireConfig } from './config.js';
import { creerPool } from './donnees/connexion.js';

const config = lireConfig();
const pool = creerPool(config.urlBase);

const serveur = creerApp({
  pool,
  secretSession: config.secretSession,
  dossierPdf: config.dossierPdf,
}).listen(config.port, () => {
  console.log(`API prête sur le port ${String(config.port)}`);
});

// Docker arrête le conteneur par SIGTERM : on termine les requêtes en cours, puis on ferme la base.
process.on('SIGTERM', () => {
  serveur.close(() => {
    void pool.end();
  });
});
