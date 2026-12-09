import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { Order } from '../types';
import { formatCurrency, formatDate } from '../utils/format';

export const ConfirmationPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ success: boolean; data: Order }>(`/orders/${id}`)
      .then((res) => setOrder(res.data.data))
      .catch((err) => setError(getErrorMessage(err, 'Unable to load order confirmation.')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <section className="py-24 text-center container">
        <p className="text-rose-600 mb-4">{error || 'Order not found.'}</p>
        <Link to="/orders" className="btn_3">
          View My Orders
        </Link>
      </section>
    );
  }

  return (
    <>
      <section className="breadcrumb_part">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="breadcrumb_iner">
                <h2>Confirmation</h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="confirmation_part section_padding">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="confirmation_tittle flex flex-col items-center gap-2 mb-10">
                <CheckCircle2 className="w-12 h-12 text-[#B08EAD]" />
                <span>Thank you. Your order has been received.</span>
              </div>
            </div>

            <div className="col-lg-6 col-lx-4">
              <div className="single_confirmation_details">
                <h4>Order Info</h4>
                <ul>
                  <li>
                    <p>Order number</p>
                    <span>: #{order.id}</span>
                  </li>
                  <li>
                    <p>Date</p>
                    <span>: {formatDate(order.created_at)}</span>
                  </li>
                  <li>
                    <p>Total</p>
                    <span>: {formatCurrency(order.total)}</span>
                  </li>
                  <li>
                    <p>Payment method</p>
                    <span>: Cash on Delivery ({order.payment_method})</span>
                  </li>
                  <li>
                    <p>Status</p>
                    <span>: {order.status}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="col-lg-6 col-lx-4">
              <div className="single_confirmation_details">
                <h4>Shipping Address</h4>
                <ul>
                  <li>
                    <p>Recipient</p>
                    <span>: {order.address.full_name}</span>
                  </li>
                  <li>
                    <p>Street</p>
                    <span>: {order.address.address_line1}</span>
                  </li>
                  <li>
                    <p>City / State</p>
                    <span>
                      : {order.address.city}, {order.address.state}
                    </span>
                  </li>
                  <li>
                    <p>Country / ZIP</p>
                    <span>
                      : {order.address.country} ({order.address.postal_code})
                    </span>
                  </li>
                  <li>
                    <p>Phone</p>
                    <span>: {order.address.phone}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="row mt-6">
            <div className="col-lg-12">
              <div className="order_details_iner">
                <h3>Order Details</h3>
                <table className="table table-borderless">
                  <thead>
                    <tr>
                      <th scope="col" colSpan={2}>
                        Product
                      </th>
                      <th scope="col">Quantity</th>
                      <th scope="col">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <th colSpan={2}>
                          <span>{item.product_name}</span>
                        </th>
                        <th>× {item.quantity}</th>
                        <th>
                          <span>{formatCurrency(item.line_total)}</span>
                        </th>
                      </tr>
                    ))}
                    <tr>
                      <th colSpan={3}>Subtotal</th>
                      <th>
                        <span>{formatCurrency(order.subtotal)}</span>
                      </th>
                    </tr>
                    <tr>
                      <th colSpan={3}>Shipping</th>
                      <th>
                        <span>
                          {order.shipping_fee === 0
                            ? 'Free Shipping'
                            : formatCurrency(order.shipping_fee)}
                        </span>
                      </th>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="col" colSpan={3}>
                        Grand Total
                      </th>
                      <th scope="col">{formatCurrency(order.total)}</th>
                    </tr>
                  </tfoot>
                </table>

                <div className="flex flex-wrap gap-3 mt-6">
                  <Link to={`/orders/${order.id}`} className="btn_1">
                    Track This Order
                  </Link>
                  <Link to="/products" className="btn_3">
                    Continue Shopping
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
