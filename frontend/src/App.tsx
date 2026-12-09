import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { AdminLayout } from './layouts/AdminLayout';
import { MainLayout } from './layouts/MainLayout';
import { AboutPage } from './pages/AboutPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { ContactPage } from './pages/ContactPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { RegisterPage } from './pages/RegisterPage';

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              {/* Storefront & Customer Routes */}
              <Route
                path="/"
                element={
                  <MainLayout>
                    <HomePage />
                  </MainLayout>
                }
              />
              <Route
                path="/about"
                element={
                  <MainLayout>
                    <AboutPage />
                  </MainLayout>
                }
              />
              <Route
                path="/contact"
                element={
                  <MainLayout>
                    <ContactPage />
                  </MainLayout>
                }
              />
              <Route
                path="/products"
                element={
                  <MainLayout>
                    <ProductsPage />
                  </MainLayout>
                }
              />
              <Route
                path="/products/:id"
                element={
                  <MainLayout>
                    <ProductDetailPage />
                  </MainLayout>
                }
              />
              <Route
                path="/login"
                element={
                  <MainLayout>
                    <LoginPage />
                  </MainLayout>
                }
              />
              <Route
                path="/register"
                element={
                  <MainLayout>
                    <RegisterPage />
                  </MainLayout>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <MainLayout>
                    <ForgotPasswordPage />
                  </MainLayout>
                }
              />

              {/* Protected Customer Routes */}
              <Route
                path="/cart"
                element={
                  <MainLayout>
                    <ProtectedRoute>
                      <CartPage />
                    </ProtectedRoute>
                  </MainLayout>
                }
              />
              <Route
                path="/checkout"
                element={
                  <MainLayout>
                    <ProtectedRoute>
                      <CheckoutPage />
                    </ProtectedRoute>
                  </MainLayout>
                }
              />
              <Route
                path="/confirmation/:id"
                element={
                  <MainLayout>
                    <ProtectedRoute>
                      <ConfirmationPage />
                    </ProtectedRoute>
                  </MainLayout>
                }
              />
              <Route
                path="/orders"
                element={
                  <MainLayout>
                    <ProtectedRoute>
                      <OrdersPage />
                    </ProtectedRoute>
                  </MainLayout>
                }
              />
              <Route
                path="/orders/:id"
                element={
                  <MainLayout>
                    <ProtectedRoute>
                      <OrderDetailPage />
                    </ProtectedRoute>
                  </MainLayout>
                }
              />

              {/* Protected Admin Dashboard Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="customers" element={<AdminCustomersPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
