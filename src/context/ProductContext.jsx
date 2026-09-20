import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_PRODUCTS } from '../data/mockProducts';

const ProductContext = createContext(null);

export function ProductProvider({ children }) {
  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem('cu_products_v5');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.some(p => p.id === 'cu-paper-10')) {
          return parsed;
        }
      } catch {
        /* ignore */
      }
    }
    return INITIAL_PRODUCTS;
  });

  useEffect(() => {
    localStorage.setItem('cu_products_v5', JSON.stringify(products));
  }, [products]);

  // Superuser Price Changing & Stock Updating Function
  const updateProductPrice = (productId, newPrice, newOriginalPrice = null, newStock = null) => {
    setProducts(prevProducts =>
      prevProducts.map(prod => {
        if (prod.id === productId) {
          const updated = {
            ...prod,
            price: Number(newPrice),
          };
          if (newOriginalPrice !== null && newOriginalPrice !== undefined && newOriginalPrice !== "") {
            updated.originalPrice = Number(newOriginalPrice);
          }
          if (newStock !== null && newStock !== undefined && newStock !== "") {
            updated.stock = Number(newStock);
          }
          return updated;
        }
        return prod;
      })
    );
  };

  const addProduct = (productData) => {
    const newProd = {
      ...productData,
      id: productData.id || `cu-prod-${Date.now()}`,
      rating: productData.rating || 5.0,
      reviewsCount: productData.reviewsCount || 1,
      aspectRatio: productData.aspectRatio || "4:3",
      badgeColor: productData.badgeColor || "emerald",
    };
    setProducts(prev => [newProd, ...prev]);
    return newProd;
  };

  const deleteProduct = (productId) => {
    setProducts(prev => prev.filter(p => p.id !== productId));
  };

  const resetProducts = () => {
    setProducts(INITIAL_PRODUCTS);
    localStorage.setItem('cu_products', JSON.stringify(INITIAL_PRODUCTS));
  };

  const getProductsByCategory = (categoryId) => {
    return products.filter(p => p.category === categoryId);
  };

  return (
    <ProductContext.Provider value={{
      products,
      updateProductPrice,
      addProduct,
      deleteProduct,
      resetProducts,
      getProductsByCategory
    }}>
      {children}
    </ProductContext.Provider>
  );
}

export function useProducts() {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return context;
}
