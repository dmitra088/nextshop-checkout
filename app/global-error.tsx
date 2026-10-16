"use client";

import ErrorContent from "@dmitra088/nextshop-web-kit/ui/error-content";
import RootDocument from "@dmitra088/nextshop-web-kit/ui/root-document";
import { fontVariables } from "./fonts";
import "./globals.css";

// Replaces the root layout when the root layout itself fails, so it brings its own document, styles, fonts and theme.
// Without it Next's built-in page would follow the OS color scheme instead of the chosen theme.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <RootDocument fontClassName={fontVariables}>
      <title>Something went wrong | NextShop</title>
      <ErrorContent retry={retry} />
    </RootDocument>
  );
}
