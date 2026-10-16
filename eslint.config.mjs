import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Crossing zones must be a full page load, and next/link would soft-navigate (and prefetch) into another app.
      // ZoneLink renders next/link only for this zone's own paths.
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/link",
              message:
                "Use ZoneLink or ZoneNavLink from @dmitra088/nextshop-web-kit (ui/zone-link, ui/zone-nav-link): links into another zone must be full page loads.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);

export default eslintConfig;
