import { BasketDrawer } from "@/components/basket-drawer";
import { CartFeedback } from "@/components/cart-feedback";
import { MobileBasketBar } from "@/components/mobile-basket-bar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <MobileBasketBar />
      <CartFeedback />
      <BasketDrawer />
    </div>
  );
}
