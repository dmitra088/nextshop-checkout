"use client";

import ErrorContent from "@dmitra088/nextshop-web-kit/ui/error-content";

// Errors anywhere below the root layout land here, so the root layout — and with it the chosen theme — stays in place.
// That includes auth-service being unreachable on a protected page: requireUser() fails closed rather than treating the
// shopper as signed out.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorContent retry={retry} />;
}
