import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { CartItem } from '../types';
import { formatCurrency } from '../utils/format';

export const CartPage: React.FC = () => {
  const { cart, loading, updateQuantity, removeItem } = useCart();
  const { showToast } = useToast();

  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmItem, setConfirmItem] = useState<CartItem | null>(null);

  const handleQtyChange = async (item: CartItem, nextQty: number) => {
    if (nextQty < 1 || nextQty > item.stock_quantity) {
      showToast(
        nextQty > item.stock_quantity
          ? `Maximum available stock for "${item.name}" is ${item.stock_quantity}.`
          : 'Quantity must be at least 1.',
        'error'
      );
      return;
    }
    setBusyId(item.id);
    try {
      await updateQuantity(item.id, nextQty);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to update quantity'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmItem) return;
    setBusyId(confirmItem.id);
    try {
      await removeItem(confirmItem.id);
      showToast(`Removed "${confirmItem.name}" from cart.`, 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to remove item'), 'error');
    } finally {
      setBusyId(null);
      setConfirmItem(null);
    }
  };

  return (
    <>
      <section className="breadcrumb_part">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="breadcrumb_iner">
                <h2>Cart List</h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="cart_area section_padding">
        <div className="container">
          {loading ? (
            <div className="py-16 text-center">
              <div className="w-10 h-10 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin mx-auto" />
              <p className="mt-4 text-sm text-[#795376]">Loading your shopping cart...</p>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="bg-[#F4EDF2] rounded-2xl p-12 text-center max-w-xl mx-auto">
              <div className="w-16 h-16 rounded-full bg-white text-[#B08EAD] flex items-center justify-center mx-auto mb-4 shadow-sm">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-2xl text-[#4B3049] mb-2">Your cart is empty</h3>
              <p className="text-sm text-[#795376] mb-6">
                Explore our curated collection and add your favorite pieces to begin checkout.
              </p>
              <Link to="/products" className="btn_1">
                Continue Shopping
              </Link>
            </div>
          ) : (
            <div className="cart_inner">
              {cart.summary.hasStockIssues && (
                <div className="mb-6 p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                  One or more items in your cart exceed current available stock. Please adjust
                  quantities before proceeding to checkout.
                </div>
              )}

              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Price</th>
                      <th scope="col">Quantity</th>
                      <th scope="col">Total</th>
                      <th scope="col" className="text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="media items-center">
                            <div className="d-flex mr-4">
                              <Link to={`/products/${item.product_id}`}>
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-24 h-20 object-cover rounded-md border border-[#E4D3DF]"
                                />
                              </Link>
                            </div>
                            <div className="media-body">
                              <Link
                                to={`/products/${item.product_id}`}
                                className="text-[#4B3049] font-medium hover:text-[#B08EAD]"
                              >
                                {item.name}
                              </Link>
                              <p className="text-xs text-[#795376] m-0 mt-1">
                                {item.category_name} · {item.stock_quantity} in stock
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>
                            <h5 className="m-0">{formatCurrency(item.effective_price)}</h5>
                            {item.discount_price !== null && (
                              <span className="text-xs line-through text-[#795376]">
                                {formatCurrency(item.price)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="product_count inline-flex items-center border border-[#E4D3DF] rounded">
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item, item.quantity - 1)}
                              disabled={busyId === item.id || item.quantity <= 1}
                              className="bg-transparent border-0 px-2.5 py-2 cursor-pointer text-[#4B3049] disabled:opacity-40"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-sm font-medium text-[#4B3049]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item, item.quantity + 1)}
                              disabled={
                                busyId === item.id || item.quantity >= item.stock_quantity
                              }
                              className="bg-transparent border-0 px-2.5 py-2 cursor-pointer text-[#4B3049] disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td>
                          <h5 className="m-0">{formatCurrency(item.line_total)}</h5>
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() => setConfirmItem(item)}
                            disabled={busyId === item.id}
                            className="bg-transparent border-0 text-rose-600 hover:text-rose-800 cursor-pointer p-2"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {cart.summary.discountTotal > 0 && (
                      <tr>
                        <td colSpan={3} />
                        <td>
                          <h5>Discount Savings</h5>
                        </td>
                        <td className="text-right">
                          <h5 className="text-emerald-700">
                            -{formatCurrency(cart.summary.discountTotal)}
                          </h5>
                        </td>
                      </tr>
                    )}

                    <tr>
                      <td colSpan={3} />
                      <td>
                        <h5>Subtotal</h5>
                      </td>
                      <td className="text-right">
                        <h5>{formatCurrency(cart.summary.subtotal)}</h5>
                      </td>
                    </tr>

                    <tr>
                      <td colSpan={3} />
                      <td>
                        <h5>Shipping</h5>
                      </td>
                      <td className="text-right">
                        <h5 className="m-0">
                          {cart.summary.shippingFee === 0
                            ? 'Free Shipping'
                            : formatCurrency(cart.summary.shippingFee)}
                        </h5>
                        <span className="text-xs text-[#795376]">
                          Free over {formatCurrency(cart.summary.freeShippingThreshold)}
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td colSpan={3} />
                      <td>
                        <h5 className="font-bold text-[#4B3049]">Estimated Total</h5>
                      </td>
                      <td className="text-right">
                        <h5 className="font-bold text-[#4B3049]">
                          {formatCurrency(cart.summary.total)}
                        </h5>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="checkout_btn_inner flex flex-wrap items-center justify-end gap-3 mt-6">
                  <Link className="btn_1" to="/products">
                    Continue Shopping
                  </Link>
                  {cart.summary.hasStockIssues ? (
                    <button
                      type="button"
                      disabled
                      className="btn_1 opacity-50 cursor-not-allowed"
                    >
                      Resolve Stock Issues
                    </button>
                  ) : (
                    <Link className="btn_1 checkout_btn_1" to="/checkout">
                      Proceed to Checkout
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmItem)}
        title="Remove Cart Item"
        message={`Are you sure you want to remove "${confirmItem?.name}" from your shopping cart?`}
        confirmLabel="Remove"
        danger
        loading={busyId !== null}
        onConfirm={handleConfirmRemove}
        onCancel={() => setConfirmItem(null)}
      />
    </>
  );
};
