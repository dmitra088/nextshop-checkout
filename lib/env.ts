import { z } from "zod";

// The zone's runtime config (docs/contracts.md §3). Server-side env only, read at runtime, never NEXT_PUBLIC_*. web-kit
// reads PUBLIC_URL and AUTH_INTERNAL_URL itself; this schema exists so a malformed value stops the server at startup
// (instrumentation.ts) instead of surfacing later as a confusing auth or Server Action failure.

const LOCAL_DEFAULTS = {
  PUBLIC_URL: "http://localhost:3000",
  AUTH_INTERNAL_URL: "http://localhost:4000",
  GIT_SHA: "dev",
} as const;

/** An empty or whitespace-only variable counts as unset, so `PUBLIC_URL=` falls back like a missing one. */
const unsetIfBlank = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);

const httpUrl = z.url({ protocol: /^https?$/, hostname: z.regexes.hostname });

const envSchema = z.object({
  /** The gateway origin the browser sees: Caddy on :3000 locally, the CloudFront domain in production. */
  PUBLIC_URL: z.preprocess(unsetIfBlank, httpUrl.default(LOCAL_DEFAULTS.PUBLIC_URL)),
  /** auth-service on the internal network: http://auth-service:4000 in production. */
  AUTH_INTERNAL_URL: z.preprocess(unsetIfBlank, httpUrl.default(LOCAL_DEFAULTS.AUTH_INTERNAL_URL)),
  /** The deployed commit; the health route reports it and the deploy workflow asserts it. */
  GIT_SHA: z.preprocess(
    unsetIfBlank,
    z
      .string()
      .regex(/^[\w.-]{1,64}$/, "must be a commit SHA or a short tag")
      .default(LOCAL_DEFAULTS.GIT_SHA)
  ),
});

export type ZoneEnv = z.infer<typeof envSchema>;

export class InvalidEnvError extends Error {
  constructor(details: string) {
    super(`Invalid environment for the checkout zone:\n${details}`);
    this.name = "InvalidEnvError";
  }
}

/** Validates the zone's env. Unset values fall back to the local defaults; malformed ones throw InvalidEnvError. */
export function parseEnv(source: Record<string, string | undefined>): ZoneEnv {
  const result = envSchema.safeParse({
    PUBLIC_URL: source.PUBLIC_URL,
    AUTH_INTERNAL_URL: source.AUTH_INTERNAL_URL,
    GIT_SHA: source.GIT_SHA,
  });
  if (!result.success) throw new InvalidEnvError(z.prettifyError(result.error));
  return result.data;
}

/** Variables that fell back to a local default. In production that usually means a missing env file entry. */
export function defaultedKeys(source: Record<string, string | undefined>) {
  return (Object.keys(LOCAL_DEFAULTS) as (keyof typeof LOCAL_DEFAULTS)[]).filter(
    (key) => unsetIfBlank(source[key]) === undefined
  );
}
