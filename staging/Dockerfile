# Build context is the repo root so the public feed JSON files are available to the importer.
FROM node:22-slim
WORKDIR /app
COPY . .
RUN cd staging && npm ci --omit=dev
ENV NODE_ENV=production
WORKDIR /app/staging
CMD ["node", "src/server.js"]
