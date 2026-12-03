# GED des archives

Application de gestion des archives papier : elle relie chaque document scanné à son original, rangé dans une boîte à un emplacement précis de la salle, et trace chaque sortie.

## Lancer l'application

Prérequis : Docker.

```sh
cp .env.example .env    # puis remplir POSTGRES_PASSWORD et SESSION_SECRET
docker compose up --build
```

L'API répond sur <http://localhost:3000/api/health>.

Créer le premier administrateur, une seule fois :

```sh
docker compose exec api node dist/creerAdmin.js --nom "Prénom Nom" --email "admin@exemple.test"
```

Le script affiche le mot de passe une seule fois : à ranger dans un gestionnaire de mots de passe.

## Développer

Prérequis : Node.js 24 et Docker.

```sh
npm install
docker compose up -d db     # la base seule
npm run migrer -w api       # applique les migrations
npm run dev -w api          # l'API, relancée à chaque modification
npm run creer-admin -w api -- --nom "Prénom Nom" --email "admin@exemple.test"
```

## Vérifier

```sh
npm run lint        # ESLint et Prettier, zéro avertissement
npm run typecheck   # TypeScript strict
npm test            # tests sur la base ged_test
```

La CI lance ces trois commandes à chaque envoi.

## Garanties de la base

- Un e-mail ne sert qu'à un compte, sans tenir compte des majuscules.
- R10 : l'historique ne se modifie pas et ne se supprime pas ; un déclencheur PostgreSQL le refuse.

## Organisation

| Dossier             | Rôle                                                          |
| ------------------- | ------------------------------------------------------------- |
| `api/src/routes/`   | Lisent la requête, vérifient les droits, appellent un service |
| `api/src/services/` | Une action, une transaction                                   |
| `api/src/domaine/`  | Règles métier, sans Express ni SQL                            |
| `api/src/donnees/`  | Tout le SQL, un fichier par table                             |
| `api/migrations/`   | Fichiers SQL numérotés, appliqués dans l'ordre                |
