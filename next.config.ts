import { withZone } from "@dmitra088/nextshop-web-kit/next-config";

// assetPrefix /checkout-static, standalone output, deploymentId checkout-<GIT_SHA>, Server Actions allowed from
// PUBLIC_URL, unoptimized images (next/image's /_next/image would be routed to the storefront). See web-kit.
export default withZone("checkout");
