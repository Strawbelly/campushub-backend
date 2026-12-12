# CampusHub API: multi-stage production image.
# Build:  docker build -t campushub-backend .

# ---- Stage 1: compile TypeScript to plain JavaScript (dist/) ----
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
# Dev dependencies (typescript, @types/*) are needed to compile. Install
# scripts are skipped: mongodb-memory-server's would download a MongoDB binary
# that only the Jest suite uses.
RUN npm ci --ignore-scripts

COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npx tsc -p tsconfig.build.json

# ---- Stage 2: minimal production runtime ----
FROM node:20-alpine AS production
ENV NODE_ENV=production
ENV PORT=5000
WORKDIR /app

COPY package.json package-lock.json ./
# Production dependencies only. `--omit=dev` is the current npm spelling of
# the deprecated `--only=production`.
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist

# Run as the unprivileged user that ships with the official Node image.
USER node
EXPOSE 5000

# MONGODB_URI and JWT_SECRET are required at startup and must be supplied at
# run time (see docker-compose.yml); no secrets are baked into the image.
CMD ["node", "dist/app.js"]
