// Runs once when a Next.js server instance starts, before it serves requests (Next skips it during `next build`): the
// zone validates its env here, so a malformed PUBLIC_URL or AUTH_INTERNAL_URL fails at startup rather than on the first
// checkout.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { defaultedKeys, parseEnv } = await import("./lib/env");
  parseEnv(process.env);

  const defaulted = defaultedKeys(process.env).filter((key) => key !== "GIT_SHA");
  if (process.env.NODE_ENV === "production" && defaulted.length) {
    console.warn(`[checkout] ${defaulted.join(", ")} not set; using the local defaults (see .env.example).`);
  }
}
