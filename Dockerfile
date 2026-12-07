FROM node:24.22.1-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci
COPY . .
ARG VITE_ENTRA_TENANT_ID
ARG VITE_ENTRA_SPA_CLIENT_ID
ARG VITE_ENTRA_API_SCOPE
RUN npm run db:generate && npm run build
RUN npm prune --omit=dev

FROM node:24.22.1-bookworm-slim AS api
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/apps/api/dist/src ./apps/api/dist/src
# Bootstrap uses deployment credentials and is deliberately excluded from API runtime.
RUN rm -f apps/api/dist/src/bootstrap*.js apps/api/dist/src/bootstrap*.js.map
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/src/main.js"]

FROM nginxinc/nginx-unprivileged:1.28-alpine AS web
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
