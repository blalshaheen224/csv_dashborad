// backend/services/shopifyTemplate.js

export function getShopifyHeaders() {
  return [
    { id: 'handle', title: 'Handle' },
    { id: 'title', title: 'Title' },
    { id: 'bodyHtml', title: 'Body (HTML)' },
    { id: 'variantSku', title: 'Variant SKU' },
    { id: 'variantPrice', title: 'Variant Price' },
    { id: 'variantInventoryQty', title: 'Variant Inventory Qty' },
    { id: 'imageSrc', title: 'Image Src' },
    { id: 'status', title: 'Status' }
  ];
}

export function transformToShopify(product) {
  // توليد Handle من العنوان
  const handle = product.title
    ? product.title
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
    : '';

  // الصورة الأولى فقط
  const imageSrc = product.images && product.images.length > 0 
    ? product.images[0].url 
    : '';

  return {
    handle,
    title: product.title || '',
    bodyHtml: product.description || '',
    variantSku: product.sku || '',
    variantPrice: product.price || '0.00',
    variantInventoryQty: product.quantity || '0',
    imageSrc,
    status: 'active'
  };
}