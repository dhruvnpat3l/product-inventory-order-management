import { useState } from 'react';
import { Minus, Package, Plus, Search, ShoppingCart } from 'lucide-react';
import { useCart } from '../../../context/CartContext';
import { useCategories } from '../../../hooks/categories';
import { useProducts } from '../../../hooks/products';
import { useDebounce } from '../../../hooks/useDebounce';
import Pagination from '../../../components/Pagination';
import { StockStatusBadge } from '../../../components/StatusBadge';

export default function CustomerProductsPage() {
  const { addToCart, updateQuantity, getItemQuantity, setCartOpen } = useCart();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [ordering, setOrdering] = useState('-created_at');

  const debouncedSearch = useDebounce(search, 350);

  const { data: productsData, isLoading } = useProducts({
    page,
    search: debouncedSearch,
    category: categoryFilter,
    in_stock: inStockOnly ? true : undefined,
    ordering,
  });

  const { data: categoriesData } = useCategories();

  const categories = categoriesData?.results ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Product Catalog</h1>
        <p className="text-sm text-gray-500">Search, filter by category, and add items to your order</p>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search products..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="flex-1 sm:flex-none border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={ordering}
            onChange={(e) => {
              setOrdering(e.target.value);
              setPage(1);
            }}
            className="flex-1 sm:flex-none border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="-created_at">Newest First</option>
            <option value="price">Price: Low to High</option>
            <option value="-price">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>

          <label className="inline-flex items-center gap-2 text-sm text-gray-700 whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                setInStockOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            In stock only
          </label>
        </div>
      </div>

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-80 bg-white rounded-xl border border-gray-200 animate-pulse" />
          ))}
        </div>
      ) : !productsData?.results.length ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-sm text-gray-500">
          No products match your search or filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {productsData.results.map((product) => {
            const qtyInCart = getItemQuantity(product.id);
            const isOutOfStock = product.is_out_of_stock || product.stock === 0;
            const atMaxStock = qtyInCart >= product.stock;

            return (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden flex flex-col"
              >
                {/* Image */}
                <div className="relative h-44 bg-gray-100 flex items-center justify-center overflow-hidden">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-12 h-12 text-gray-300" />
                  )}
                  <div className="absolute top-2.5 right-2.5">
                    <StockStatusBadge
                      isOutOfStock={isOutOfStock}
                      isLowStock={product.is_low_stock}
                    />
                  </div>
                </div>

                {/* Details */}
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-xs font-medium text-indigo-600 mb-1">
                    {product.category_name}
                  </p>
                  <h3 className="text-base font-semibold text-gray-900 line-clamp-1">
                    {product.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2 flex-1">
                    {product.description || 'No description provided.'}
                  </p>

                  <div className="flex items-baseline justify-between mt-4 mb-3">
                    <span className="text-lg font-bold text-gray-900">
                      ₹{Number(product.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs text-gray-500">
                      {isOutOfStock ? '0 left' : `${product.stock} in stock`}
                    </span>
                  </div>

                  {/* Order / Cart Action */}
                  {isOutOfStock ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-400 cursor-not-allowed"
                    >
                      Out of Stock
                    </button>
                  ) : qtyInCart > 0 ? (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 flex items-center justify-between border border-indigo-200 bg-indigo-50/50 rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, qtyInCart - 1)}
                          className="p-2 text-indigo-700 hover:bg-indigo-100 rounded-l-lg cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-semibold text-indigo-900">{qtyInCart}</span>
                        <button
                          type="button"
                          disabled={atMaxStock}
                          onClick={() => updateQuantity(product.id, qtyInCart + 1)}
                          className="p-2 text-indigo-700 hover:bg-indigo-100 rounded-r-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCartOpen(true)}
                        className="px-3 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer"
                      >
                        Checkout
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addToCart(product, 1)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Add to Cart
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {productsData && productsData.count > 0 && (
        <div className="rounded-xl border border-gray-200 overflow-hidden shadow-xs">
          <Pagination
            page={page}
            count={productsData.count}
            hasNext={Boolean(productsData.next)}
            hasPrevious={Boolean(productsData.previous)}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
