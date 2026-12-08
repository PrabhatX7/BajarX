import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../api/client";
import type { Cart, Product } from "../types";
import { useAuth } from "./AuthContext";

const emptyCart: Cart = { items: [], subtotal: 0, itemCount: 0 };

interface ShopState {
  userId: number;
  cart: Cart;
  wishlistIds: number[];
}

interface ShopContextValue {
  ready: boolean;
  cart: Cart;
  wishlistIds: number[];
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  updateQuantity: (productId: number, quantity: number) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
  clearCart: () => void;
  toggleWishlist: (productId: number) => Promise<void>;
}

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState<ShopState | null>(null);

  // Load the cart and wishlist whenever a user logs in
  useEffect(() => {
    if (userId === undefined) return;
    let ignore = false;

    Promise.all([api<Cart>("/cart"), api<Product[]>("/wishlist")])
      .then(([cart, wishlist]) => {
        if (!ignore) setState({ userId, cart, wishlistIds: wishlist.map((p) => p.id) });
      })
      .catch(() => {
        if (!ignore) setState({ userId, cart: emptyCart, wishlistIds: [] });
      });

    return () => {
      ignore = true;
    };
  }, [userId]);

  // Only show data that belongs to the current user
  const current = userId !== undefined && state?.userId === userId ? state : null;
  const cart = current?.cart ?? emptyCart;
  const wishlistIds = current?.wishlistIds ?? [];

  const applyCart = (newCart: Cart) =>
    setState((prev) => (prev && prev.userId === userId ? { ...prev, cart: newCart } : prev));

  const addToCart = async (productId: number, quantity = 1) => {
    applyCart(
      await api<Cart>("/cart", {
        method: "POST",
        body: JSON.stringify({ productId, quantity }),
      })
    );
  };

  const updateQuantity = async (productId: number, quantity: number) => {
    applyCart(
      await api<Cart>(`/cart/${productId}`, {
        method: "PUT",
        body: JSON.stringify({ quantity }),
      })
    );
  };

  const removeFromCart = async (productId: number) => {
    applyCart(await api<Cart>(`/cart/${productId}`, { method: "DELETE" }));
  };

  const clearCart = () => applyCart(emptyCart);

  const toggleWishlist = async (productId: number) => {
    const inList = wishlistIds.includes(productId);
    if (inList) {
      await api(`/wishlist/${productId}`, { method: "DELETE" });
    } else {
      await api("/wishlist", { method: "POST", body: JSON.stringify({ productId }) });
    }
    setState((prev) =>
      prev && prev.userId === userId
        ? {
            ...prev,
            wishlistIds: inList
              ? prev.wishlistIds.filter((id) => id !== productId)
              : [...prev.wishlistIds, productId],
          }
        : prev
    );
  };

  return (
    <ShopContext.Provider
      value={{
        ready: current !== null,
        cart,
        wishlistIds,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useShop() {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error("useShop must be used inside ShopProvider");
  }
  return context;
}