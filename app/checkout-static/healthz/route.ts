// GET /checkout-static/healthz: the zone's health route (docs/contracts.md §2). The gateway routes it here with the rest
// of /checkout-static, the proxy matcher skips it, and the Docker HEALTHCHECK and the deploy workflow poll it. The
// workflow asserts `sha` equals the commit it just deployed.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { ok: true, service: "checkout", sha: process.env.GIT_SHA || "dev" },
    { headers: { "cache-control": "no-store" } }
  );
}
