import NotFoundContent from "@dmitra088/nextshop-web-kit/ui/not-found-content";

// An unknown order — or someone else's — keeps the storefront chrome. Without this file the root not-found page renders
// inside it, bringing a second logo and theme toggle.
export default function OrderNotFound() {
  return <NotFoundContent />;
}
