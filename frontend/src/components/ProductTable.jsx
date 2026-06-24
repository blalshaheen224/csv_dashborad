// frontend/src/components/ProductTable.jsx
import { useMemo, useCallback, useRef } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { useProductStore } from '../store/productStore';

export default function ProductTable() {
  const gridRef = useRef();
  const { products, setSelectedRows, setCurrentProduct } = useProductStore();

  const columnDefs = useMemo(() => [
    {
      headerName: '',
      checkboxSelection: true,
      headerCheckboxSelection: true,
      width: 60,
      pinned: 'left',
      headerClass: 'center-header',
      cellClass: 'center-cell'
    },
    {
      headerName: '#',
      valueGetter: 'node.rowIndex + 1',
      width: 70,
      pinned: 'left',
      cellStyle: { 
        textAlign: 'center', 
        fontWeight: '700', 
        color: '#64748b',
        fontSize: '14px'
      }
    },
    {
      headerName: 'Image',
      field: 'images',
      width: 120,
      cellRenderer: (params) => {
        const images = params.value || [];
        if (images.length === 0) {
          return (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center">
                <span className="text-xs text-gray-400">No image</span>
              </div>
            </div>
          );
        }
        return (
          <div className="w-full h-full flex items-center justify-center p-2">
            <img 
              src={images[0].url} 
              alt="Product" 
              className="w-14 h-14 object-cover rounded-lg border-2 border-gray-200 shadow-sm"
            />
          </div>
        );
      }
    },
    {
      headerName: 'Title',
      field: 'title',
      flex: 1,
      minWidth: 250,
      cellStyle: { 
        fontWeight: '600',
        fontSize: '14px',
        color: '#1e293b'
      }
    },
    {
      headerName: 'SKU',
      field: 'sku',
      width: 150,
      cellStyle: { 
        fontFamily: 'monospace', 
        fontSize: '13px',
        color: '#475569',
        fontWeight: '500'
      }
    },
    {
      headerName: 'Price',
      field: 'price',
      width: 120,
      cellStyle: { 
        textAlign: 'right', 
        fontWeight: '700',
        fontSize: '14px',
        color: '#059669'
      },
      valueFormatter: (params) => {
        if (!params.value) return '';
        return `$${parseFloat(params.value).toFixed(2)}`;
      }
    },
    {
      headerName: 'Quantity',
      field: 'quantity',
      width: 110,
      cellStyle: { 
        textAlign: 'center',
        fontSize: '14px',
        fontWeight: '500'
      }
    },
    {
      headerName: 'Description',
      field: 'description',
      width: 350,
      cellStyle: {
        fontSize: '13px',
        color: '#64748b'
      },
      valueFormatter: (params) => {
        if (!params.value) return '';
        const text = params.value.replace(/<[^>]*>/g, '');
        return text.length > 100 ? text.substring(0, 100) + '...' : text;
      }
    }
  ], []);

  const defaultColDef = useMemo(() => ({
    sortable: true,
    filter: true,
    resizable: true
  }), []);

  // ✅ تحديد الصف بالنقر على أي مكان
  const onRowClicked = useCallback((event) => {
    const rowData = event.data;
    if (!rowData) return;

    // إذا كان النقر على checkbox، لا نفعل شيئاً (AG Grid يتعامل معه)
    if (event.event?.target?.type === 'checkbox') return;

    // تحديد الصف الحالي فقط
    event.api.forEachNode(node => {
      if (node.data.id === rowData.id) {
        node.setSelected(true, false); // false = عدم إلغاء تحديد الباقي
      }
    });

    // تعيين المنتج الحالي
    setCurrentProduct(rowData);
  }, [setCurrentProduct]);

  const onSelectionChanged = useCallback((event) => {
    const selectedRows = event.api.getSelectedRows();
    setSelectedRows(selectedRows.map(row => row.id));
    
    // إذا تم تحديد صف واحد، تعيينه كمنتج حالي
    if (selectedRows.length === 1) {
      setCurrentProduct(selectedRows[0]);
    } else {
      setCurrentProduct(null);
    }
  }, [setSelectedRows, setCurrentProduct]);

  return (
    <div 
      className="ag-theme-alpine custom-grid" 
      style={{ height: '600px', width: '100%' }}
    >
      <AgGridReact
        ref={gridRef}
        rowData={products}
        columnDefs={columnDefs}
        defaultColDef={defaultColDef}
        rowSelection="multiple"
        suppressRowClickSelection={false} // ✅ السماح بالنقر على الصف
        onRowClicked={onRowClicked}
        onSelectionChanged={onSelectionChanged}
        animateRows={true}
        pagination={true}
        paginationPageSize={20}
        paginationPageSizeSelector={[10, 20, 50, 100]}
        rowHeight={70} // ✅ تكبير ارتفاع الصفوف
        headerHeight={50} // ✅ تكبير ارتفاع الهيدر
      />
    </div>
  );
}