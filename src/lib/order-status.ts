import type { OrderStatus } from "@/db/schema";

export const orderStatusLabel: Record<OrderStatus, string> = {
  placed: "Placed",
  accepted: "Accepted",
  picking: "Picking",
  packed: "Packed",
  ready: "Ready",
  completed: "Picked up",
  cancelled: "Cancelled",
};

export const orderStatusStyles: Record<OrderStatus, string> = {
  placed: "bg-sky-50 text-sky-700 ring-sky-200",
  accepted: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  picking: "bg-amber-50 text-amber-800 ring-amber-200",
  packed: "bg-teal-50 text-teal-700 ring-teal-200",
  ready: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  completed: "bg-stone-100 text-stone-600 ring-stone-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

export const nextOrderStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  placed: "accepted",
  accepted: "picking",
  picking: "packed",
  packed: "ready",
  ready: "completed",
};

export const nextOrderActionLabel: Partial<Record<OrderStatus, string>> = {
  placed: "Accept order",
  accepted: "Start picking",
  picking: "Mark packed",
  packed: "Mark ready",
  ready: "Complete pickup",
};

export const pickupStatusSteps: OrderStatus[] = [
  "placed",
  "accepted",
  "picking",
  "packed",
  "ready",
  "completed",
];
