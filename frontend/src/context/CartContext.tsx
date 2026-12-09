import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { CartSummary } from '../types';
import { useAuth } from './AuthContext';

const EMPTY_CART: CartSummary = {
  items: [],
  summary: {
    itemCount: 0,
    subtotal: 0,
    discountTotal: 0,
    shippingFee: 0,
    freeShippingThreshold: 100,
    total: 0,
    hasStockIssues: false,
  },
};

interface CartContextValue {
  cart: CartSummary;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  updateQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  removeItem: (cartItemId: number) => Promise<void>;
  clearLocalCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: CartSummary }>('/cart');
      setCart(res.data.data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(async (productId: number, quantity = 1) => {
    const res = await api.post<{ success: boolean; data: CartSummary }>('/cart', {
      product_id: productId,
      quantity,
    });
    setCart(res.data.data);
  }, []);

  const updateQuantity = useCallback(async (cartItemId: number, quantity: number) => {
    const res = await api.put<{ success: boolean; data: CartSummary }>(`/cart/${cartItemId}`, {
      quantity,
    });
    setCart(res.data.data);
  }, []);

  const removeItem = useCallback(async (cartItemId: number) => {
    const res = await api.delete<{ success: boolean; data: CartSummary }>(`/cart/${cartItemId}`);
    setCart(res.data.data);
  }, []);

  const clearLocalCart = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
