# Image de l'API, construite depuis la racine du projet (docker compose s'en charge).

# 1. Compilation du TypeScript
FROM node:24-alpine@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c AS compilation
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY commun/package.json commun/
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci --workspace api
COPY commun/ commun/
COPY api/ api/
RUN npm run build --workspace api

# 2. Image finale : dépendances de production et JavaScript compilé seulement
FROM node:24-alpine@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY commun/package.json commun/
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci --workspace api --omit=dev && npm cache clean --force
COPY --from=compilation /app/api/dist api/dist
COPY api/migrations api/migrations
# Le dossier des PDF appartient à node : le volume monté dessus en hérite, l'API y écrit sans être root.
RUN mkdir -p api/fichiers && chown node:node api/fichiers
USER node
WORKDIR /app/api
EXPOSE 3000
# exec remplace le shell par node : node reçoit lui-même le SIGTERM de docker stop.
CMD ["sh", "-c", "node dist/migrer.js && exec node dist/serveur.js"]
