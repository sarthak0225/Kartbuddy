import type { CartItem } from "@/components/cart-provider";
import type { CatalogItem } from "@/db/queries";

export function toCartItem(item: CatalogItem): Omit<CartItem, "quantity"> {
  return {
    storeProductId: item.storeProductId,
    slug: item.slug,
    name: item.name,
    unitLabel: item.unitLabel,
    emoji: item.emoji,
    pricePaise: item.pricePaise,
    aisle: `${item.aisle} · Shelf ${item.shelf}`,
  };
}
