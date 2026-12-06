# syntax=docker/dockerfile:1

# NextShop checkout zone: /cart, /checkout/*, /order/* and its assets under /checkout-static.
# Build: docker build --secret id=npm_token,env=NODE_AUTH_TOKEN --build-arg GIT_SHA=$(git rev-parse HEAD) .
# The npm token (read:packages, for @dmitra088/nextshop-web-kit) is a BuildKit secret, never a build arg. The deploy
# workflow (nextshop-infra's deploy-app.yml) builds it for the target: linux/amd64 on the Oracle VM, arm64 on AWS.

FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=secret,id=npm_token,env=NODE_AUTH_TOKEN npm ci

FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Static files would live under public/checkout-static/; there are none yet, but the runtime stage copies public/.
RUN mkdir -p public
# withZone() bakes the SHA into deploymentId (checkout-<sha>), so it has to be set before next build.
ARG GIT_SHA=dev
ENV GIT_SHA=${GIT_SHA}
RUN npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
# Outside the workspace (a plain clone, CI, this build) the standalone server sits at the root of .next/standalone.
COPY --from=build --chown=1001:1001 /app/.next/standalone ./
COPY --from=build --chown=1001:1001 /app/.next/static ./.next/static
COPY --from=build --chown=1001:1001 /app/public ./public
USER 1001
EXPOSE 3000
# No curl in the image: Node's fetch does the check, against the zone's own health route.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/checkout-static/healthz',{signal:AbortSignal.timeout(4000)}).then((r)=>process.exit(r.ok?0:1),()=>process.exit(1))"]
# Last, so a new SHA only changes the final layer. The health route reports it and the deploy workflow asserts it.
ARG GIT_SHA=dev
ENV GIT_SHA=${GIT_SHA}
CMD ["node", "server.js"]
