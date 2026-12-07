# GED des archives

Application de gestion des archives papier : elle relie chaque document scanné à son original, rangé dans une boîte à un emplacement précis de la salle, et trace chaque sortie.

## Lancer l'application

Prérequis : Docker.

```sh
cp .env.example .env    # puis remplir POSTGRES_PASSWORD et SESSION_SECRET
docker compose up --build
```

L'application s'ouvre sur <http://localhost:8080> (port réglable par `PORT_WEB` dans `.env`). nginx y sert l'écran et transmet `/api` à l'API, qui n'est pas exposée directement.

Créer le premier administrateur, une seule fois :

```sh
docker compose exec api node dist/creerAdmin.js --nom "Prénom Nom" --email "admin@exemple.test"
```

Le script affiche le mot de passe une seule fois : à ranger dans un gestionnaire de mots de passe.

## Mettre en service

- **HTTPS** : placer un terminateur TLS devant le conteneur `web`, et faire transmettre `X-Forwarded-Proto` par nginx (dans `web/nginx.conf`, `$http_x_forwarded_proto` à la place de `$scheme`). Sans cela, le cookie de session n'est pas marqué `Secure`.
- **Limite des tentatives** : elle compte par adresse IP vue par nginx. Si un relais réseau (Docker Desktop, répartiteur de charge) masque les adresses, tous les utilisateurs partagent le même quota.
- **Secrets** : l'API refuse de démarrer tant que `.env` garde une valeur `change-moi`.
- **Sauvegarde** : les PDF téléversés sont dans le volume Docker `fichiers-pdf`, hors de la base. Une sauvegarde complète copie la base et ce volume, au même moment.

## Développer

Prérequis : Node.js 24 et Docker.

```sh
npm install
docker compose up -d db     # la base seule
npm run migrer -w api       # applique les migrations
npm run dev -w api          # l'API, relancée à chaque modification
npm run dev -w web          # l'écran sur http://localhost:5173, /api transmis à l'API
npm run creer-admin -w api -- --nom "Prénom Nom" --email "admin@exemple.test"
```

## Vérifier

```sh
npm run lint        # ESLint et Prettier, zéro avertissement
npm run typecheck   # TypeScript strict
npm test            # API sur la base ged_test, écran avec un faux serveur
```

La CI lance ces trois commandes à chaque envoi.

## Garanties de la base

- Un e-mail ne sert qu'à un compte, sans tenir compte des majuscules.
- R10 : l'historique ne se modifie pas et ne se supprime pas ; un déclencheur PostgreSQL le refuse.

## Organisation

| Dossier               | Rôle                                                          |
| --------------------- | ------------------------------------------------------------- |
| `api/src/routes/`     | Lisent la requête, vérifient les droits, appellent un service |
| `api/src/services/`   | Une action, une transaction                                   |
| `api/src/domaine/`    | Règles métier, sans Express ni SQL                            |
| `api/src/donnees/`    | Tout le SQL, un fichier par table                             |
| `api/migrations/`     | Fichiers SQL numérotés, appliqués dans l'ordre                |
| `commun/`             | Types des réponses de l'API, lus par l'API et par l'écran     |
| `web/src/pages/`      | Une page par écran, construite avec les composants            |
| `web/src/composants/` | Composants du système de design, écrits une seule fois        |
| `web/src/styles.css`  | Thème : seules couleurs, tailles et espacements permis        |
