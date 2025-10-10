# Backend Dockerfile for NoGira Core
FROM node:18-alpine AS build
WORKDIR /app

ENV NODE_ENV=production

# Install OpenSSL for Prisma
RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm ci
COPY . ./
RUN npm run build

FROM node:18-alpine AS production
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000
ENV JWT_SECRET=""
ENV CORS_ORIGIN=http://localhost:3003

# Install runtime deps including OpenSSL for Prisma
RUN apk add --no-cache dumb-init curl openssl

COPY package*.json ./
COPY prisma ./prisma
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist

EXPOSE ${PORT}

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:${PORT}/api/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/server.js"]

