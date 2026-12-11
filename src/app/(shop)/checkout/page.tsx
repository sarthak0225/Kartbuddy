import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { getStore } from "@/db/queries";
import { pickupSlots } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pickup checkout" };

export default async function CheckoutPage() {
  const store = await getStore();
  if (!store) notFound();

  return (
    <CheckoutForm
      slots={pickupSlots()}
      store={{
        name: store.name,
        addressLine: store.addressLine,
        locality: store.locality,
        city: store.city,
        pincode: store.pincode,
        phone: store.phone,
      }}
    />
  );
}
