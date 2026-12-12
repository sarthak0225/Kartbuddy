"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type CartItem = {
  storeProductId: string;
  slug: string;
  name: string;
  unitLabel: string;
  emoji: string;
  pricePaise: number;
  quantity: number;
  aisle: string;
};

export type CartFeedback =
  | {
      id: string;
      kind: "added";
      item: CartItem;
      addedQuantity: number;
    }
  | { id: string; kind: "removed"; item: CartItem }
  | { id: string; kind: "limit"; name: string };

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  count: number;
  subtotalPaise: number;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (storeProductId: string, quantity: number) => void;
  remove: (storeProductId: string) => void;
  restore: (item: CartItem) => void;
  clear: () => void;
  feedback: CartFeedback | null;
  dismissFeedback: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
};

const STORAGE_KEY = "kartbuddy-cart-v1";
export const MAX_PER_ITEM = 20;
const MAX_LINES = 60;

const CartContext = createContext<CartContextValue | null>(null);

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.storeProductId === "string" &&
    typeof item.slug === "string" &&
    typeof item.name === "string" &&
    typeof item.unitLabel === "string" &&
    typeof item.emoji === "string" &&
    typeof item.pricePaise === "number" &&
    typeof item.quantity === "number" &&
    typeof item.aisle === "string"
  );
}

function feedbackId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(
            parsed
              .filter(isCartItem)
              .map((item) => ({
                ...item,
                quantity: Math.max(1, Math.min(MAX_PER_ITEM, item.quantity)),
              }))
              .slice(0, MAX_LINES),
          );
        }
      }
    } catch {
      // Ignore malformed local storage and start with an empty basket.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage can be unavailable in private mode; the cart still works.
    }
  }, [items, ready]);

  useEffect(() => {
    if (!ready) return;
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) return;
      try {
        const parsed: unknown = event.newValue ? JSON.parse(event.newValue) : [];
        if (Array.isArray(parsed)) {
          setItems(
            parsed
              .filter(isCartItem)
              .map((item) => ({
                ...item,
                quantity: Math.max(1, Math.min(MAX_PER_ITEM, item.quantity)),
              }))
              .slice(0, MAX_LINES),
          );
        }
      } catch {
        // Ignore malformed cross-tab payloads.
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [ready]);

  const add = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      const existing = items.find(
        (line) => line.storeProductId === item.storeProductId,
      );
      const before = existing?.quantity ?? 0;
      const target = Math.min(MAX_PER_ITEM, before + Math.max(1, quantity));
      const addedQuantity = target - before;

      if (addedQuantity <= 0) {
        setFeedback({ id: feedbackId(), kind: "limit", name: item.name });
        return;
      }

      setItems((previous) => {
        const current = previous.find(
          (line) => line.storeProductId === item.storeProductId,
        );
        if (current) {
          return previous.map((line) =>
            line.storeProductId === item.storeProductId
              ? {
                  ...line,
                  quantity: Math.min(
                    MAX_PER_ITEM,
                    line.quantity + addedQuantity,
                  ),
                }
              : line,
          );
        }
        return [
          ...previous,
          { ...item, quantity: Math.min(MAX_PER_ITEM, addedQuantity) },
        ];
      });

      setFeedback({
        id: feedbackId(),
        kind: "added",
        item: {
          ...item,
          quantity: target,
        },
        addedQuantity,
      });
    },
    [items],
  );

  const setQuantity = useCallback(
    (storeProductId: string, quantity: number) => {
      setItems((previous) =>
        previous.map((line) =>
          line.storeProductId === storeProductId
            ? {
                ...line,
                quantity: Math.max(
                  1,
                  Math.min(MAX_PER_ITEM, Math.floor(quantity) || 1),
                ),
              }
            : line,
        ),
      );
    },
    [],
  );

  const remove = useCallback(
    (storeProductId: string) => {
      const item = items.find((line) => line.storeProductId === storeProductId);
      setItems((previous) =>
        previous.filter((line) => line.storeProductId !== storeProductId),
      );
      if (item) {
        setFeedback({ id: feedbackId(), kind: "removed", item });
      }
    },
    [items],
  );

  const restore = useCallback((item: CartItem) => {
    setItems((previous) => {
      if (previous.some((line) => line.storeProductId === item.storeProductId)) {
        return previous;
      }
      return [...previous, item].slice(0, MAX_LINES);
    });
    setFeedback(null);
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const dismissFeedback = useCallback(() => setFeedback(null), []);
  const setDrawer = useCallback((open: boolean) => setDrawerOpen(open), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotalPaise = items.reduce(
      (sum, item) => sum + item.pricePaise * item.quantity,
      0,
    );
    return {
      items,
      ready,
      count: ready ? count : 0,
      subtotalPaise,
      add,
      setQuantity,
      remove,
      restore,
      clear,
      feedback,
      dismissFeedback,
      drawerOpen,
      setDrawerOpen: setDrawer,
    };
  }, [
    items,
    ready,
    add,
    setQuantity,
    remove,
    restore,
    clear,
    feedback,
    dismissFeedback,
    setDrawer,
    drawerOpen,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}
