FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/agri-core/package.json packages/agri-core/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

RUN npm ci

COPY reference-data ./reference-data
COPY packages/agri-core ./packages/agri-core
COPY apps/api ./apps/api

RUN npm run build --workspace=@mitti-mitra/agri-core && npm run build --workspace=@mitti-mitra/api

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4000

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/reference-data ./reference-data
COPY --from=builder /app/packages/agri-core ./packages/agri-core
COPY --from=builder /app/apps/api ./apps/api

USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/health || exit 1

CMD ["node", "apps/api/dist/server.js"]
