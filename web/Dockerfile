# Image de l'écran, construite depuis la racine du projet (docker compose s'en charge).

# 1. Construction : Vite produit des fichiers statiques
FROM node:24-alpine AS construction
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY commun/package.json commun/
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci --workspace web
COPY commun/ commun/
COPY web/ web/
RUN npm run build --workspace web

# 2. Image finale : nginx sert l'écran et transmet /api à l'API, sans tourner en root
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=construction /app/web/dist /usr/share/nginx/html
EXPOSE 8080
