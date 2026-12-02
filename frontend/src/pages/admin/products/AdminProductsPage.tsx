import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Boxes, Download, Edit2, Package, Plus, Search, Trash2, X } from 'lucide-react';
import { useCategories } from '../../../hooks/categories';
import {
  useCreateProduct,
  useDeleteProduct,
  useExportProductsCsv,
  useProducts,
  useUpdateProduct,
} from '../../../hooks/products';
import { useDebounce } from '../../../hooks/useDebounce';
import Form from '../../../components/Form';
import type { FieldConfig } from '../../../components/Form';
import Pagination from '../../../components/Pagination';
import { StockStatusBadge } from '../../../components/StatusBadge';
import StockModal from '../../../components/StockModal';
import type { Product } from '../../../types';

interface ProductFormValues {
  name: string;
  description: string;
  category: string;
  price: string;
  stock: number;
  low_stock_threshold: number;
  image: File | null;
  is_active: boolean;
}

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

export default function AdminProductsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const debouncedSearch = useDebounce(search, 350);

  const productFilterParams = {
    search: debouncedSearch || undefined,
    category: categoryFilter || undefined,
    in_stock:
      stockFilter === 'in_stock' ? true : stockFilter === 'out_of_stock' ? false : undefined,
    low_stock: stockFilter === 'low_stock' ? true : undefined,
  };

  const { data: productsData, isLoading } = useProducts({
    page,
    ...productFilterParams,
  });

  const { data: categoriesData } = useCategories();
  const { exportCsv, isExporting } = useExportProductsCsv();

  const categories = categoriesData?.results ?? [];

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormValues>();

  const productFieldConfigs: FieldConfig<ProductFormValues>[] = [
    {
      name: 'name',
      label: 'Product Name',
      placeholder: 'e.g. Mechanical Keyboard',
      required: true,
      fullWidth: true,
    },
    {
      name: 'category',
      label: 'Category',
      type: 'select',
      placeholder: 'Select category...',
      required: true,
      options: categories.map((c) => ({ label: c.name, value: String(c.id) })),
    },
    {
      name: 'price',
      label: 'Price (₹)',
      type: 'number',
      step: '0.01',
      min: '0.01',
      allowDecimal: true,
      required: true,
      rules: {
        validate: (val) => Number(val) > 0 || 'Price must be greater than zero',
      },
    },
    {
      name: 'stock',
      label: 'Stock',
      type: 'number',
      min: 0,
      required: true,
      rules: {
        min: { value: 0, message: 'Cannot be negative' },
        valueAsNumber: true,
      },
    },
    {
      name: 'low_stock_threshold',
      label: 'Low Stock Threshold',
      type: 'number',
      min: 0,
      required: true,
      rules: {
        min: { value: 0, message: 'Cannot be negative' },
        valueAsNumber: true,
      },
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
      fullWidth: true,
    },
    {
      name: 'image',
      label: 'Product Image (Optional)',
      type: 'file',
      accept: 'image/*',
      previewUrl: editingProduct?.image,
      fullWidth: true,
    },
    {
      name: 'is_active',
      label: 'Active (visible to customers)',
      type: 'checkbox',
      fullWidth: true,
    },
  ];

  const openCreateModal = () => {
    setEditingProduct(null);
    reset({
      name: '',
      description: '',
      category: categories[0] ? String(categories[0].id) : '',
      price: '',
      stock: 0,
      low_stock_threshold: 5,
      image: null,
      is_active: true,
    });
    setFormOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    reset({
      name: product.name,
      description: product.description,
      category: String(product.category),
      price: product.price,
      stock: product.stock,
      low_stock_threshold: product.low_stock_threshold,
      image: null,
      is_active: product.is_active,
    });
    setFormOpen(true);
  };

  const closeFormModal = () => {
    setFormOpen(false);
    setEditingProduct(null);
  };

  const createMutation = useCreateProduct(closeFormModal);
  const updateMutation = useUpdateProduct(closeFormModal);
  const deleteMutation = useDeleteProduct(() => setDeleteTarget(null));

  const onSubmitProduct = (values: ProductFormValues) => {
    const formData = new FormData();
    formData.append('name', values.name.trim());
    formData.append('description', values.description.trim());
    formData.append('category', values.category);
    formData.append('price', values.price);
    formData.append('stock', String(values.stock));
    formData.append('low_stock_threshold', String(values.low_stock_threshold));
    formData.append('is_active', String(values.is_active));
    if (values.image instanceof File) {
      formData.append('image', values.image);
    }

    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleExportCsv = () => exportCsv(productFilterParams);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500">Add, edit, restock, and manage inventory items</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search products by name, description, or category..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(e) => {
            setStockFilter(e.target.value as StockFilter);
            setPage(1);
          }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All Stock Status</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading products...</div>
        ) : !productsData?.results.length ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No products found. Try adjusting your filters or click <strong>Add Product</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 border-b border-gray-200">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium">Stock</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {productsData.results.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 shrink-0">
                            <Package className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">{product.name}</p>
                          {!product.is_active && (
                            <span className="text-xs text-gray-400">Inactive (hidden)</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{product.category_name}</td>
                    <td className="px-5 py-3.5 font-medium text-gray-900">
                      ₹{Number(product.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-gray-900">{product.stock}</span>
                      <span className="text-xs text-gray-400 ml-1">
                        (min {product.low_stock_threshold})
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StockStatusBadge
                        isOutOfStock={product.is_out_of_stock}
                        isLowStock={product.is_low_stock}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setStockProduct(product)}
                          title="Manage Stock"
                          className="p-1.5 text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg cursor-pointer"
                        >
                          <Boxes className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          title="Edit Product"
                          className="p-1.5 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          title="Delete Product"
                          className="p-1.5 text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {productsData && (
          <Pagination
            page={page}
            count={productsData.count}
            hasNext={Boolean(productsData.next)}
            hasPrevious={Boolean(productsData.previous)}
            onPageChange={setPage}
          />
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-lg my-8">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={closeFormModal}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmitProduct)} className="p-5 space-y-5">
              <Form
                fieldConfigs={productFieldConfigs}
                register={register}
                errors={errors}
                control={control}
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeFormModal}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900">Delete Product</h3>
            <p className="text-sm text-gray-600 mt-2">
              Are you sure you want to delete <strong>{deleteTarget.name}</strong>? Historical
              orders will keep a snapshot of the product name and price.
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <StockModal product={stockProduct} onClose={() => setStockProduct(null)} />
    </div>
  );
}
