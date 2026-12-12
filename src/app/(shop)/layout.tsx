import { BasketDrawer } from "@/components/basket-drawer";
import { CartFeedback } from "@/components/cart-feedback";
import { MobileBasketBar } from "@/components/mobile-basket-bar";
import { ShopBottomNav } from "@/components/shop-bottom-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="flex min-h-dvh flex-col overflow-x-clip">
        <SiteHeader />
        {/* Bottom space keeps the basket bar and nav from covering taps. */}
        <main className="flex-1 pb-[calc(8rem+env(safe-area-inset-bottom))] md:pb-0">
          {children}
        </main>
        <SiteFooter />
      </div>
      {/* Fixed overlays stay outside the clipped wrapper so mobile taps land. */}
      <ShopBottomNav />
      <MobileBasketBar />
      <CartFeedback />
      <BasketDrawer />
    </>
  );
}
