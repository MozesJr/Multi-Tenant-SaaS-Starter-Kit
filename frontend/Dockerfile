# ─────────────────────────────────────────
# Stage 1: Development
# ─────────────────────────────────────────
FROM node:20-alpine AS development
WORKDIR /app
RUN npm install -g @quasar/cli
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 9000
CMD ["quasar", "dev"]

# ─────────────────────────────────────────
# Stage 2: Builder
# ─────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g @quasar/cli
COPY package*.json ./
RUN npm ci
COPY . .
RUN quasar build

# ─────────────────────────────────────────
# Stage 3: Production (Nginx)
# ─────────────────────────────────────────
FROM nginx:alpine AS production
COPY --from=builder /app/dist/spa /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
