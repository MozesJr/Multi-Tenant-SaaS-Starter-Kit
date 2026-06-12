# ─────────────────────────────────────────
# Stage 1: Base
# ─────────────────────────────────────────
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl

# ─────────────────────────────────────────
# Stage 2: Dependencies
# ─────────────────────────────────────────
FROM base AS deps
COPY package*.json ./
RUN npm ci

# ─────────────────────────────────────────
# Stage 3: Development
# ─────────────────────────────────────────
FROM base AS development
COPY package*.json ./
RUN npm install
COPY . .
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "run", "start:dev"]

# ─────────────────────────────────────────
# Stage 4: Builder
# ─────────────────────────────────────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# ─────────────────────────────────────────
# Stage 5: Production
# ─────────────────────────────────────────
FROM base AS production
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY package*.json ./
RUN npm prune --production
EXPOSE 3000
CMD ["node", "dist/main.js"]
