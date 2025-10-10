FROM node:20-alpine AS build
WORKDIR /app

# Use development mode in build stage so devDependencies are installed (vite, rollup, typescript)
ENV NODE_ENV=development
ENV GENERATE_SOURCEMAP=false
ENV CI=true

# Minimal system deps for cross-platform compatibility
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
ENV PORT=4500
RUN apk add --no-cache dumb-init curl
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server.js ./server.js
EXPOSE ${PORT}
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:${PORT}/health || exit 1
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]

