import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products & Stock', icon: Package, end: false },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree, end: false },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, end: false },
  { to: '/admin/customers', label: 'Customers', icon: Users, end: false },
];

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast('Signed out from admin session.', 'info');
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-[#fbf9ff]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#4B3049] text-white flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-6 py-5 border-b border-white/15 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-white no-underline">
            <img src="/img/favicon.png" alt="PillowWorld" className="w-7 h-7" />
            <span className="font-heading text-xl font-bold tracking-tight">
              Pillow<span className="text-[#E4D3DF]">World</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden bg-transparent border-0 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-4 border-b border-white/10">
          <p className="text-xs uppercase tracking-wider text-[#E4D3DF] m-0">Admin Console</p>
          <p className="text-sm font-medium text-white m-0 mt-1 truncate">{user?.name}</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition no-underline ${
                  isActive
                    ? 'bg-[#B08EAD] text-white shadow-sm'
                    : 'text-[#E4D3DF] hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/15 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-4 py-2 rounded-lg text-sm text-[#E4D3DF] hover:bg-white/10 hover:text-white transition no-underline"
          >
            <Store className="w-4 h-4" />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2 rounded-lg text-sm text-[#E4D3DF] hover:bg-rose-500/20 hover:text-white bg-transparent border-0 cursor-pointer transition text-left"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#E4D3DF] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden bg-[#F4EDF2] border-0 p-2 rounded-lg text-[#4B3049] cursor-pointer"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-[#4B3049] m-0">
              PillowWorld Administration
            </h1>
          </div>
          <Link
            to="/products"
            className="text-xs font-medium px-3.5 py-2 rounded-full bg-[#F4EDF2] text-[#4B3049] hover:bg-[#B08EAD] hover:text-white transition"
          >
            Browse Live Catalog
          </Link>
        </header>

        <main className="flex-1 p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
