import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../services/api';
import { Order } from '../types';
import { formatCurrency } from '../utils/format';

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateRegion, setStateRegion] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cart.items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    if (!acceptedTerms) {
      setError('Please accept the terms and conditions to place your order.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ success: boolean; data: Order }>('/orders', {
        full_name: fullName,
        phone,
        address_line1: addressLine1,
        address_line2: addressLine2,
        city,
        state: stateRegion,
        postal_code: postalCode,
        country,
        payment_method: 'COD',
      });

      await refreshCart();
      showToast('Order placed successfully with Cash on Delivery!', 'success');
      navigate(`/confirmation/${res.data.data.id}`, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Checkout failed. Please review your cart and details.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <>
        <section className="breadcrumb_part">
          <div className="container">
            <div className="breadcrumb_iner">
              <h2>Checkout</h2>
            </div>
          </div>
        </section>
        <section className="py-20 text-center container">
          <div className="bg-[#F4EDF2] rounded-2xl p-12 max-w-lg mx-auto">
            <h3 className="text-2xl text-[#4B3049] mb-2">No items to check out</h3>
            <p className="text-sm text-[#795376] mb-6">
              Add products to your cart before proceeding to checkout.
            </p>
            <Link to="/products" className="btn_1">
              Browse Products
            </Link>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="breadcrumb_part">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="breadcrumb_iner">
                <h2>Checkout</h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="checkout_area section_padding">
        <div className="container">
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <form className="billing_details" onSubmit={handleSubmit}>
            <div className="row">
              <div className="col-lg-8">
                <h3>Shipping &amp; Contact Details</h3>
                <div className="row contact_form">
                  <div className="col-md-6 form-group">
                    <label className="text-xs font-medium text-[#4B3049] mb-1 block">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6 form-group">
                    <label className="text-xs font-medium text-[#4B3049] mb-1 block">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      placeholder="e.g. +1 555 234 5678"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-12 form-group">
                    <label className="text-xs font-medium text-[#4B3049] mb-1 block">
                      Address Line 1 *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Street address, apartment, or house number"
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-12 form-group">
                    <label className="text-xs font-medium text-[#4B3049] mb-1 block">
                      Address Line 2 (Optional)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Suite, floor, landmark"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                    />
                  </div>
                  <div className="col-md-6 form-group">
                    <label className="text-xs font-medium text-[#4B3049] mb-1 block">
                      Town / City *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="City"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6 form-group">
                    <label className="text-xs font-medium text-[#4B3049] mb-1 block">
                      State / Province *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="State / Province"
                      value={stateRegion}
                      onChange={(e) => setStateRegion(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6 form-group">
                    <label className="text-xs font-medium text-[#4B3049] mb-1 block">
                      Postcode / ZIP *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Postal / ZIP Code"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6 form-group">
                    <label className="text-xs font-medium text-[#4B3049] mb-1 block">
                      Country *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="col-lg-4 mt-8 lg:mt-0">
                <div className="order_box">
                  <h2>Your Order</h2>
                  <ul className="list">
                    <li>
                      <span className="font-semibold text-[#4B3049]">
                        Product <span className="float-right">Total</span>
                      </span>
                    </li>
                    {cart.items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between py-2 text-sm">
                        <span className="text-[#795376] pr-2 truncate max-w-[160px]">
                          {item.name}
                        </span>
                        <span className="text-[#4B3049] shrink-0">
                          × {item.quantity} &nbsp;{' '}
                          <strong>{formatCurrency(item.line_total)}</strong>
                        </span>
                      </li>
                    ))}
                  </ul>

                  <ul className="list list_2 mt-3">
                    <li>
                      <span className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{formatCurrency(cart.summary.subtotal)}</span>
                      </span>
                    </li>
                    <li>
                      <span className="flex justify-between">
                        <span>Shipping</span>
                        <span>
                          {cart.summary.shippingFee === 0
                            ? 'Free ($0.00)'
                            : formatCurrency(cart.summary.shippingFee)}
                        </span>
                      </span>
                    </li>
                    <li>
                      <span className="flex justify-between font-bold text-[#4B3049]">
                        <span>Total</span>
                        <span>{formatCurrency(cart.summary.total)}</span>
                      </span>
                    </li>
                  </ul>

                  <div className="payment_item active mt-4 p-4 rounded-lg bg-white border border-[#E4D3DF]">
                    <div className="flex items-center gap-2 text-[#4B3049] font-semibold text-sm mb-2">
                      <Banknote className="w-5 h-5 text-[#B08EAD]" />
                      <span>Cash on Delivery (COD)</span>
                    </div>
                    <p className="text-xs text-[#795376] m-0 leading-relaxed">
                      Pay in cash directly upon delivery at your doorstep. Stock is verified and
                      reserved atomically when you confirm this order.
                    </p>
                  </div>

                  <div className="creat_account mt-4 flex items-start gap-2">
                    <input
                      type="checkbox"
                      id="terms-accept"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-1 accent-[#B08EAD]"
                    />
                    <label htmlFor="terms-accept" className="text-xs text-[#795376] m-0">
                      I confirm my shipping details and accept PillowWorld{' '}
                      <Link to="/about" className="text-[#4B3049] underline">
                        terms &amp; conditions
                      </Link>
                      .
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || cart.summary.hasStockIssues}
                    className="btn_3 w-full text-center mt-5 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Placing Order...' : 'Confirm Order (COD)'}
                  </button>

                  <div className="flex items-center justify-center gap-1.5 mt-3 text-xs text-[#795376]">
                    <ShieldCheck className="w-4 h-4 text-[#B08EAD]" />
                    <span>Transactional stock lock protected</span>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </section>
    </>
  );
};
