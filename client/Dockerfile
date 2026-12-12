# CampusHub client: static React build served by Nginx.
#
# The build context must be the repository root, not client/, because the
# client imports the shared API types from ../src/types/reservation.ts:
#   docker build -f client/Dockerfile -t campushub-frontend .

# ---- Stage 1: build the static bundle (client/dist) ----
FROM node:20-alpine AS build
WORKDIR /app/client

COPY client/package.json client/package-lock.json ./
RUN npm ci

COPY client/ ./
# Shared contract types, at the same relative path as in the repository.
COPY src/types /app/src/types
RUN npm run build

# ---- Stage 2: serve with Nginx ----
FROM nginx:alpine AS production
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
