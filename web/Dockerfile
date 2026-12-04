# Image de l'écran, construite depuis la racine du projet (docker compose s'en charge).

# 1. Construction : Vite produit des fichiers statiques
FROM node:25-alpine@sha256:bdf2cca6fe3dabd014ea60163eca3f0f7015fbd5c7ee1b0e9ccb4ced6eb02ef4 AS construction
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY commun/package.json commun/
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci --workspace web
COPY commun/ commun/
# Le domaine de l'API, pur TypeScript, fournit les valeurs de règles lues par l'écran.
COPY api/src/domaine/ api/src/domaine/
COPY web/ web/
RUN npm run build --workspace web

# 2. Image finale : nginx sert l'écran et transmet /api à l'API, sans tourner en root
FROM nginxinc/nginx-unprivileged:stable-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=construction /app/web/dist /usr/share/nginx/html
EXPOSE 8080
