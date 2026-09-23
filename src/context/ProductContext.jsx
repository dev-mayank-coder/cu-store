import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_PRODUCTS } from '../data/mockProducts';
import { 
  fetchProductsFromSupabase, 
  updateProductInSupabase, 
  getSupabase, 
  isSupabaseConfigured 
} from '../utils/supabase';

const ProductContext = createContext(null);

export function ProductProvider({ children }) {
  // Shared products - Database is the single source of truth
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('cu_products_override');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return INITIAL_PRODUCTS.map(initial => {
            const found = parsed.find(p => p.id === initial.id);
            if (!found) return initial;
            return {
              ...initial,
              price: found.price !== undefined ? found.price : initial.price,
              originalPrice: found.originalPrice !== undefined ? found.originalPrice : initial.originalPrice,
              stock: found.stock !== undefined ? found.stock : initial.stock,
              image: initial.image // Canonical Cloudinary image asset
            };
          });
        }
      }
    } catch { /* ignore */ }
    return INITIAL_PRODUCTS;
  });
  const [isDbLoading, setIsDbLoading] = useState(true);

  // 1. Fetch live product price and stock from shared database on mount
  useEffect(() => {
    let isMounted = true;

    async function loadDatabaseProducts() {
      setIsDbLoading(true);
      try {
        const overrides = await fetchProductsFromSupabase();
        if (overrides && Object.keys(overrides).length > 0 && isMounted) {
          setProducts(prev => {
            const updated = prev.map(p => {
              const ov = overrides[p.id];
              const canonical = INITIAL_PRODUCTS.find(init => init.id === p.id);
              if (ov) {
                return {
                  ...p,
                  image: canonical ? canonical.image : p.image,
                  price: ov.price !== undefined ? ov.price : p.price,
                  originalPrice: ov.originalPrice !== undefined ? ov.originalPrice : p.originalPrice,
                  stock: ov.stock !== undefined ? ov.stock : p.stock
                };
              }
              return canonical ? { ...p, image: canonical.image } : p;
            });
            try {
              localStorage.setItem('cu_products_override', JSON.stringify(updated));
            } catch { /* ignore */ }
            return updated;
          });
        }
      } catch (err) {
        console.warn("Failed to load products from shared database:", err);
      } finally {
        if (isMounted) setIsDbLoading(false);
      }
    }

    loadDatabaseProducts();
    return () => { isMounted = false; };
  }, []);

  // 1b. Live polling every 3 seconds to sync product price updates from manager console
  useEffect(() => {
    const syncProducts = async () => {
      try {
        const overrides = await fetchProductsFromSupabase();
        if (overrides && Object.keys(overrides).length > 0) {
          setProducts(prev => {
            let changed = false;
            const updated = prev.map(p => {
              const ov = overrides[p.id];
              if (ov && (ov.price !== p.price || ov.stock !== p.stock || ov.originalPrice !== p.originalPrice)) {
                changed = true;
                return {
                  ...p,
                  price: ov.price !== undefined ? ov.price : p.price,
                  originalPrice: ov.originalPrice !== undefined ? ov.originalPrice : p.originalPrice,
                  stock: ov.stock !== undefined ? ov.stock : p.stock
                };
              }
              return p;
            });
            if (changed) {
              try {
                localStorage.setItem('cu_products_override', JSON.stringify(updated));
              } catch { /* ignore */ }
              return updated;
            }
            return prev;
          });
        }
      } catch { /* ignore */ }
    };

    const interval = setInterval(syncProducts, 3000);
    return () => clearInterval(interval);
  }, []);

  // 2. Realtime Supabase PostgreSQL listener: broadcast price/stock updates to all users instantly
  useEffect(() => {
    const client = getSupabase();
    if (!client || !isSupabaseConfigured()) return;

    const channel = client
      .channel('cu_products_realtime_stream')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, (payload) => {
        if (payload.new && payload.new.id >= 100) {
          const row = payload.new;
          let parsed = {};
          try { parsed = JSON.parse(row.status); } catch { parsed = {}; }
          const newPrice = parsed.price !== undefined ? Number(parsed.price) : Number(row.min_threshold);
          const newStock = row.current !== undefined ? Number(row.current) : parsed.stock;
          const newOrig = parsed.originalPrice;

          setProducts(prev => prev.map(prod => {
            if (prod.id === row.name) {
              return {
                ...prod,
                price: newPrice,
                ...(newOrig !== undefined ? { originalPrice: Number(newOrig) } : {}),
                ...(newStock !== undefined ? { stock: Number(newStock) } : {})
              };
            }
            return prod;
          }));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, (payload) => {
        if (payload.new && payload.new.id) {
          const p = payload.new;
          setProducts(prev => prev.map(prod => {
            if (prod.id === p.id) {
              return {
                ...prod,
                price: Number(p.price),
                ...(p.original_price != null ? { originalPrice: Number(p.original_price) } : {}),
                ...(p.stock != null ? { stock: Number(p.stock) } : {})
              };
            }
            return prod;
          }));
        }
      })
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, []);

  // Price & Stock Update Function with Database Persistence
  const updateProductPrice = async (productId, newPrice, newOriginalPrice = null, newStock = null) => {
    const numPrice = Number(newPrice);
    const numOrig = newOriginalPrice !== null && newOriginalPrice !== undefined && newOriginalPrice !== "" ? Number(newOriginalPrice) : null;
    const numStock = newStock !== null && newStock !== undefined && newStock !== "" ? Number(newStock) : null;

    // 1. Optimistic UI update
    setProducts(prevProducts =>
      prevProducts.map(prod => {
        if (prod.id === productId) {
          return {
            ...prod,
            price: numPrice,
            ...(numOrig !== null ? { originalPrice: numOrig } : {}),
            ...(numStock !== null ? { stock: numStock } : {})
          };
        }
        return prod;
      })
    );

    // 2. Persist to shared Supabase database
    const dbResult = await updateProductInSupabase(productId, {
      price: numPrice,
      originalPrice: numOrig,
      stock: numStock
    });

    return dbResult;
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
      isDbLoading,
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
