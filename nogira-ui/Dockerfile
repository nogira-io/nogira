# Frontend Dockerfile for NoGira UI
FROM node:20-alpine AS build

WORKDIR /app

# Use development mode in build stage so devDependencies are installed (vite, rollup, typescript)
ENV NODE_ENV=development
ENV GENERATE_SOURCEMAP=false
ENV CI=true

# Minimal system deps for cross-platform compatibility (optional)
RUN apk add --no-cache git ca-certificates

# Use buildx-provided TARGETARCH to map to npm arch flag
ARG TARGETARCH
ENV TARGETARCH=${TARGETARCH}

COPY package*.json ./
RUN ARCH_FLAG="$( [ "$TARGETARCH" = "amd64" ] && echo x64 || echo arm64 )" \
    && echo "Installing deps for arch=$ARCH_FLAG" \
    && npm ci --platform=linux --arch=$ARCH_FLAG

COPY . ./
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app

ENV PORT=3000
RUN npm install -g serve && apk add --no-cache curl dumb-init gettext

COPY --from=build /app/dist ./dist
COPY docker-entrypoint.d/30-inject-env-vars.sh /docker-entrypoint.d/30-inject-env-vars.sh
RUN chmod +x /docker-entrypoint.d/30-inject-env-vars.sh

EXPOSE ${PORT}

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:${PORT}/ || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["sh", "-c", "/docker-entrypoint.d/30-inject-env-vars.sh && serve -s dist -l ${PORT}"]

