FROM node:24.22.3-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@10.33.1 --activate
WORKDIR /opt/cyrus
COPY . .
RUN pnpm install --frozen-lockfile --ignore-scripts \
    && pnpm --filter cyrus-ai... build

FROM node:24.22.3-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl git python3 openssh-client jq tini \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/cyrus
COPY --from=build --chown=node:node /opt/cyrus /opt/cyrus
USER node
ENV HOME=/home/node CYRUS_HOME=/home/node/.cyrus
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "apps/cli/dist/src/app.js", "start"]
