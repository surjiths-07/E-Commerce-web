import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClientReviewSection } from '../components/ClientReviewSection';
import { FeatureSection } from '../components/FeatureSection';
import { ProductCard } from '../components/ProductCard';
import { SubscribeSection } from '../components/SubscribeSection';
import { api } from '../services/api';
import { Product } from '../types';
import { formatCurrency } from '../utils/format';

export const HomePage: React.FC = () => {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHomeProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const [featRes, trendRes] = await Promise.all([
        api.get<{ success: boolean; data: Product[] }>('/products?featured=true&limit=3'),
        api.get<{ success: boolean; data: Product[] }>('/products?sort=popular&limit=6'),
      ]);
      setFeaturedProducts(featRes.data.data);
      setTrendingProducts(trendRes.data.data);
    } catch {
      setError('Unable to load storefront catalog. Please check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomeProducts();
  }, []);

  return (
    <>
      {/* Banner part matching PillowMart index.html */}
      <section className="banner_part">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-md-5">
              <div className="banner_text">
                <div className="banner_text_iner">
                  <h1>Curated everyday essentials</h1>
                  <p>
                    Thoughtfully designed comfort, home, and lifestyle goods crafted for serene
                    modern living.
                  </p>
                  <Link to="/products" className="btn_1">
                    shop now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="banner_img">
          <img src="/img/banner.png" alt="PillowWorld Featured" className="img-fluid" />
          <img
            src="/img/banner_pattern.png"
            alt="Decorative pattern"
            className="pattern_img img-fluid"
          />
        </div>
      </section>

      {/* Featured alternating showcase matching single_product_list */}
      <section className="single_product_list">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              {error && (
                <div className="bg-[#F4EDF2] border border-[#B08EAD] rounded-xl p-6 text-center mb-10">
                  <p className="text-[#4B3049] mb-3">{error}</p>
                  <button type="button" onClick={loadHomeProducts} className="btn_3 cursor-pointer">
                    Retry
                  </button>
                </div>
              )}

              {loading
                ? [1, 2, 3].map((idx) => (
                    <div key={idx} className="single_product_iner animate-pulse">
                      <div className="row align-items-center justify-content-between">
                        <div className="col-lg-6 col-sm-6">
                          <div className="h-80 bg-[#F4EDF2] rounded-lg" />
                        </div>
                        <div className="col-lg-5 col-sm-6 space-y-4">
                          <div className="h-5 w-32 bg-[#F4EDF2] rounded" />
                          <div className="h-10 w-3/4 bg-[#F4EDF2] rounded" />
                          <div className="h-12 w-40 bg-[#F4EDF2] rounded" />
                        </div>
                      </div>
                    </div>
                  ))
                : featuredProducts.map((product) => {
                    const effectivePrice = product.discount_price ?? product.price;
                    const primaryImage =
                      product.images[0] || '/img/single_product_1.png';
                    return (
                      <div className="single_product_iner" key={product.id}>
                        <div className="row align-items-center justify-content-between">
                          <div className="col-lg-6 col-sm-6">
                            <div className="single_product_img">
                              <img
                                src={primaryImage}
                                className="img-fluid ss-featured-img rounded-md"
                                alt={product.name}
                              />
                              <img
                                src="/img/product_overlay.png"
                                alt=""
                                className="product_overlay img-fluid"
                              />
                            </div>
                          </div>
                          <div className="col-lg-5 col-sm-6">
                            <div className="single_product_content">
                              <h5>Started from {formatCurrency(effectivePrice)}</h5>
                              <h2>
                                <Link to={`/products/${product.id}`}>{product.name}</Link>
                              </h2>
                              <Link to={`/products/${product.id}`} className="btn_3">
                                Explore Now
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
            </div>
          </div>
        </div>
      </section>

      {/* Trending Items Grid */}
      <section className="trending_items">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="section_tittle text-center">
                <h2>Trending Items</h2>
              </div>
            </div>
          </div>
          <div className="row">
            {loading
              ? [1, 2, 3, 4, 5, 6].map((idx) => (
                  <div className="col-lg-4 col-sm-6 mb-10" key={idx}>
                    <div className="h-80 bg-white rounded-lg animate-pulse" />
                  </div>
                ))
              : trendingProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    colClassName="col-lg-4 col-sm-6"
                  />
                ))}
          </div>
          <div className="text-center mt-4">
            <Link to="/products" className="btn_1">
              View Full Catalog
            </Link>
          </div>
        </div>
      </section>

      <ClientReviewSection />
      <FeatureSection />
      <SubscribeSection />
    </>
  );
};
