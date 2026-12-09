import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, Minus, Plus, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SubscribeSection } from '../components/SubscribeSection';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../services/api';
import { Product } from '../types';
import { formatCurrency } from '../utils/format';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      setActiveImage(0);
      setQuantity(1);
      try {
        const res = await api.get<{
          success: boolean;
          data: { product: Product; related: Product[] };
        }>(`/products/${id}`);
        if (active) {
          setProduct(res.data.data.product);
          setRelated(res.data.data.related);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Product could not be loaded.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchProduct();
    return () => {
      active = false;
    };
  }, [id]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart.', 'info');
      navigate('/login', { state: { from: location } });
      return;
    }
    setAdding(true);
    try {
      await addToCart(product.id, quantity);
      showToast(`Added ${quantity} × "${product.name}" to your cart.`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add to cart'), 'error');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin" />
        <p className="mt-4 text-sm text-[#795376]">Loading product details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <>
        <section className="breadcrumb_part">
          <div className="container">
            <div className="breadcrumb_iner">
              <h2>Product Not Found</h2>
            </div>
          </div>
        </section>
        <section className="py-20 text-center">
          <p className="text-[#795376] mb-6">{error || 'This product is unavailable.'}</p>
          <Link to="/products" className="btn_3">
            Back to Products
          </Link>
        </section>
      </>
    );
  }

  const images =
    product.images.length > 0 ? product.images : ['/img/product/single_product.png'];
  const effectivePrice = product.discount_price ?? product.price;
  const hasDiscount =
    product.discount_price !== null && product.discount_price < product.price;
  const outOfStock = product.stock_quantity <= 0;

  return (
    <>
      <section className="breadcrumb_part single_product_breadcrumb">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="breadcrumb_iner" />
            </div>
          </div>
        </div>
      </section>

      <div className="product_image_area">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-10">
              <div className="relative bg-white rounded-xl shadow-sm overflow-hidden border border-[#F4EDF2]">
                <img
                  src={images[activeImage]}
                  alt={product.name}
                  className="w-full h-[380px] sm:h-[480px] object-cover"
                />
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImage((i) => (i - 1 + images.length) % images.length)
                      }
                      className="ss-carousel-btn absolute left-4 top-1/2 -translate-y-1/2 bg-[#E4D3DF]/90 hover:bg-[#4B3049] text-white border-0"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveImage((i) => (i + 1) % images.length)}
                      className="ss-carousel-btn absolute right-4 top-1/2 -translate-y-1/2 bg-[#E4D3DF]/90 hover:bg-[#4B3049] text-white border-0"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex items-center justify-center gap-3 mt-4">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      className={`w-16 h-16 rounded-lg overflow-hidden border-2 p-0 cursor-pointer transition ${
                        idx === activeImage ? 'border-[#4B3049]' : 'border-[#E4D3DF] opacity-70'
                      }`}
                    >
                      <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="col-lg-8">
              <div className="single_product_text text-center">
                <div className="flex items-center justify-center gap-3 mb-4 flex-wrap">
                  <Link
                    to={`/products?category=${encodeURIComponent(product.category_slug || '')}`}
                    className="px-3.5 py-1 rounded-full bg-[#F4EDF2] text-[#4B3049] text-xs font-medium"
                  >
                    {product.category_name}
                  </Link>
                  <span className="inline-flex items-center gap-1 text-sm text-[#4B3049]">
                    <Star className="w-4 h-4 fill-[#B08EAD] text-[#B08EAD]" />
                    {Number(product.rating).toFixed(1)} ({product.rating_count} reviews)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium px-3 py-1 rounded-full ${
                      outOfStock
                        ? 'bg-rose-100 text-rose-700'
                        : product.stock_quantity <= 5
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {outOfStock
                      ? 'Out of Stock'
                      : `${product.stock_quantity} in stock`}
                  </span>
                </div>

                <h3>{product.name}</h3>
                <p>{product.description}</p>

                <div className="card_area">
                  <div className="product_count_area flex items-center justify-center flex-wrap gap-6">
                    <p className="m-0">Quantity</p>
                    <div className="product_count inline-flex items-center border border-[#B08EAD] rounded">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1 || outOfStock}
                        className="product_count_item bg-transparent border-0 px-3 py-2 cursor-pointer text-[#4B3049] disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        className="product_count_item input-number text-center w-14 border-x border-[#B08EAD] py-1.5 text-[#4B3049] font-medium"
                        type="number"
                        min={1}
                        max={Math.max(1, product.stock_quantity)}
                        value={quantity}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 1;
                          setQuantity(
                            Math.min(Math.max(1, val), Math.max(1, product.stock_quantity))
                          );
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity((q) => Math.min(product.stock_quantity, q + 1))
                        }
                        disabled={quantity >= product.stock_quantity || outOfStock}
                        className="product_count_item bg-transparent border-0 px-3 py-2 cursor-pointer text-[#4B3049] disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <p className="m-0 text-2xl font-semibold text-[#4B3049]">
                        {formatCurrency(effectivePrice)}
                      </p>
                      {hasDiscount && (
                        <span className="text-base line-through text-[#795376]/70">
                          {formatCurrency(product.price)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="add_to_cart mt-8">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      disabled={outOfStock || adding}
                      className="btn_3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {outOfStock
                        ? 'Out of Stock'
                        : adding
                        ? 'Adding to Cart...'
                        : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="trending_items">
          <div className="container">
            <div className="row">
              <div className="col-lg-12">
                <div className="section_tittle text-center">
                  <h2>Related Products</h2>
                </div>
              </div>
            </div>
            <div className="row">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  colClassName="col-lg-3 col-sm-6"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <SubscribeSection />
    </>
  );
};
