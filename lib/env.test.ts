import { describe, expect, it } from "vitest";
import { defaultedKeys, InvalidEnvError, parseEnv } from "./env";

describe("parseEnv", () => {
  it("falls back to the local defaults for unset or blank values", () => {
    expect(parseEnv({})).toEqual({
      PUBLIC_URL: "http://localhost:3000",
      AUTH_INTERNAL_URL: "http://localhost:4000",
      GIT_SHA: "dev",
    });
    expect(parseEnv({ PUBLIC_URL: "", GIT_SHA: "  " }).PUBLIC_URL).toBe("http://localhost:3000");
  });

  it("accepts the production values", () => {
    const env = {
      PUBLIC_URL: "https://d1234abcd.cloudfront.net",
      AUTH_INTERNAL_URL: "http://auth-service:4000",
      GIT_SHA: "0123456789abcdef0123456789abcdef01234567",
    };
    expect(parseEnv(env)).toEqual(env);
  });

  it("rejects malformed URLs and SHAs", () => {
    expect(() => parseEnv({ PUBLIC_URL: "localhost:3000" })).toThrow(InvalidEnvError);
    expect(() => parseEnv({ AUTH_INTERNAL_URL: "ftp://auth-service" })).toThrow(/AUTH_INTERNAL_URL/);
    expect(() => parseEnv({ GIT_SHA: "not a sha" })).toThrow(/GIT_SHA/);
  });
});

describe("defaultedKeys", () => {
  it("lists the variables that fell back to a default", () => {
    expect(defaultedKeys({ PUBLIC_URL: "https://x.cloudfront.net", AUTH_INTERNAL_URL: " " })).toEqual([
      "AUTH_INTERNAL_URL",
      "GIT_SHA",
    ]);
  });
});
