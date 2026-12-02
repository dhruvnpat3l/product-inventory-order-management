import { useNavigate } from 'react-router-dom';
import { Minus, Package, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { usePlaceOrder } from '../hooks/orders';
import { ROUTES } from '../router/routes';

export default function CartDrawer() {
  const navigate = useNavigate();
  const { items, totalPrice, cartOpen, setCartOpen, updateQuantity, removeFromCart, clearCart } =
    useCart();

  const placeOrderMutation = usePlaceOrder(() => {
    clearCart();
    setCartOpen(false);
    navigate(ROUTES.CUSTOMER_ORDERS);
  });

  if (!cartOpen) return null;

  const handleCheckout = () => {
    if (items.length === 0) return;
    placeOrderMutation.mutate({
      items: items.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
      })),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-gray-900">Your Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-3">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="text-sm font-medium text-gray-900">Your cart is empty</p>
              <p className="text-xs text-gray-500 mt-1">
                Browse products and add items to place an order.
              </p>
            </div>
          ) : (
            items.map(({ product, quantity }) => {
              const unitPrice = Number(product.price);
              const lineTotal = unitPrice * quantity;
              const atMaxStock = quantity >= product.stock;

              return (
                <div
                  key={product.id}
                  className="flex gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50/50"
                >
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-16 h-16 rounded-lg object-cover border border-gray-200 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 shrink-0">
                      <Package className="w-6 h-6" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-gray-900 truncate">{product.name}</p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="text-gray-400 hover:text-red-600 cursor-pointer shrink-0"
                        aria-label={`Remove ${product.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-gray-500 mt-0.5">
                      ₹{unitPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })} each ·{' '}
                      {product.stock} available
                    </p>

                    <div className="flex items-center justify-between mt-2.5">
                      <div className="inline-flex items-center border border-gray-300 rounded-lg bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-l-lg cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-sm font-medium text-gray-900">{quantity}</span>
                        <button
                          type="button"
                          disabled={atMaxStock}
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-r-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-sm font-semibold text-gray-900">
                        ₹{lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer / Auto Total Price & Place Order */}
        {items.length > 0 && (
          <div className="border-t border-gray-200 p-5 space-y-4 bg-white">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Total Price</span>
              <span className="text-xl font-bold text-gray-900">
                ₹{totalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearCart}
                disabled={placeOrderMutation.isPending}
                className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleCheckout}
                disabled={placeOrderMutation.isPending}
                className="flex-1 bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                {placeOrderMutation.isPending ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
