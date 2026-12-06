# nextshop-checkout

[![CI](https://github.com/dmitra088/nextshop-checkout/actions/workflows/ci.yml/badge.svg)](https://github.com/dmitra088/nextshop-checkout/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> Part of **[NextShop](https://github.com/dmitra088/nextshop-infra)**: Next.js 16 multi-zone microfrontends with Express 5 + PostgreSQL
> services. [Live demo](https://140-245-254-0.sslip.io) · [Architecture](https://github.com/dmitra088/nextshop-infra/blob/main/docs/architecture.md) ·
> [All eleven repos](https://github.com/dmitra088/nextshop-infra#repos)

The **checkout zone** of NextShop: a Next.js 16 app (one of four Multi-Zones behind one origin) that serves the cart,
the three checkout steps and the order confirmation. It's ported from the original monolith's `app/(checkout)` route
group and `components/checkout/*`, then aligned with the v2 design (`design/Ecommerce Prototype v2.dc.html` in
nextshop-infra). Shared chrome, the mock catalog, the cookie-backed demo stores and the auth helpers come from
[`@dmitra088/nextshop-web-kit`](https://github.com/dmitra088/nextshop-web-kit).

## Install

`@dmitra088/nextshop-web-kit` comes from GitHub Packages, which needs a token even for your own private packages.
`.npmrc` reads it from `NODE_AUTH_TOKEN`, and the GitHub CLI's token works (it has `read:packages`):

```powershell
# PowerShell (the variable lasts for this terminal only)
$env:NODE_AUTH_TOKEN = gh auth token
npm ci
```

```sh
# Git Bash, macOS, Linux
NODE_AUTH_TOKEN=$(gh auth token) npm ci
```

Without it npm stops with `E401 Unauthorized … nextshop-web-kit`. If a failed install leaves a half-written
`node_modules` that Windows won't let npm remove (`EPERM`), close editors using the folder, delete `node_modules` and
run the install again.

On its own this repo runs only the checkout zone, at http://localhost:3101. To run the whole site, clone
[nextshop-infra](https://github.com/dmitra088/nextshop-infra), the workspace root: `npm run clone` there fetches every
repo into place, then `npm install` (with the same token) and `npm run dev` serve it at http://localhost:3000.

## Routes

| Path | What | Access |
|---|---|---|
| `/cart` | Cart: quantity stepper, Save for later, Remove, summary; empty state with department tiles | Public |
| `/checkout` | No UI: resumes at the first incomplete step (or `/cart` when the cart is empty) | Signed in |
| `/checkout/shipping` | Delivery address | Signed in |
| `/checkout/payment` | Card, UPI or net banking (payments are simulated) | Signed in |
| `/checkout/review` | Review and place the order | Signed in |
| `/order/[orderId]` | Order confirmation; only the signed-in shopper's own orders (plus the sample history) | Signed in |
| `/checkout-static/*` | This zone's assets (`assetPrefix`) and its health route `/checkout-static/healthz` | Public |

Everything else belongs to another app. On its own port the zone answers those paths with a plain 404,
`Not served by the checkout zone.`; through the gateway they never reach it. Prefixes match by path segment, so
`/cartoon` is the storefront's.

## How it works

- **Zone wiring** comes from web-kit: `next.config.ts` is `withZone("checkout")` (assetPrefix `/checkout-static`,
  `output: "standalone"`, `deploymentId` `checkout-<GIT_SHA>`, Server Actions allowed from `PUBLIC_URL`) and `proxy.ts`
  wraps `createZoneProxy("checkout")` with a literal `config.matcher`.
- **Auth.** The proxy only checks that a Better Auth session cookie exists and sends signed-out visitors on `/checkout/**`
  and `/order/**` to `/login?next=…` (the storefront's sign-in page). The real guard is `requireUser()` at the top of
  every protected page and in every protected Server Action. If auth-service can't be reached, protected pages fail
  closed (error page), while `/cart` renders signed out.
- **Server Actions** (`lib/actions.ts`): `updateCartLine` and `saveForLater` (public, cart and wishlist cookies);
  `saveShipping`, `savePayment` and `placeOrder` (signed in). `placeOrder` builds the order with the session's email,
  stores it with `savePlacedOrder`, clears the cart and checkout cookies and redirects to `/order/<id>`. Form input is
  parsed in `lib/checkout-form.ts` (unit-tested); card details are checked for shape and discarded, keeping only the
  method and the last four digits.
- **Demo state.** Cart, wishlist, checkout progress and placed orders are JSON cookies shared by every zone on the one
  origin (web-kit `server/*`). Phase 2 replaces them with the catalog and order services.
- **Links.** Pages link with web-kit's `ZoneLink`, which soft-navigates within this zone and does a full page load into
  any other. ESLint bans importing `next/link` directly. Redirects into another zone (sign-in) are plain relative
  `redirect()`s.
- **Chrome.** `/cart` and `/order/*` use the storefront shell (the cart with the mini footer); `/checkout/*` uses the
  stripped checkout header with the step meter and the mini footer.

## Environment

Server-side only, read at runtime (never `NEXT_PUBLIC_*`), validated with zod at startup (`instrumentation.ts`,
`lib/env.ts`). Unset values fall back to the local defaults.

| Variable | Local | Production |
|---|---|---|
| `PUBLIC_URL` | `http://localhost:3000` | `https://140-245-254-0.sslip.io` (the VM; `https://dXXXX.cloudfront.net` on AWS) |
| `AUTH_INTERNAL_URL` | `http://localhost:4000` | `http://auth-service:4000` |
| `GIT_SHA` | `dev` | the commit (Docker build arg) |

Copy `.env.example` to `.env.local` for local runs.

## Local development

Run it from the nextshop-infra workspace, which links web-kit from `packages/web-kit` and puts the gateway on
http://localhost:3000. Always browse through the gateway; on its own port the zone refuses every page it doesn't own.

```sh
npm run dev -w zones/checkout         # next dev on :3101 (the root `npm run dev` starts everything)
npm run lint -w zones/checkout
npm run typecheck -w zones/checkout
npm run test -w zones/checkout        # vitest: form parsing, env validation
npm run build -w zones/checkout       # next build (standalone)
```

Health: http://localhost:3101/checkout-static/healthz → `{"ok":true,"service":"checkout","sha":"dev"}`.


## Docker and deploy

```sh
docker build --secret id=npm_token,env=NODE_AUTH_TOKEN --build-arg GIT_SHA=$(git rev-parse HEAD) -t nextshop/checkout .
docker run --rm -p 3101:3000 -e PUBLIC_URL=http://localhost:3000 -e AUTH_INTERNAL_URL=http://host.docker.internal:4000 nextshop/checkout
```

The image is multi-stage on `node:24-alpine`, runs the standalone `server.js` as uid 1001 on port 3000 and health-checks
`/checkout-static/healthz` with Node's `fetch`.

- `.github/workflows/ci.yml`: lint, typecheck, test and build on pull requests.
- `.github/workflows/deploy.yml`: on push to `main`, when the repository variable `DEPLOY_ENABLED` is `true`, calls
  nextshop-infra's `deploy-app.yml` (app `checkout`, health path `/checkout-static/healthz`). Today that workflow
  deploys to the Oracle VM: it builds a linux/amd64 image, streams it over SSH and asserts the deployed SHA at the VM's
  public URL. On AWS it builds arm64, pushes to ECR, rolls out with SSM and asserts the SHA through CloudFront.
- `.github/dependabot.yml`: monthly grouped updates for npm and GitHub Actions.

## Layout

```
app/
  cart/                     layout (storefront shell, mini footer) + page
  checkout/                 layout (checkout header), resume page, load-step.ts, shipping/, payment/, review/
  order/                    layout (storefront shell), not-found, [orderId]/page
  checkout-static/healthz/  health route
  layout.tsx, error.tsx, global-error.tsx, not-found.tsx, fonts.ts, globals.css
components/
  cart/save-for-later.tsx   Save for later button and its toast
  checkout/                 checkout-header, step-meter
lib/
  actions.ts                Server Actions
  checkout-form.ts          form parsing and copy (+ tests)
  env.ts                    env schema (+ tests)
instrumentation.ts          validates the env when the server starts
proxy.ts                    zone proxy + matcher
```

## License

[MIT](LICENSE) © 2026 Debjoy Mitra
