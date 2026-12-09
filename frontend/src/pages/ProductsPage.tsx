import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { ClientReviewSection } from '../components/ClientReviewSection';
import { ProductCard } from '../components/ProductCard';
import { SubscribeSection } from '../components/SubscribeSection';
import { api } from '../services/api';
import { Category, Pagination, Product } from '../types';

export const ProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(true);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'popular';
  const inStock = searchParams.get('inStock') === 'true';
  const page = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    api
      .get<{ success: boolean; data: Category[] }>('/categories')
      .then((res) => setCategories(res.data.data))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (category) params.set('category', category);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (sort) params.set('sort', sort);
        if (inStock) params.set('inStock', 'true');
        params.set('page', String(page));
        params.set('limit', '8');

        const res = await api.get<{
          success: boolean;
          data: Product[];
          pagination: Pagination;
        }>(`/products?${params.toString()}`);

        if (active) {
          setProducts(res.data.data);
          setPagination(res.data.pagination);
        }
      } catch {
        if (active) {
          setError('Failed to fetch products. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchProducts();
    return () => {
      active = false;
    };
  }, [search, category, minPrice, maxPrice, sort, inStock, page]);

  const updateFilter = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === '') {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    });
    if (!('page' in updates)) {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter({ search: searchInput.trim() || null });
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchParams({});
  };

  return (
    <>
      <section className="breadcrumb_part">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="breadcrumb_iner">
                <h2>Product List</h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="product_list section_padding">
        <div className="container">
          <div className="row">
            {/* Sidebar matching PillowMart product_sidebar */}
            <div className="col-md-4 mb-8 md:mb-0">
              <div className="product_sidebar">
                <div className="single_sedebar">
                  <form onSubmit={handleSearchSubmit} className="relative">
                    <input
                      type="text"
                      placeholder="Search keyword"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="absolute right-6 top-1/2 -translate-y-1/2 bg-transparent border-0 text-[#4B3049] cursor-pointer"
                      aria-label="Search products"
                    >
                      <Search className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                {/* Category Filter */}
                <div className="single_sedebar">
                  <div className="select_option">
                    <button
                      type="button"
                      onClick={() => setCatOpen((o) => !o)}
                      className="select_option_list flex items-center justify-between cursor-pointer text-left"
                    >
                      <span>
                        Category{category ? `: ${category}` : ''}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${catOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {catOpen && (
                      <div className="select_option_dropdown space-y-2">
                        <p className="m-0">
                          <button
                            type="button"
                            onClick={() => updateFilter({ category: null })}
                            className={`bg-transparent border-0 p-0 cursor-pointer text-sm ${
                              !category ? 'font-semibold text-[#4B3049]' : 'text-[#795376]'
                            }`}
                          >
                            All Categories
                          </button>
                        </p>
                        {categories.map((cat) => (
                          <p className="m-0 flex items-center justify-between" key={cat.id}>
                            <button
                              type="button"
                              onClick={() => updateFilter({ category: cat.slug })}
                              className={`bg-transparent border-0 p-0 cursor-pointer text-sm ${
                                category === cat.slug || category === String(cat.id)
                                  ? 'font-semibold text-[#4B3049]'
                                  : 'text-[#795376]'
                              }`}
                            >
                              {cat.name}
                            </button>
                            <span className="text-xs text-[#795376]/80">
                              ({cat.product_count ?? 0})
                            </span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Price & Availability Filters */}
                <div className="single_sedebar">
                  <div className="bg-[#F4EDF2] rounded-[20px] p-5 space-y-4">
                    <div className="flex items-center gap-2 text-[#4B3049] font-medium text-sm">
                      <SlidersHorizontal className="w-4 h-4" />
                      <span>Price &amp; Sorting</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs text-[#795376] mb-1">Min ($)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={minPrice}
                          onChange={(e) =>
                            updateFilter({ minPrice: e.target.value || null })
                          }
                          className="!bg-white !rounded-lg !px-3 !py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#795376] mb-1">Max ($)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="1000"
                          value={maxPrice}
                          onChange={(e) =>
                            updateFilter({ maxPrice: e.target.value || null })
                          }
                          className="!bg-white !rounded-lg !px-3 !py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[#795376] mb-1">Sort By</label>
                      <select
                        value={sort}
                        onChange={(e) => updateFilter({ sort: e.target.value })}
                        className="w-full bg-white border border-[#E4D3DF] rounded-lg px-3 py-2 text-sm text-[#4B3049] outline-none"
                      >
                        <option value="popular">Popularity</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                        <option value="rating">Customer Rating</option>
                        <option value="newest">Newest Arrivals</option>
                      </select>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-[#4B3049] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={inStock}
                        onChange={(e) =>
                          updateFilter({ inStock: e.target.checked ? 'true' : null })
                        }
                        className="w-4 h-4 accent-[#B08EAD]"
                      />
                      <span>In stock only</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-full border border-[#B08EAD] bg-white text-[#4B3049] text-sm font-medium hover:bg-[#B08EAD] hover:text-white transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Filters</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Product Grid */}
            <div className="col-md-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-[#F4EDF2]">
                <p className="m-0 text-sm text-[#795376]">
                  Showing <strong>{products.length}</strong> of{' '}
                  <strong>{pagination.total}</strong> products
                  {search ? ` for "${search}"` : ''}
                </p>
                {category && (
                  <span className="inline-flex items-center gap-2 bg-[#F4EDF2] text-[#4B3049] text-xs font-medium px-3 py-1 rounded-full">
                    Category: {category}
                    <button
                      type="button"
                      onClick={() => updateFilter({ category: null })}
                      className="bg-transparent border-0 text-[#4B3049] cursor-pointer p-0 font-bold"
                    >
                      ×
                    </button>
                  </span>
                )}
              </div>

              {error ? (
                <div className="bg-[#F4EDF2] rounded-xl p-8 text-center">
                  <p className="text-[#4B3049] mb-4">{error}</p>
                  <button
                    type="button"
                    onClick={() => updateFilter({ page: String(page) })}
                    className="btn_3 cursor-pointer"
                  >
                    Try Again
                  </button>
                </div>
              ) : loading ? (
                <div className="row">
                  {[1, 2, 3, 4].map((n) => (
                    <div className="col-lg-6 col-sm-6 mb-8" key={n}>
                      <div className="h-80 bg-[#F4EDF2] rounded-lg animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="bg-[#F4EDF2] rounded-xl p-10 text-center">
                  <h3 className="text-xl text-[#4B3049] mb-2">No matching products found</h3>
                  <p className="text-sm text-[#795376] mb-5">
                    Try adjusting your keyword search, category, or price range.
                  </p>
                  <button type="button" onClick={handleReset} className="btn_3 cursor-pointer">
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className="product_list">
                    <div className="row">
                      {products.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          colClassName="col-lg-6 col-sm-6"
                        />
                      ))}
                    </div>

                    {pagination.totalPages > 1 && (
                      <div className="load_more_btn flex items-center justify-center gap-3 mt-6">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => updateFilter({ page: String(page - 1) })}
                          className="btn_3 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Previous
                        </button>
                        <span className="text-sm text-[#4B3049] font-medium px-3">
                          Page {pagination.page} of {pagination.totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={page >= pagination.totalPages}
                          onClick={() => updateFilter({ page: String(page + 1) })}
                          className="btn_3 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <ClientReviewSection />
      <SubscribeSection />
    </>
  );
};
