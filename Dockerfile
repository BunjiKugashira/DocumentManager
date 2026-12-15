FROM node:24.15.0-bookworm-slim AS common

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

FROM common AS dependencies

COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS develop

ENV NODE_ENV=development
COPY . .
RUN npm run prisma:generate

EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]

FROM dependencies AS build

ENV NODE_ENV=production
COPY . .
RUN npm run build

FROM common AS production

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0

COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/translations ./translations

EXPOSE 3000
CMD ["node", "server.js"]
