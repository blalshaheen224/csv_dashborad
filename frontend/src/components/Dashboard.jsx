// frontend/src/components/Dashboard.jsx
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Sparkles, Loader2, Plus, Edit3, Trash2, Download, Image as ImageIcon } from 'lucide-react';
import { useProductStore } from '../store/productStore';
import { exportService, aiService } from '../services/api';
import ProductTable from './ProductTable';
import ImageUploader from './ImageUploader';

export default function Dashboard() {
  const { 
    products, 
    currentProduct,
    addProduct, 
    updateProduct, 
    deleteProduct,
    deleteProducts,
    selectedRows,
    setSelectedRows,
    generateUniqueSKU
  } = useProductStore();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    images: [],
    sku: '',
    price: '',
    quantity: ''
  });

  const [aiLoading, setAiLoading] = useState(false);
  const [aiProgress, setAiProgress] = useState({ current: 0, total: 0 });

  useEffect(() => {
    if (currentProduct) {
      setFormData({
        title: currentProduct.title || '',
        description: currentProduct.description || '',
        images: currentProduct.images || [],
        sku: currentProduct.sku || '',
        price: currentProduct.price || '',
        quantity: currentProduct.quantity || ''
      });
    } else {
      setFormData({
        title: '',
        description: '',
        images: [],
        sku: '',
        price: '',
        quantity: ''
      });
    }
  }, [currentProduct]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAdd = () => {
    if (!formData.title.trim()) {
      toast.error('Title is required');
      return;
    }

    addProduct(formData);
    toast.success('Product added!');
    
    setFormData({
      title: '',
      description: '',
      images: [],
      sku: '',
      price: '',
      quantity: ''
    });
  };

  const handleUpdate = () => {
    if (!currentProduct) {
      toast.error('Select a product first');
      return;
    }

    updateProduct(currentProduct.id, formData);
    toast.success('Product updated!');
  };

  const handleDeleteCurrent = () => {
    if (!currentProduct) {
      toast.error('Select a product first');
      return;
    }

    if (window.confirm(`Delete "${currentProduct.title}"?`)) {
      deleteProduct(currentProduct.id);
      toast.success('Product deleted!');
    }
  };

  const handleDeleteSelected = () => {
    if (selectedRows.length === 0) {
      toast.error('No products selected');
      return;
    }

    if (window.confirm(`Delete ${selectedRows.length} product(s)?`)) {
      deleteProducts(selectedRows);
      toast.success(`${selectedRows.length} deleted!`);
    }
  };

  const handleGenerateSKU = () => {
    const sku = generateUniqueSKU();
    setFormData(prev => ({ ...prev, sku }));
    toast.success('Unique SKU generated!');
  };

  const handleExport = async () => {
    if (products.length === 0) {
      toast.error('No products to export');
      return;
    }

    try {
      await exportService.exportCSV(products, 'shopify');
      toast.success('CSV exported!');
    } catch (error) {
      toast.error('Export failed: ' + error.message);
    }
  };

  const handleGenerateAI = async () => {
    if (!formData.title.trim()) {
      toast.error('Enter a title first');
      return;
    }

    setAiLoading(true);
    try {
      const result = await aiService.generateDescription({
        title: formData.title,
        language: 'en'
      });

      if (result.success) {
        setFormData(prev => ({ ...prev, description: result.description }));
        toast.success('Description generated!');
      }
    } catch (error) {
      toast.error('AI failed: ' + error.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleBatchAI = async () => {
    if (selectedRows.length === 0) {
      toast.error('Select products first');
      return;
    }

    const selectedProducts = products.filter(p => selectedRows.includes(p.id));
    
    if (selectedProducts.length > 10) {
      toast.error('Maximum 10 products per batch');
      return;
    }

    setAiLoading(true);
    setAiProgress({ current: 0, total: selectedProducts.length });

    try {
      const response = await aiService.batchGenerate(selectedProducts);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.type === 'progress') {
                setAiProgress({ current: data.completed, total: data.total });
                
                if (data.success) {
                  useProductStore.getState().updateProduct(data.id, { 
                    description: data.description 
                  });
                }
              } else if (data.type === 'done') {
                toast.success('All descriptions generated!');
              }
            } catch (e) {
              console.error('Parse error:', e);
            }
          }
        }
      }
    } catch (error) {
      toast.error('Batch AI failed: ' + error.message);
    } finally {
      setAiLoading(false);
      setAiProgress({ current: 0, total: 0 });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-md">
        <div className="max-w-[1920px] mx-auto px-8 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white text-2xl">📊</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">CSV Dashboard</h1>
                <p className="text-sm text-gray-500">Shopify Product Manager</p>
              </div>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="text-right">
                <div className="text-2xl font-bold text-gray-900">{products.length}</div>
                <div className="text-xs text-gray-500">Total Products</div>
              </div>
              <div className="px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-semibold flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Connected
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1920px] mx-auto px-8 py-8">
        {/* Input Fields Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-8 mb-8 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                currentProduct ? 'bg-blue-100' : 'bg-green-100'
              }`}>
                {currentProduct ? (
                  <Edit3 className="w-5 h-5 text-blue-600" />
                ) : (
                  <Plus className="w-5 h-5 text-green-600" />
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {currentProduct ? 'Edit Product' : 'Add New Product'}
                </h2>
                {currentProduct && (
                  <p className="text-sm text-blue-600 font-medium">
                    Editing: {currentProduct.title}
                  </p>
                )}
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="Enter product title..."
                className="w-full px-5 py-3.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-base"
              />
            </div>

            {/* SKU */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                SKU
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.sku}
                  onChange={(e) => handleInputChange('sku', e.target.value)}
                  placeholder="PRD-XXXXXX"
                  className="flex-1 px-5 py-3.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all font-mono text-base"
                />
                <button
                  onClick={handleGenerateSKU}
                  className="px-5 py-3.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all font-semibold shadow-md hover:shadow-lg"
                  title="Generate unique SKU"
                >
                  🎲 Generate
                </button>
              </div>
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Price ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => handleInputChange('price', e.target.value)}
                placeholder="0.00"
                className="w-full px-5 py-3.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-base"
              />
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Quantity
              </label>
              <input
                type="number"
                value={formData.quantity}
                onChange={(e) => handleInputChange('quantity', e.target.value)}
                placeholder="0"
                className="w-full px-5 py-3.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-base"
              />
            </div>

            {/* Images */}
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Images
              </label>
              <ImageUploader 
                images={formData.images}
                onImagesChange={(images) => handleInputChange('images', images)}
              />
            </div>
          </div>

          {/* Description */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-semibold text-gray-700">
                Description
              </label>
              <button
                onClick={handleGenerateAI}
                disabled={aiLoading || !formData.title.trim()}
                className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all font-semibold flex items-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate with AI
                  </>
                )}
              </button>
            </div>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Enter product description..."
              rows={5}
              className="w-full px-5 py-3.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none text-base"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 flex-wrap pt-6 border-t-2 border-gray-100">
            <button 
              onClick={handleAdd} 
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all font-semibold flex items-center gap-2 shadow-md hover:shadow-lg"
            >
              <Plus className="w-5 h-5" />
              Add Product
            </button>

            <button
              onClick={handleUpdate}
              disabled={!currentProduct}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all font-semibold flex items-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Edit3 className="w-5 h-5" />
              Update
            </button>

            <button
              onClick={handleDeleteCurrent}
              disabled={!currentProduct}
              className="px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl hover:from-red-600 hover:to-pink-600 transition-all font-semibold flex items-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-5 h-5" />
              Delete Current
            </button>

            <button
              onClick={handleDeleteSelected}
              disabled={selectedRows.length === 0}
              className="px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl hover:from-red-600 hover:to-pink-600 transition-all font-semibold flex items-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-5 h-5" />
              Delete Selected ({selectedRows.length})
            </button>

            <button
              onClick={handleBatchAI}
              disabled={aiLoading || selectedRows.length === 0}
              className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all font-semibold flex items-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {aiLoading && aiProgress.total > 0 ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {aiProgress.current}/{aiProgress.total}
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  AI Batch ({selectedRows.length})
                </>
              )}
            </button>

            <div className="flex-1"></div>

            <button
              onClick={handleExport}
              disabled={products.length === 0}
              className="px-6 py-3 bg-gradient-to-r from-gray-700 to-gray-900 text-white rounded-xl hover:from-gray-800 hover:to-black transition-all font-semibold flex items-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-5 h-5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-xl">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
            <span className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              📋
            </span>
            Products Dashboard
          </h2>
          <ProductTable />
        </div>
      </main>
    </div>
  );
}