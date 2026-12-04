# Image de l'API, construite depuis la racine du projet (docker compose s'en charge).

# 1. Compilation du TypeScript
FROM node:25-alpine@sha256:bdf2cca6fe3dabd014ea60163eca3f0f7015fbd5c7ee1b0e9ccb4ced6eb02ef4 AS compilation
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
FROM node:25-alpine@sha256:bdf2cca6fe3dabd014ea60163eca3f0f7015fbd5c7ee1b0e9ccb4ced6eb02ef4
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY commun/package.json commun/
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci --workspace api --omit=dev && npm cache clean --force
COPY --from=compilation /app/api/dist api/dist
COPY api/migrations api/migrations
USER node
WORKDIR /app/api
EXPOSE 3000
# exec remplace le shell par node : node reçoit lui-même le SIGTERM de docker stop.
CMD ["sh", "-c", "node dist/migrer.js && exec node dist/serveur.js"]
