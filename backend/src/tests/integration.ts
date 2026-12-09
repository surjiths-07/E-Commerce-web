import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app';
import { pool, testDatabaseConnection } from '../config/db';
import '../config/env';

interface ApiResponse<T = any> {
  status: number;
  headers: http.IncomingHttpHeaders;
  cookies: Record<string, string>;
  body: {
    success: boolean;
    data?: T;
    pagination?: any;
    error?: { code: string; message: string };
  };
}

class TestClient {
  private baseUrl: string;
  private cookieJar: Record<string, string> = {};

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private cookieHeader(): string {
    return Object.entries(this.cookieJar)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  private storeCookies(setCookieHeaders: string[] | undefined) {
    if (!setCookieHeaders) return;
    for (const raw of setCookieHeaders) {
      const [pair] = raw.split(';');
      const eqIdx = pair.indexOf('=');
      if (eqIdx > 0) {
        const key = pair.slice(0, eqIdx).trim();
        const val = pair.slice(eqIdx + 1).trim();
        if (val === '') {
          delete this.cookieJar[key];
        } else {
          this.cookieJar[key] = val;
        }
      }
    }
  }

  async request<T = any>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const cookieStr = this.cookieHeader();
    if (cookieStr) {
      headers['Cookie'] = cookieStr;
    }
    if (this.cookieJar['shopsphere_csrf']) {
      headers['X-CSRF-Token'] = this.cookieJar['shopsphere_csrf'];
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const setCookies =
      typeof (res.headers as any).getSetCookie === 'function'
        ? (res.headers as any).getSetCookie()
        : [];
    this.storeCookies(setCookies);

    const parsedBody = await res.json();
    return {
      status: res.status,
      headers: Object.fromEntries(res.headers.entries()),
      cookies: { ...this.cookieJar },
      body: parsedBody,
    };
  }
}

async function runTests() {
  console.log('--- PillowWorld Integration Verification Suite ---');
  await testDatabaseConnection();
  console.log('[PASS] 1. MySQL database connectivity verified');

  const app = createApp();
  const server = app.listen(0);
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind ephemeral test port');
  }
  const baseUrl = `http://127.0.0.1:${address.port}/api`;

  const ts = Date.now();
  const customerEmail = `test-customer-${ts}@shopsphere.test`;
  const customer2Email = `test-customer2-${ts}@shopsphere.test`;
  const customerPass = 'TestPass123!';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@shopsphere.local';
  const adminPass = process.env.ADMIN_PASSWORD || 'Admin@ShopSphere2026!';

  let createdCategoryId: number | null = null;
  let createdProductId: number | null = null;
  let createdOrder1Id: number | null = null;
  let createdOrder2Id: number | null = null;
  let customer1Id: number | null = null;
  let customer2Id: number | null = null;

  try {
    const guest = new TestClient(baseUrl);
    const customer = new TestClient(baseUrl);
    const customer2 = new TestClient(baseUrl);
    const admin = new TestClient(baseUrl);

    // 2. Health check
    const health = await guest.request('GET', '/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.data.database, 'connected');
    console.log('[PASS] 2. GET /api/health returns connected status');

    // 3. Customer Registration (and verify role cannot be escalated to admin)
    const regRes = await customer.request('POST', '/auth/register', {
      name: 'Test Customer One',
      email: customerEmail,
      password: customerPass,
      role: 'admin',
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.data.user.role, 'customer');
    assert.ok(regRes.cookies['shopsphere_token'], 'HTTP-only auth cookie should be set');
    customer1Id = regRes.body.data.user.id;
    console.log('[PASS] 3. Customer registration + forced customer role + cookie issuance');

    // Duplicate email rejected
    const dupReg = await guest.request('POST', '/auth/register', {
      name: 'Dup User',
      email: customerEmail,
      password: customerPass,
    });
    assert.equal(dupReg.status, 409);

    // Register second customer for ownership checks
    const reg2Res = await customer2.request('POST', '/auth/register', {
      name: 'Test Customer Two',
      email: customer2Email,
      password: customerPass,
    });
    assert.equal(reg2Res.status, 201);
    customer2Id = reg2Res.body.data.user.id;

    // 4. Logout, Login, Me, Forgot/Reset Password
    const meRes = await customer.request('GET', '/auth/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.email, customerEmail);

    const logoutRes = await customer.request('POST', '/auth/logout');
    assert.equal(logoutRes.status, 200);

    const unauthMe = await customer.request('GET', '/auth/me');
    assert.equal(unauthMe.status, 401);

    const forgotRes = await guest.request('POST', '/auth/forgot-password', {
      email: customerEmail,
    });
    assert.equal(forgotRes.status, 200);
    const devToken = forgotRes.body.data.devResetToken;
    assert.ok(devToken, 'Dev reset token generated');

    const newPass = 'ResetPass456!';
    const resetRes = await guest.request('POST', '/auth/reset-password', {
      token: devToken,
      password: newPass,
    });
    assert.equal(resetRes.status, 200);

    const loginRes = await customer.request('POST', '/auth/login', {
      email: customerEmail,
      password: newPass,
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.data.user.email, customerEmail);
    console.log('[PASS] 4. Auth lifecycle (me, logout, forgot/reset password, login)');

    // 5. Admin Authentication & Authorization
    const forbiddenAdmin = await customer.request('GET', '/admin/dashboard');
    assert.equal(forbiddenAdmin.status, 403);
    const forbiddenProdCreate = await customer.request('POST', '/products', {
      category_id: 1,
      name: 'Unauthorized',
      description: 'Should fail with 403 forbidden',
      price: 10,
      images: ['/img/single_product_1.png'],
      stock_quantity: 5,
    });
    assert.equal(forbiddenProdCreate.status, 403);

    const adminLogin = await admin.request('POST', '/auth/login', {
      email: adminEmail,
      password: adminPass,
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.body.data.user.role, 'admin');
    console.log('[PASS] 5. Admin login & RBAC enforcement verified');

    // 6. Category Management
    const catCreate = await admin.request('POST', '/categories', {
      name: `Integration Cat ${ts}`,
      description: 'Temporary integration test category',
    });
    assert.equal(catCreate.status, 201);
    createdCategoryId = catCreate.body.data.id;

    const catUpdate = await admin.request('PUT', `/categories/${createdCategoryId}`, {
      description: 'Updated integration description',
    });
    assert.equal(catUpdate.status, 200);
    assert.equal(catUpdate.body.data.description, 'Updated integration description');
    console.log('[PASS] 6. Category create & update verified');

    // 7. Product Management & Search/Filter
    const prodCreate = await admin.request('POST', '/products', {
      category_id: createdCategoryId,
      name: `Integration Pillow ${ts}`,
      description: 'Ergonomic integration test pillow for full-stack checkout verification.',
      price: 50,
      discount_price: 40,
      images: ['/img/single_product_1.png', '/img/single_product_2.png'],
      stock_quantity: 3,
      featured: true,
    });
    assert.equal(prodCreate.status, 201);
    createdProductId = prodCreate.body.data.id;

    const searchRes = await guest.request(
      'GET',
      `/products?search=${encodeURIComponent(`Integration Pillow ${ts}`)}&minPrice=30&maxPrice=45&sort=price_asc`
    );
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].id, createdProductId);

    const detailRes = await guest.request('GET', `/products/${createdProductId}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.product.id, createdProductId);
    console.log('[PASS] 7. Product CRUD, search, price filter, and detail verified');

    // 8. Cart Operations & Stock Validation
    const overStockCart = await customer.request('POST', '/cart', {
      product_id: createdProductId,
      quantity: 10,
    });
    assert.equal(overStockCart.status, 400);
    assert.equal(overStockCart.body.error?.code, 'INSUFFICIENT_STOCK');

    const addCartRes = await customer.request('POST', '/cart', {
      product_id: createdProductId,
      quantity: 2,
    });
    assert.equal(addCartRes.status, 200);
    assert.equal(addCartRes.body.data.items.length, 1);
    assert.equal(addCartRes.body.data.summary.subtotal, 80); // 2 * $40
    const cartItemId = addCartRes.body.data.items[0].id;

    const updateCartRes = await customer.request('PUT', `/cart/${cartItemId}`, {
      quantity: 3,
    });
    assert.equal(updateCartRes.status, 200);
    assert.equal(updateCartRes.body.data.summary.subtotal, 120);
    assert.equal(updateCartRes.body.data.summary.shippingFee, 0); // Free over $100
    console.log('[PASS] 8. Cart persistence, stock guard, and shipping calc verified');

    // 9. Transaction Rollback Verification when stock drops before checkout
    await admin.request('PUT', `/products/${createdProductId}`, {
      stock_quantity: 1,
    });

    const failedCheckout = await customer.request('POST', '/orders', {
      full_name: 'Test Customer One',
      phone: '555-0100',
      address_line1: '100 Test Lane',
      city: 'Austin',
      state: 'TX',
      postal_code: '78701',
      country: 'United States',
      payment_method: 'COD',
    });
    assert.equal(failedCheckout.status, 409);
    assert.equal(failedCheckout.body.error?.code, 'INSUFFICIENT_STOCK');

    // Verify stock stayed 1 and cart was not wiped (clean rollback)
    const afterRollbackProd = await guest.request('GET', `/products/${createdProductId}`);
    assert.equal(afterRollbackProd.body.data.product.stock_quantity, 1);
    console.log('[PASS] 9. Checkout MySQL transaction rollback on insufficient stock verified');

    // 10. Successful Checkout, Stock Reduction, and Customer Cancellation (Stock Restore)
    await customer.request('PUT', `/cart/${cartItemId}`, { quantity: 1 });
    const order1Res = await customer.request('POST', '/orders', {
      full_name: 'Test Customer One',
      phone: '555-0100',
      address_line1: '100 Test Lane',
      city: 'Austin',
      state: 'TX',
      postal_code: '78701',
      country: 'United States',
      payment_method: 'COD',
    });
    assert.equal(order1Res.status, 201);
    createdOrder1Id = order1Res.body.data.id;
    assert.equal(order1Res.body.data.status, 'Pending');
    assert.equal(order1Res.body.data.payment_method, 'COD');
    assert.equal(order1Res.body.data.total, 50); // $40 + $10 flat shipping

    const postOrderProd = await guest.request('GET', `/products/${createdProductId}`);
    assert.equal(postOrderProd.body.data.product.stock_quantity, 0);

    // Ownership isolation check
    const crossCustomerRead = await customer2.request('GET', `/orders/${createdOrder1Id}`);
    assert.equal(crossCustomerRead.status, 403);

    // Customer cancellation restores stock from 0 back to 1
    const cancelRes = await customer.request('PUT', `/orders/${createdOrder1Id}/status`, {
      status: 'Cancelled',
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.data.status, 'Cancelled');
    assert.equal(cancelRes.body.data.payment_status, 'cancelled');

    const restoredProd = await guest.request('GET', `/products/${createdProductId}`);
    assert.equal(restoredProd.body.data.product.stock_quantity, 1);
    console.log('[PASS] 10. Checkout stock reduction, ownership isolation & cancel stock restore verified');

    // 11. Admin Order Fulfillment Lifecycle & Analytics
    await customer.request('POST', '/cart', { product_id: createdProductId, quantity: 1 });
    const order2Res = await customer.request('POST', '/orders', {
      full_name: 'Test Customer One',
      phone: '555-0100',
      address_line1: '100 Test Lane',
      city: 'Austin',
      state: 'TX',
      postal_code: '78701',
      country: 'United States',
      payment_method: 'COD',
    });
    assert.equal(order2Res.status, 201);
    createdOrder2Id = order2Res.body.data.id;

    for (const nextStatus of ['Confirmed', 'Processing', 'Shipped', 'Delivered']) {
      const upd = await admin.request('PUT', `/orders/${createdOrder2Id}/status`, {
        status: nextStatus,
      });
      assert.equal(upd.status, 200);
      assert.equal(upd.body.data.status, nextStatus);
      if (nextStatus === 'Delivered') {
        assert.equal(upd.body.data.payment_status, 'paid');
      }
    }

    const dashRes = await admin.request('GET', '/admin/dashboard');
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.body.data.metrics.totalOrders >= 1);

    const usersRes = await admin.request('GET', '/admin/users');
    assert.equal(usersRes.status, 200);

    const adminOrdersRes = await admin.request('GET', '/admin/orders');
    assert.equal(adminOrdersRes.status, 200);
    console.log('[PASS] 11. Admin order workflow, dashboard analytics, and user directory verified');

    // 12. Product & Category Delete verification
    const delProd = await admin.request('DELETE', `/products/${createdProductId}`);
    assert.equal(delProd.status, 200);
    createdProductId = null;

    const delCat = await admin.request('DELETE', `/categories/${createdCategoryId}`);
    assert.equal(delCat.status, 200);
    createdCategoryId = null;
    console.log('[PASS] 12. Product & category deletion verified');

    console.log('\nALL 12 INTEGRATION SUITES PASSED SUCCESSFULLY!');
  } finally {
    // Clean up temporary integration test records only (never touch existing user data)
    try {
      if (createdOrder1Id) await pool.execute('DELETE FROM orders WHERE id = ?', [createdOrder1Id]);
      if (createdOrder2Id) await pool.execute('DELETE FROM orders WHERE id = ?', [createdOrder2Id]);
      if (createdProductId) await pool.execute('DELETE FROM products WHERE id = ?', [createdProductId]);
      if (createdCategoryId) await pool.execute('DELETE FROM categories WHERE id = ?', [createdCategoryId]);
      if (customer1Id) await pool.execute('DELETE FROM users WHERE id = ?', [customer1Id]);
      if (customer2Id) await pool.execute('DELETE FROM users WHERE id = ?', [customer2Id]);
    } catch (cleanupErr) {
      console.error('Cleanup warning:', cleanupErr);
    }
    server.close();
    await pool.end();
  }
}

runTests().catch((err) => {
  console.error('\n[FAIL] Integration test failed:', err);
  process.exit(1);
});
