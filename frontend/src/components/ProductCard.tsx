import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { Product } from '../types';
import { formatCurrency } from '../utils/format';

interface ProductCardProps {
  product: Product;
  colClassName?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  colClassName = 'col-lg-4 col-sm-6',
}) => {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [adding, setAdding] = useState(false);

  const effectivePrice = product.discount_price ?? product.price;
  const hasDiscount =
    product.discount_price !== null && product.discount_price < product.price;
  const primaryImage = product.images[0] || '/img/product/product_list_1.png';
  const outOfStock = product.stock_quantity <= 0;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (outOfStock) return;
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart.', 'info');
      navigate('/login', { state: { from: location } });
      return;
    }
    setAdding(true);
    try {
      await addToCart(product.id, 1);
      showToast(`Added "${product.name}" to cart.`, 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Unable to add item to cart'), 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className={colClassName}>
      <div className="single_product_item">
        <div className="single_product_item_thumb relative overflow-hidden rounded-lg group">
          <Link to={`/products/${product.id}`}>
            <img src={primaryImage} alt={product.name} className="img-fluid" />
          </Link>
          {hasDiscount && (
            <span className="absolute top-3 left-3 bg-[#4B3049] text-white text-xs font-medium px-2.5 py-1 rounded-full">
              Sale
            </span>
          )}
          {outOfStock ? (
            <span className="absolute top-3 right-3 bg-rose-600 text-white text-xs font-medium px-2.5 py-1 rounded-full">
              Out of Stock
            </span>
          ) : product.stock_quantity <= 5 ? (
            <span className="absolute top-3 right-3 bg-amber-500 text-white text-xs font-medium px-2.5 py-1 rounded-full">
              Only {product.stock_quantity} left
            </span>
          ) : null}
        </div>

        <div className="flex items-center justify-between mt-3 text-xs text-[#795376]">
          <span>{product.category_name || 'Collection'}</span>
          <span className="inline-flex items-center gap-1 text-[#4B3049] font-medium">
            <Star className="w-3.5 h-3.5 fill-[#B08EAD] text-[#B08EAD]" />
            {Number(product.rating).toFixed(1)} ({product.rating_count})
          </span>
        </div>

        <h3 className="mt-2">
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h3>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex items-baseline gap-2">
            <p className="m-0 font-semibold text-[#4B3049]">
              {formatCurrency(effectivePrice)}
            </p>
            {hasDiscount && (
              <span className="text-sm line-through text-[#795376]/70">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={outOfStock || adding}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[#B08EAD] text-[#4B3049] bg-white hover:bg-[#B08EAD] hover:text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{outOfStock ? 'Sold Out' : adding ? 'Adding...' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
