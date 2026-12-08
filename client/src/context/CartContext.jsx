import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "../api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!token || !isAuthenticated) {
      setItems([]);
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest("/cart", { token });
      setItems(data);
    } catch (err) {
      console.error("Failed to fetch cart:", err);
    } finally {
      setLoading(false);
    }
  }, [token, isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  async function addToCart(productId, quantity = 1) {
    const updatedItem = await apiRequest("/cart", {
      method: "POST",
      token,
      body: { productId, quantity },
    });

    setItems((prev) => {
      const exists = prev.some((item) => item.id === updatedItem.id);
      if (exists) {
        return prev.map((item) =>
          item.id === updatedItem.id ? updatedItem : item
        );
      }
      return [...prev, updatedItem];
    });

    return updatedItem;
  }

  async function updateQuantity(itemId, quantity) {
    const updatedItem = await apiRequest(`/cart/${itemId}`, {
      method: "PATCH",
      token,
      body: { quantity },
    });

    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? updatedItem : item))
    );

    return updatedItem;
  }

  async function removeFromCart(itemId) {
    await apiRequest(`/cart/${itemId}`, {
      method: "DELETE",
      token,
    });

    setItems((prev) => prev.filter((item) => item.id !== itemId));
  }

  function clearCartState() {
    setItems([]);
  }

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.product?.price || 0) * item.quantity,
    0
  );

  const value = {
    items,
    loading,
    itemCount,
    subtotal,
    refreshCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCartState,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}