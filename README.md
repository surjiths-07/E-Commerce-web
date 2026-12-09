# PillowWorld – Full-Stack E-Commerce Web Application

PillowWorld is a complete, production-structured e-commerce web application built with **React + TypeScript + Vite + Tailwind CSS + Lucide React** on the frontend, **Node.js + Express + TypeScript** on the backend, and **MySQL (XAMPP / phpMyAdmin)** via `mysql2` for persistence.

The storefront UI preserves the visual identity, typography (`Poppins` + `Rubik`), color palette (`#B08EAD` dusty mauve, `#4B3049` deep plum, `#795376` muted plum, `#F4EDF2` soft lavender tint), layout structure, and assets of the provided **PillowMart** template.

---

## Project Structure

```text
E-Commerce web/
├── frontend/                   # React + TypeScript + Vite + Tailwind CSS + PillowMart CSS/assets
│   ├── public/
│   │   ├── css/                # PillowMart template stylesheets & Bootstrap grid
│   │   ├── fonts/              # Flaticon, FontAwesome, Themify icon fonts
│   │   ├── img/                # PillowMart template images, icons, overlays
│   │   └── webfonts/
│   └── src/
│       ├── components/         # Header, Footer, ProductCard, ConfirmDialog, ProtectedRoute
│       ├── context/            # AuthContext, CartContext, ToastContext
│       ├── layouts/            # MainLayout (storefront), AdminLayout (dashboard)
│       ├── pages/              # Home, Products, ProductDetail, Cart, Checkout, Orders, Auth
│       │   └── admin/          # AdminDashboard, AdminProducts, AdminCategories, AdminOrders, AdminCustomers
│       ├── services/           # Axios client with HTTP-only cookies + CSRF header
│       ├── types/              # Shared TypeScript interfaces
│       └── utils/              # Currency, date, and status formatting helpers
├── backend/                    # Express + TypeScript REST API
│   └── src/
│       ├── config/             # Environment loader & mysql2 connection pool / transaction helper
│       ├── controllers/        # Route request/response handlers
│       ├── database/           # CLI-only secure admin provisioning script (seedAdmin.ts)
│       ├── middleware/         # JWT cookie auth, RBAC, CSRF protection, rate limiter, error handler
│       ├── routes/             # Modular Express routers (/api/auth, /products, /categories, /cart, /orders, /admin)
│       ├── services/           # Business logic & transactional MySQL queries
│       ├── tests/              # End-to-end integration test suite (integration.ts)
│       ├── types/              # Backend TypeScript interfaces
│       ├── utils/              # AppError, asyncHandler, cookie helpers, sanitizers
│       └── validators/         # Zod request validation schemas
├── database/
│   └── database.sql            # Idempotent MySQL schema (CREATE IF NOT EXISTS + INSERT IGNORE)
├── _template/                  # Extracted PillowMart template reference (unmodified original)
├── .env.example                # Placeholder environment configuration
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** 18+ (verified on v24.18.0) and **npm**
- **XAMPP** (Apache + MySQL running on port `3306`)
- **phpMyAdmin** (optional, for graphical SQL import and database inspection)

---

## Installation & Setup

### 1. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `backend/.env` and customize values as needed:

```bash
cp .env.example backend/.env
```

Key variables in `backend/.env`:
- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_USER=root`
- `DB_PASSWORD=` (empty by default in XAMPP)
- `DB_NAME=shopsphere_db`
- `JWT_SECRET=<strong-random-secret>`
- `CLIENT_URL=http://localhost:5173`
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (used only by the CLI provisioning script)

> **Security Note:** Never commit `backend/.env` or expose database/JWT secrets in frontend code.

### 3. XAMPP & phpMyAdmin Database Setup

1. Open **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. Open **phpMyAdmin** in your browser (`http://localhost/phpmyadmin`).
3. Click the **Import** tab at the top (or open the **SQL** tab).
4. Choose `database/database.sql` and click **Go / Import**.
   - `database.sql` safely creates `shopsphere_db` using `CREATE DATABASE IF NOT EXISTS`, creates all required tables (`users`, `password_reset_tokens`, `categories`, `products`, `cart_items`, `addresses`, `orders`, `order_items`, `payments`) with foreign keys and indexes, and inserts initial catalog data via `INSERT IGNORE` without dropping or overwriting existing data.

Alternatively, import from terminal:

```powershell
Get-Content -Raw .\database\database.sql | C:\xampp\mysql\bin\mysql.exe -u root
```

### 4. Admin Account Provisioning (Backend CLI Only)

Public registration (`POST /api/auth/register`) strictly creates `customer` accounts and rejects/ignores any role escalation. Provision the administrator account using the backend-only setup script:

```bash
cd backend
npm run seed:admin
```

This reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `backend/.env`, hashes the password with `bcrypt` (12 salt rounds), and inserts/updates the `admin` user in `shopsphere_db.users`.

---

## Local Execution Commands

### Development Mode (Two Terminals)

**Terminal 1 – Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 – Frontend Vite Dev Server (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

The Vite dev server proxies `/api/*` requests directly to `http://localhost:5000`.

### Production Builds

```bash
# Backend TypeScript compilation
cd backend
npm run build

# Frontend TypeScript check + Vite bundle
cd ../frontend
npm run build
```

### Integration Verification Suite

```bash
cd backend
npm run test:integration
```

---

## REST API Documentation

Base URL: `/api`

### Health
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifies API and MySQL database connectivity |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new customer (`role` locked to `customer`); sets HTTP-only JWT cookie + CSRF cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user with email & password; sets HTTP-only JWT cookie + CSRF cookie |
| `POST` | `/api/auth/logout` | Public | Clears auth & CSRF cookies |
| `GET` | `/api/auth/me` | Auth | Returns current authenticated user |
| `POST` | `/api/auth/forgot-password` | Public | Generates hashed password reset token with 30-min expiry |
| `POST` | `/api/auth/reset-password` | Public | Verifies reset token & updates password hash |

### Categories (`/api/categories`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Public | List all categories with active product counts |
| `POST` | `/api/categories` | Admin | Create category (`name`, optional `slug`, `description`) |
| `PUT` | `/api/categories/:id` | Admin | Update category |
| `DELETE` | `/api/categories/:id` | Admin | Delete category (blocked with `409` if products exist) |

### Products (`/api/products`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Public | Paginated catalog with `search`, `category`, `minPrice`, `maxPrice`, `sort` (`popular`, `price_asc`, `price_desc`, `rating`, `newest`), `featured`, `inStock` |
| `GET` | `/api/products/:id` | Public | Single product details + related products |
| `POST` | `/api/products` | Admin | Create product |
| `PUT` | `/api/products/:id` | Admin | Update product / stock quantity |
| `DELETE` | `/api/products/:id` | Admin | Delete product (preserves historical `order_items` snapshots via `ON DELETE SET NULL`) |

### Shopping Cart (`/api/cart`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/cart` | Customer/Admin | Fetch persistent cart with server-calculated subtotals, discounts, shipping, and stock checks |
| `POST` | `/api/cart` | Customer/Admin | Add item (`product_id`, `quantity`) with backend stock validation |
| `PUT` | `/api/cart/:id` | Customer/Admin | Update cart item quantity with ownership & stock checks |
| `DELETE` | `/api/cart/:id` | Customer/Admin | Remove item from cart |

### Orders (`/api/orders`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | Customer/Admin | Create Cash-on-Delivery (`COD`) order inside MySQL transaction (`FOR UPDATE` stock lock, order/items/address/payment creation, stock decrement, cart clear) |
| `GET` | `/api/orders` | Customer/Admin | Paginated order history for the logged-in user |
| `GET` | `/api/orders/:id` | Owner/Admin | Detailed order + items + address + payment (enforces ownership check) |
| `PUT` | `/api/orders/:id/status` | Owner/Admin | Customers may cancel `Pending`/`Confirmed` orders (atomically restores stock); admins may transition across `Pending`, `Confirmed`, `Processing`, `Shipped`, `Delivered`, `Cancelled` |

### Admin (`/api/admin`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Admin | KPI totals, 14-day sales analytics, status breakdown, low-stock alerts (`<= 5`), recent orders |
| `GET` | `/api/admin/users` | Admin | Searchable paginated user directory with order counts & spend totals |
| `GET` | `/api/admin/orders` | Admin | Searchable, status-filterable paginated list of all orders |

---

## Testing & Verification Report

### Build Verification
- **Backend TypeScript Build (`npm run build`)**: Passed with 0 errors (`tsc`).
- **Frontend Production Build (`npm run build`)**: Passed with 0 errors (`tsc -b && vite build`).

### Automated Integration Testing (`npm run test:integration`)
Executed against live local Express server and XAMPP MySQL `shopsphere_db`:
- **Database connectivity & health check**: Passed (`GET /api/health` -> `200 OK`, `database: "connected"`).
- **Customer registration & role enforcement**: Passed (duplicate email returns `409`; attempting `role: "admin"` on registration still provisions `customer`).
- **Authentication lifecycle**: Passed (`POST /api/auth/register`, `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/login` with HTTP-only JWT + CSRF cookies).
- **RBAC authorization**: Passed (customer receives `403` on `/api/admin/*` and `POST /api/products`; unauthenticated receives `401`).
- **Category & Product CRUD + Search/Filter**: Passed (`POST`, `GET`, `PUT`, `DELETE`, keyword search, price range filter, sorting).
- **Cart & Stock validation**: Passed (over-stock quantity rejected with `400 INSUFFICIENT_STOCK`; subtotal and free-shipping threshold verified).
- **Checkout MySQL Transaction Rollback**: Passed (when stock dropped below cart quantity before checkout, `POST /api/orders` returned `409 INSUFFICIENT_STOCK` and rolled back cleanly without creating an order or clearing cart).
- **Checkout, Stock Reduction, Ownership Isolation & Cancellation Restore**: Passed (successful COD checkout reduced stock from `1` to `0`; cross-customer order read returned `403`; customer cancellation restored stock back to `1`).
- **Admin Order Fulfillment & Analytics**: Passed (order transitioned `Pending -> Confirmed -> Processing -> Shipped -> Delivered`, updating `payments.status` to `paid`; dashboard analytics & user directory returned accurate data).

### Live HTTP Proxy & Asset Verification
- Verified `http://localhost:5173/` (`200`), `http://localhost:5173/api/health` (`200`), `http://localhost:5173/api/products?limit=3` (`200`), `http://localhost:5173/css/style.css` (`200`), and `http://localhost:5173/img/banner.png` (`200`).

### Browser DevTools Interactive Check
- **Not tested in live Chrome DevTools** because Chrome remote debugging (`DevToolsActivePort`) was not active on the host environment during verification. Interactive UI clicks, responsive layout rendering across mobile/tablet/desktop viewports, and visual styling should be inspected locally in Chrome after starting `npm run dev` in both `backend` and `frontend`.
