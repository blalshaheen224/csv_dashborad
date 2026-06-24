import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useProductStore = create(
  persist(
    (set, get) => ({
      products: [],
      selectedRows: [],
      currentProduct: null,
      
      // إضافة منتج
      addProduct: (product) => {
        const newProduct = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          title: '',
          description: '',
          images: [],
          sku: '',
          price: '',
          quantity: 0,
          createdAt: new Date().toISOString(),
          ...product
        };
        
        set((state) => ({ 
          products: [...state.products, newProduct] 
        }));
        
        return newProduct;
      },

      // تحديث منتج
      updateProduct: (id, updates) => {
        set((state) => ({
          products: state.products.map(p => 
            p.id === id ? { ...p, ...updates } : p
          )
        }));
      },

      // حذف منتج
      deleteProduct: (id) => {
        set((state) => ({
          products: state.products.filter(p => p.id !== id),
          selectedRows: state.selectedRows.filter(rowId => rowId !== id),
          currentProduct: state.currentProduct?.id === id ? null : state.currentProduct
        }));
      },

      // حذف عدة منتجات
      deleteProducts: (ids) => {
        set((state) => ({
          products: state.products.filter(p => !ids.includes(p.id)),
          selectedRows: [],
          currentProduct: null
        }));
      },

      // تحديد صفوف
      setSelectedRows: (rows) => {
        set({ selectedRows: rows });
        
        if (rows.length === 1) {
          const product = get().products.find(p => p.id === rows[0]);
          set({ currentProduct: product });
        } else {
          set({ currentProduct: null });
        }
      },

      // تعيين المنتج الحالي
      setCurrentProduct: (product) => {
        set({ currentProduct: product });
      },

      // مسح الكل
      clearAll: () => {
        set({ products: [], selectedRows: [], currentProduct: null });
      },

      // توليد SKU فريد
      generateUniqueSKU: () => {
        const products = get().products;
        const existingSKUs = new Set(products.map(p => p.sku).filter(Boolean));
        
        let sku;
        do {
          const random = Math.random().toString(36).substring(2, 8).toUpperCase();
          sku = `PRD-${random}`;
        } while (existingSKUs.has(sku));
        
        return sku;
      },

      // الحصول على منتج
      getProduct: (id) => {
        return get().products.find(p => p.id === id);
      }
    }),
    {
      name: 'csv-dashboard-storage',
      partialize: (state) => ({ products: state.products })
    }
  )
);