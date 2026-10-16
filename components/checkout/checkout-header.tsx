import ThemeToggle from "@dmitra088/nextshop-web-kit/ui/theme-toggle";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import StepMeter from "./step-meter";

/**
 * Navigation removed: logo, step meter, and one way forward. The logo and each step's back link are the only exits; the
 * theme toggle changes how the page looks, not where it goes. Below sm the bands stack as in the design, 20px apart: the
 * logo (sharing its row with the toggle), the step meter (which wraps onto a second line on a phone), then "Secure
 * checkout". From sm up it's one 66px row on a three-column grid, so the meter stays centred on the page.
 */
export default function CheckoutHeader() {
  return (
    <header className="border-line-1 bg-card border-b">
      <div className="page flex flex-wrap items-center gap-5 py-4 sm:grid sm:h-[66px] sm:grid-cols-[1fr_auto_1fr] sm:py-0">
        <div className="flex basis-full items-center justify-between">
          {/* The storefront's home page: a full page load into the default zone. */}
          <ZoneLink href="/" className="text-[19px] font-bold tracking-[-0.02em]">
            NextShop
          </ZoneLink>
          <div className="sm:hidden">
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto">
          <StepMeter />
        </div>
        <div className="flex basis-full items-center gap-4 sm:justify-end">
          {/* Hidden from sm to md, where the row has no room for it beside the meter and the toggle. */}
          <span className="text-subtle text-[12.5px] whitespace-nowrap sm:hidden md:inline">Secure checkout</span>
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
