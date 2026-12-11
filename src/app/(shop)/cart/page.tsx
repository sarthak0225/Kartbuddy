import { notFound } from "next/navigation";
import { CartView } from "@/components/cart-view";
import { getStore } from "@/db/queries";

export const dynamic = "force-dynamic";

export const metadata = { title: "Your pickup basket" };

export default async function CartPage() {
  const store = await getStore();
  if (!store) notFound();

  return (
    <CartView
      store={{
        name: store.name,
        addressLine: store.addressLine,
        locality: store.locality,
        city: store.city,
        pincode: store.pincode,
        phone: store.phone,
        opensAt: store.opensAt,
        closesAt: store.closesAt,
      }}
    />
  );
}
