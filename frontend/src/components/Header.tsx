import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingCart,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { Category } from '../types';

export const Header: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [isSticky, setIsSticky] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const onScroll = () => {
      setIsSticky(window.scrollY > 50);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    api
      .get<{ success: boolean; data: Category[] }>('/categories')
      .then((res) => setCategories(res.data.data))
      .catch(() => setCategories([]));
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    setMobileOpen(false);
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    showToast('You have been logged out.', 'info');
    navigate('/');
  };

  return (
    <header className={`main_menu home_menu ${isSticky ? 'menu_fixed animated fadeInDown' : ''}`}>
      <div className="container">
        <div className="row align-items-center justify-content-center">
          <div className="col-lg-12">
            <nav className="navbar navbar-expand-lg navbar-light">
              <Link className="navbar-brand flex items-center gap-2.5" to="/">
                <img
                  src="/img/favicon.png"
                  alt="PillowWorld"
                  className="w-8 h-8 object-contain"
                />
                <span className="font-heading text-2xl font-bold tracking-tight text-[#4B3049]">
                  Pillow<span className="text-[#B08EAD]">World</span>
                </span>
              </Link>

              <button
                className="navbar-toggler border-0"
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label="Toggle navigation"
              >
                <span className="menu_icon">
                  {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </span>
              </button>

              <div
                className={`${
                  mobileOpen ? 'block' : 'hidden'
                } lg:flex navbar-collapse main-menu-item justify-center`}
                id="navbarSupportedContent"
              >
                <ul className="navbar-nav items-start lg:items-center">
                  <li className="nav-item">
                    <NavLink
                      className={({ isActive }) =>
                        `nav-link ${isActive ? 'active_color font-medium' : ''}`
                      }
                      to="/"
                      onClick={() => setMobileOpen(false)}
                    >
                      Home
                    </NavLink>
                  </li>
                  <li className="nav-item">
                    <NavLink
                      className={({ isActive }) =>
                        `nav-link ${isActive ? 'active_color font-medium' : ''}`
                      }
                      to="/about"
                      onClick={() => setMobileOpen(false)}
                    >
                      About
                    </NavLink>
                  </li>
                  <li className="nav-item dropdown">
                    <NavLink
                      className={({ isActive }) =>
                        `nav-link dropdown-toggle ${isActive ? 'active_color font-medium' : ''}`
                      }
                      to="/products"
                      onClick={() => setMobileOpen(false)}
                    >
                      Product
                    </NavLink>
                    <div className="dropdown-menu">
                      <Link
                        className="dropdown-item"
                        to="/products"
                        onClick={() => setMobileOpen(false)}
                      >
                        All Products
                      </Link>
                      {categories.map((cat) => (
                        <Link
                          key={cat.id}
                          className="dropdown-item"
                          to={`/products?category=${encodeURIComponent(cat.slug)}`}
                          onClick={() => setMobileOpen(false)}
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </li>
                  <li className="nav-item dropdown">
                    <Link className="nav-link dropdown-toggle" to="/cart" onClick={(e) => e.preventDefault()}>
                      Pages
                    </Link>
                    <div className="dropdown-menu">
                      <Link
                        className="dropdown-item"
                        to="/cart"
                        onClick={() => setMobileOpen(false)}
                      >
                        Shopping Cart
                      </Link>
                      <Link
                        className="dropdown-item"
                        to="/checkout"
                        onClick={() => setMobileOpen(false)}
                      >
                        Product Checkout
                      </Link>
                      {isAuthenticated ? (
                        <Link
                          className="dropdown-item"
                          to="/orders"
                          onClick={() => setMobileOpen(false)}
                        >
                          My Orders
                        </Link>
                      ) : (
                        <>
                          <Link
                            className="dropdown-item"
                            to="/login"
                            onClick={() => setMobileOpen(false)}
                          >
                            Login
                          </Link>
                          <Link
                            className="dropdown-item"
                            to="/register"
                            onClick={() => setMobileOpen(false)}
                          >
                            Register
                          </Link>
                        </>
                      )}
                    </div>
                  </li>
                  <li className="nav-item">
                    <NavLink
                      className={({ isActive }) =>
                        `nav-link ${isActive ? 'active_color font-medium' : ''}`
                      }
                      to="/contact"
                      onClick={() => setMobileOpen(false)}
                    >
                      Contact
                    </NavLink>
                  </li>
                  {isAuthenticated && (
                    <li className="nav-item">
                      <NavLink
                        className={({ isActive }) =>
                          `nav-link ${isActive ? 'active_color font-medium' : ''}`
                        }
                        to="/orders"
                        onClick={() => setMobileOpen(false)}
                      >
                        Orders
                      </NavLink>
                    </li>
                  )}
                  {isAdmin && (
                    <li className="nav-item">
                      <NavLink
                        className={({ isActive }) =>
                          `nav-link ${isActive ? 'active_color font-medium' : ''}`
                        }
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                      >
                        Admin
                      </NavLink>
                    </li>
                  )}
                </ul>
              </div>

              <div className="hearer_icon d-flex align-items-center gap-4">
                <button
                  type="button"
                  id="search_1"
                  onClick={() => setSearchOpen((prev) => !prev)}
                  className="bg-transparent border-0 p-1 text-[#4B3049] hover:text-[#B08EAD] cursor-pointer transition"
                  aria-label="Toggle product search"
                >
                  <Search className="w-5 h-5" />
                </button>

                <Link
                  to="/cart"
                  className="ss-cart-link text-[#4B3049] hover:text-[#B08EAD] transition"
                  aria-label="Shopping cart"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {cart.summary.itemCount > 0 && (
                    <span className="ss-cart-badge">{cart.summary.itemCount}</span>
                  )}
                </Link>

                {isAuthenticated && user ? (
                  <div className="dropdown relative">
                    <button
                      type="button"
                      className="flex items-center gap-1.5 bg-[#F4EDF2] hover:bg-[#E4D3DF] text-[#4B3049] px-3 py-1.5 rounded-full border-0 text-sm font-medium cursor-pointer transition"
                    >
                      <UserIcon className="w-4 h-4" />
                      <span className="hidden sm:inline max-w-[110px] truncate">
                        {user.name.split(' ')[0]}
                      </span>
                    </button>
                    <div className="dropdown-menu dropdown-menu-right">
                      <div className="px-4 py-2 text-xs text-white/80 border-b border-white/20">
                        Signed in as <strong>{user.role}</strong>
                      </div>
                      <Link
                        className="dropdown-item flex items-center gap-2"
                        to="/orders"
                        onClick={() => setMobileOpen(false)}
                      >
                        <Package className="w-4 h-4" /> My Orders
                      </Link>
                      {isAdmin && (
                        <Link
                          className="dropdown-item flex items-center gap-2"
                          to="/admin"
                          onClick={() => setMobileOpen(false)}
                        >
                          <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="dropdown-item flex items-center gap-2 w-full text-left border-0 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    className="hidden sm:inline-flex items-center gap-1.5 bg-[#B08EAD] hover:bg-[#4B3049] text-white px-4 py-1.5 rounded-full text-sm font-medium transition"
                  >
                    <UserIcon className="w-4 h-4" />
                    <span>Sign In</span>
                  </Link>
                )}
              </div>
            </nav>
          </div>
        </div>
      </div>

      {searchOpen && (
        <div className="search_input block" id="search_input_box">
          <div className="container">
            <form
              onSubmit={handleSearchSubmit}
              className="d-flex justify-content-between search-inner items-center"
            >
              <input
                type="text"
                className="form-control py-3"
                id="search_input"
                placeholder="Search products, categories, or keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
              />
              <button type="submit" className="btn px-3 text-white bg-transparent border-0 cursor-pointer">
                <Search className="w-4 h-4 text-white" />
              </button>
              <button
                type="button"
                id="close_search"
                onClick={() => setSearchOpen(false)}
                className="bg-transparent border-0 text-white cursor-pointer p-2"
                title="Close Search"
                aria-label="Close Search"
              >
                <X className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
