# 📋 Steps 3–8: Complete Testing Guide

---

## 🔗 Step 3: Inter-Service Communication

### Communication Map

```mermaid
graph LR
    subgraph "Feign Clients"
        OS["Order Service :8083"] -->|Feign| NS["Notification Service :8089"]
        AS["Admin Service :8088"] -->|Feign| OS
        AS -->|Feign| NS
    end
    subgraph "RestTemplate (Direct HTTP)"
        OS -->|RestTemplate| PS["Product Service :8082"]
        CS["Cart Service :8084"] -->|RestTemplate| PS
    end
```

| Caller | → Target | Method | URL Called | When |
|--------|----------|--------|-----------|------|
| **cart-service** | product-service | RestTemplate | `http://localhost:8082/api/products/{id}` | Adding item to cart |
| **order-service** | product-service | RestTemplate | `http://localhost:8082/api/products/{id}` | Placing order (fetch price/name) |
| **order-service** | notification-service | Feign | `POST /api/notify` | After order placed/cancelled |
| **admin-service** | order-service | Feign | `GET /api/orders/{id}`, `PUT /api/orders/{id}/status` | Admin status update |
| **admin-service** | notification-service | Feign | `POST /api/notify` | After admin updates status |

---

### 3.1 Cart → Product (RestTemplate)

**Trigger:** `POST /api/cart/add` with `productId`

**Flow:**
```
1. CartController.addToCart() receives productId
2. CartServiceImpl calls: RestTemplate.getForObject("http://localhost:8082/api/products/{id}")
3. Gets product name + price → creates CartItem
4. Saves to cartdb
```

**How to test:**
```bash
# 1. Create a product first
POST http://localhost:8080/api/products
Body: {"name":"Test Product","price":999.0,"brand":"Test","category":"Test","stock":10}

# 2. Add to cart (uses productId from step 1)
POST http://localhost:8080/api/cart/add
Authorization: Bearer {{jwt_token}}
Body: {"productId": 1, "quantity": 2}

# 3. Verify cart has product name + price filled in
GET http://localhost:8080/api/cart
Authorization: Bearer {{jwt_token}}
```

**Logs to check (cart-service console):** Look for Hibernate SQL `insert into cart_items` — if product-service is down, you'll see `Connection refused` error.

---

### 3.2 Order → Product (RestTemplate) + Order → Notification (Feign)

**Trigger:** `POST /api/orders/place`

**Flow:**
```
1. OrderController.placeOrder() → OrderServiceImpl.placeOrder()
2. RestTemplate call: GET http://localhost:8082/api/products/{productId} → gets name + price
3. Creates Order (status=PLACED), saves to orderdb
4. Feign call: POST notification-service /api/notify → sends ORDER_PLACED notification
5. If notification fails → logs warning, order still succeeds (graceful fallback)
```

**How to test:**
```bash
# Place an order (product must exist)
POST http://localhost:8080/api/orders/place
Authorization: Bearer {{jwt_token}}
Body: {"productId":1,"quantity":1,"shippingAddressSnapshot":"123 Street"}

# Verify notification was created
GET http://localhost:8080/api/notify/testuser
# Should show: "Your order #1 has been placed."
```

**Logs to check:**
- **order-service:** `Notification failed for order X` if notification-service is down (Feign fallback returns `{"fallback": true}`)
- **notification-service:** Hibernate `insert into notifications`

---

### 3.3 Admin → Order + Admin → Notification (Feign)

**Trigger:** `PUT /api/admin/orders/{id}/status?value=CONFIRMED`

**Flow:**
```
1. AdminController → AdminService.updateOrderStatus()
2. Feign: GET order-service /api/orders/{id} → fetches current order
3. Validates transition (PLACED→CONFIRMED only)
4. Feign: PUT order-service /api/orders/{id}/status?status=CONFIRMED
5. Feign: POST notification-service /api/notify → ORDER_CONFIRMED notification
6. Circuit breaker (Resilience4j) protects notification call
```

**How to test:**
```bash
# Update order status step by step
PUT http://localhost:8080/api/admin/orders/1/status?value=CONFIRMED
X-Admin-Id: admin1

PUT http://localhost:8080/api/admin/orders/1/status?value=SHIPPED
X-Admin-Id: admin1

# Verify notifications
GET http://localhost:8080/api/notify/testuser
```

---

## 🗄️ Step 4: Database Validation

### Database-to-Service Map

| Service | DB Name | Table | Key Columns |
|---------|---------|-------|-------------|
| auth-service | `auth_db` | `users` | id, username, email, password (bcrypt), role |
| user-service | `userdb` | `users` | id, username, name, email, phone, address, created_at |
| product-service | `productdb` | `products` | id, name, description, brand, category, price, discount, stock, rating, seller_id, image_url, created_at |
| cart-service | `cartdb` | `carts`, `cart_items` | carts(id, user_id), cart_items(id, user_id, product_id, product_name, price, quantity, total_price) |
| order-service | `orderdb` | `orders` | id, user_id, product_id, product_name, quantity, price, total_amount, status, order_status, tracking_id, estimated_delivery_date, shipping_address_snapshot, created_at |
| payment-service | `paymentdb` | `payments` | id, order_id, user_id, amount, status, method, created_at |
| notification-service | `notifydb` | `notifications` | id, user_id, message, type, [read](file:///d:/microservicesorientedecommereapplicationusingspringboot/notification-service/src/main/java/com/example/notificationservice/controller/NotificationController.java#41-46), order_id, created_at |
| seller-service | `sellerdb` | `sellers` | id, username, store_name, email, phone, address, verified, created_at |

---

### SQL Verification Queries

**After Register (`POST /api/auth/register`):**
```sql
USE auth_db;
SELECT * FROM users WHERE username = 'testuser';
-- Expect: id=1, username=testuser, email=testuser@example.com, role=ROLE_USER, password starts with $2a$
```

**After Create Product (`POST /api/products`):**
```sql
USE productdb;
SELECT * FROM products ORDER BY id DESC LIMIT 5;
```

**After Add to Cart (`POST /api/cart/add`):**
```sql
USE cartdb;
SELECT c.id, c.user_id, ci.product_id, ci.product_name, ci.price, ci.quantity, ci.total_price
FROM carts c JOIN cart_items ci ON c.id = ci.cart_id
WHERE c.user_id = 1;
```

**After Place Order (`POST /api/orders/place`):**
```sql
USE orderdb;
SELECT id, user_id, product_id, product_name, quantity, price, total_amount, status, tracking_id, estimated_delivery_date
FROM orders WHERE user_id = 'testuser' ORDER BY id DESC;
```

**After Payment (`POST /api/payments/pay`):**
```sql
USE paymentdb;
SELECT * FROM payments WHERE order_id = 1;
-- Expect: status=SUCCESS, method=WALLET
```

**After Notification (auto-created by order/admin):**
```sql
USE notifydb;
SELECT * FROM notifications WHERE user_id = 'testuser' ORDER BY created_at DESC;
```

**After Seller Register (`POST /api/sellers/register`):**
```sql
USE sellerdb;
SELECT * FROM sellers WHERE username = 'testuser';
-- Expect: verified=false (0)
```

**After Cart Clear (`DELETE /api/cart/clear`):**
```sql
USE cartdb;
SELECT * FROM cart_items WHERE cart_id = (SELECT id FROM carts WHERE user_id = 1);
-- Expect: empty result
```

---

## 🚪 Step 5: API Gateway Route Testing

### All Gateway Routes (from [application.yml](file:///d:/microservicesorientedecommereapplicationusingspringboot/api-gateway/src/main/resources/application.yml))

| Route ID | Path Pattern | Target Service (lb://) |
|----------|-------------|----------------------|
| auth-service | `/api/auth/**` | `AUTH-SERVICE` |
| product-service | `/api/products/**` | `PRODUCT-SERVICE` |
| cart-service | `/api/cart/**` | `CART-SERVICE` |
| order-service | `/api/orders/**` | `ORDER-SERVICE` |
| user-service | `/api/users/**` | `USER-SERVICE` |
| payment-service | `/api/payments/**` | `payment-service` |
| admin-service | `/api/admin/**` | `admin-service` |
| notification-service | `/api/notify/**` | `notification-service` |
| seller-service | `/api/sellers/**` | `SELLER-SERVICE` |

### Route Verification Tests

Test each route through the gateway (`http://localhost:8080`) and verify it reaches the correct service:

```bash
# Auth → should return 405 (Method Not Allowed) for GET, confirming route works
GET http://localhost:8080/api/auth/login

# Products → should return [] or product list
GET http://localhost:8080/api/products

# Cart → should return 401 (no token) — confirms routing works
GET http://localhost:8080/api/cart

# Orders → should return [] or order list
GET http://localhost:8080/api/orders

# Users → should return user list
GET http://localhost:8080/api/users

# Notifications → should return []
GET http://localhost:8080/api/notify/testuser

# Sellers → should return []
GET http://localhost:8080/api/sellers

# Payments → should return 404 (no endpoint at base)
GET http://localhost:8080/api/payments/my
```

> [!TIP]
> **CORS is globally configured** in the gateway: `allowedOrigins: "*"`, `allowedMethods: "*"`, `allowedHeaders: "*"` — so frontend on any origin can call the API.

---

## 🧪 Step 6: End-to-End Flow Test

### Complete Scenario: User → Register → Login → Browse → Add to Cart → Place Order → Pay → Get Notification

Execute these API calls **in sequence**, saving outputs as you go:

---

#### E2E-1: Register

```
POST http://localhost:8080/api/auth/register
Content-Type: application/json

{"username":"e2euser","email":"e2e@test.com","password":"test123456"}
```
✅ **Expected:** 200 OK, user object with `role: ROLE_USER`

---

#### E2E-2: Login (save token)

```
POST http://localhost:8080/api/auth/login
Content-Type: application/json

{"username":"e2euser","password":"test123456"}
```
✅ **Expected:** 200 OK, `{"token":"eyJ..."}`
📌 **Save the token → use as `Bearer {{token}}` in all subsequent calls**

---

#### E2E-3: Create User Profile

```
POST http://localhost:8080/api/users
Content-Type: application/json

{"username":"e2euser","name":"E2E Test User","email":"e2e@test.com","phone":"9999999999","address":"100 Test Lane, Hyderabad"}
```
✅ **Expected:** 200 OK, profile created

---

#### E2E-4: Create a Product (as seller)

```
POST http://localhost:8080/api/products
Authorization: Bearer {{token}}
Content-Type: application/json

{"name":"Test Laptop","description":"High-end laptop","brand":"Dell","category":"Electronics","price":65000.0,"discount":10.0,"stock":20,"rating":4.5,"imageUrl":"https://picsum.photos/200"}
```
✅ **Expected:** 201 Created, note the returned `id` (e.g., `1`)

---

#### E2E-5: Browse Products

```
GET http://localhost:8080/api/products
```
✅ **Expected:** Array containing the laptop

---

#### E2E-6: Add to Cart

```
POST http://localhost:8080/api/cart/add
Authorization: Bearer {{token}}
Content-Type: application/json

{"productId":1,"quantity":2}
```
✅ **Expected:** CartItem with `productName:"Test Laptop"`, `price:65000.0`, `quantity:2`, `totalPrice:130000.0`

---

#### E2E-7: View Cart

```
GET http://localhost:8080/api/cart
Authorization: Bearer {{token}}
```
✅ **Expected:** Array with the laptop item

---

#### E2E-8: Place Order

```
POST http://localhost:8080/api/orders/place
Authorization: Bearer {{token}}
Content-Type: application/json

{"productId":1,"quantity":2,"shippingAddressSnapshot":"100 Test Lane, Hyderabad"}
```
✅ **Expected:** 201 Created, order with `status:"PLACED"`, `totalAmount:130000.0`, `trackingId:"TRK..."`, `estimatedDeliveryDate` 4 days from now

---

#### E2E-9: Process Payment (fake)

```
POST http://localhost:8080/api/payments/process
Authorization: Bearer {{token}}
Content-Type: application/json

{"orderId":1,"amount":130000.0}
```
✅ **Expected:** `{"status":"SUCCESS"}`

---

#### E2E-10: Record Payment

```
POST http://localhost:8080/api/payments/pay
Authorization: Bearer {{token}}
Content-Type: application/json

{"orderId":1,"amount":130000.0}
```
✅ **Expected:** Payment object with `status:"SUCCESS"`, `method:"WALLET"`

---

#### E2E-11: Check Notifications (auto-created by order-service)

```
GET http://localhost:8080/api/notify/e2euser
```
✅ **Expected:** Notification with `message:"Your order #1 has been placed."`, `type:"ORDER_PLACED"`

---

#### E2E-12: Track Order

```
GET http://localhost:8080/api/orders/1/tracking
```
✅ **Expected:** `{"status":"PLACED","trackingId":"TRK...","estimatedDelivery":"2026-03-25","timeline":["Order placed"]}`

---

#### E2E-13: Admin Confirms Order

```
PUT http://localhost:8080/api/admin/orders/1/status?value=CONFIRMED
X-Admin-Id: admin_test
```
✅ **Expected:** Order with updated `status:"CONFIRMED"`

---

#### E2E-14: Verify Updated Notification

```
GET http://localhost:8080/api/notify/e2euser
```
✅ **Expected:** New notification: `"Your order #1 has been confirmed."`

---

#### E2E-15: Clear Cart

```
DELETE http://localhost:8080/api/cart/clear
Authorization: Bearer {{token}}
```
✅ **Expected:** 204 No Content

---

#### E2E-16: Cancel Order (optional — only if status is PLACED or CONFIRMED)

```
PUT http://localhost:8080/api/orders/1/cancel
Authorization: Bearer {{token}}
```
✅ **Expected:** `{"message":"Order cancelled successfully"}`

---

## 💻 Step 7: Frontend Testing

### How Frontend Connects

- **API Base URL:** `http://localhost:8080` (API Gateway) — defined in [utils.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/utils.js#L2)
- **Auth Token:** Stored in `localStorage` as `token`, sent as `Authorization: Bearer <token>`
- **Global fetch wrapper:** `PinkCart.apiFetch(path, method, body)` handles all API calls

### Frontend → API Mapping

| Page | JS File | APIs Called |
|------|---------|------------|
| [login.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/login.html) | [auth.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/auth.js) | `POST /api/auth/login` |
| [register.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/register.html) | [auth.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/auth.js) | `POST /api/auth/register` |
| [home.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/home.html) | [home.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/home.js) | `GET /api/products`, `POST /api/cart/add`, `GET /api/users/me` |
| [product.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/product.html) | [product.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/product.js) | `GET /api/products/{id}` |
| [cart.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/cart.html) | [cart.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/cart.js) | `GET /api/cart`, `DELETE /api/cart/remove/{productId}`, `DELETE /api/cart/clear` |
| [checkout.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/checkout.html) | [checkout.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/checkout.js) | `GET /api/cart`, `GET /api/users/me`, `GET /api/users/{username}/addresses` |
| [payment.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/payment.html) | [payment.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/payment.js) | `POST /api/payments/process`, `POST /api/orders/place`, `POST /api/payments/pay`, `DELETE /api/cart/clear` |
| [orders.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/orders.html) | [orders.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/orders.js) | `GET /api/orders/my`, `GET /api/orders/{id}/tracking`, `PUT /api/orders/{id}/cancel` |
| [profile.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/profile.html) | [profile.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/profile.js) | `GET /api/users/me`, `PUT /api/users/me` |
| [seller-dashboard.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/seller-dashboard.html) | [seller.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/seller.js) | `GET /api/sellers/me`, `POST /api/sellers/register`, `PUT /api/sellers/me`, `POST /api/products` |

### Frontend Payment Flow (from [payment.js](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/js/payment.js))

```mermaid
sequenceDiagram
    participant UI as Payment Page
    participant GW as API Gateway :8080
    participant PAY as Payment Service
    participant ORD as Order Service
    participant CART as Cart Service

    UI->>GW: POST /api/payments/process (fake)
    GW->>PAY: Forward
    PAY-->>UI: {"status":"SUCCESS"}

    loop For each cart item
        UI->>GW: POST /api/orders/place
        GW->>ORD: Forward
        ORD-->>UI: Order created
        UI->>GW: POST /api/payments/pay
        GW->>PAY: Forward
        PAY-->>UI: Payment recorded
    end

    UI->>GW: DELETE /api/cart/clear
    GW->>CART: Forward
    UI->>UI: Redirect to orders.html
```

### How to Test UI → Backend → DB

1. Open [frontend/index.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/index.html) in a browser (or serve via Live Server)
2. Register a new user → Check `auth_db.users` table
3. Login → Token stored in `localStorage.token`
4. Browse products on [home.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/home.html) → Network tab shows `GET /api/products`
5. Click "Add to Cart" → `POST /api/cart/add` → Check `cartdb.cart_items`
6. Go to [cart.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/cart.html) → `GET /api/cart` loads items
7. Click Checkout → [checkout.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/checkout.html) loads cart + addresses
8. Click Pay → [payment.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/payment.html) triggers the full flow above → Check `orderdb.orders` + `paymentdb.payments` + `notifydb.notifications`
9. Go to [orders.html](file:///d:/microservicesorientedecommereapplicationusingspringboot/frontend/orders.html) → `GET /api/orders/my` shows new orders

---

## 🚨 Step 8: Error Debugging Guide

### 8.1 Service Not Registering in Eureka

| Symptom | Cause | Fix |
|---------|-------|-----|
| Service not in Eureka dashboard | Missing `eureka.client.register-with-eureka=true` | Add to [application.properties](file:///d:/microservicesorientedecommereapplicationusingspringboot/user-service/src/main/resources/application.properties) |
| Service shows DOWN | Health check failing | Check `http://localhost:{port}/actuator/health` |
| Gateway 503 error | Service not in Eureka yet | Wait 30s for heartbeat registration |
| `Connection refused` on 8761 | Eureka not started | Start eureka-server first |

**Debug command:**
```bash
# Check all registered services
curl http://localhost:8761/eureka/apps
```

---

### 8.2 401 Unauthorized (JWT Issues)

| Symptom | Cause | Fix |
|---------|-------|-----|
| 401 on all secured endpoints | Token expired (1 hour TTL for your project) | Re-login: `POST /api/auth/login` |
| 401 immediately after login | JWT secret mismatch between services | Ensure ALL services use same `jwt.secret` value |
| Token rejected by user-service | Different secret key | Check `jwt.secret` in each service matches: `c2VjcmV0c2VjcmV0...` |
| `Bearer` prefix missing | Not sending `Authorization: Bearer <token>` | Add `Bearer ` prefix before token |

**Debug:** Decode JWT at [jwt.io](https://jwt.io) — check `sub` (username), `exp` (expiry timestamp)

> [!IMPORTANT]
> Your JWT secret is the **same across all services**: `c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0c2VjcmV0`. If any service has a different value, token validation will fail with 401.

---

### 8.3 Feign Client Failures

| Symptom | Cause | Fix |
|---------|-------|-----|
| `FeignException: Connection refused` | Target service not running | Start the target service |
| `FeignException: 404` | Wrong endpoint path in Feign interface | Check `@GetMapping`/`@PostMapping` paths match target controller |
| `Load balancer does not have available server` | Service not in Eureka | Verify target is registered in Eureka |
| Notification silently missing | Feign fallback activated | Check order/admin console for `"Notification failed"` warning |

**Feign clients in your project:**
- `order-service` → [NotificationClient](file:///d:/microservicesorientedecommereapplicationusingspringboot/order-service/src/main/java/com/example/orderservice/feign/NotificationClient.java#9-23) (fallback returns `{"fallback": true}`)
- `admin-service` → [OrderServiceClient](file:///d:/microservicesorientedecommereapplicationusingspringboot/admin-service/src/main/java/com/example/adminservice/feign/OrderServiceClient.java#7-16) (no fallback — will fail hard)
- `admin-service` → [NotificationServiceClient](file:///d:/microservicesorientedecommereapplicationusingspringboot/admin-service/src/main/java/com/example/adminservice/feign/NotificationServiceClient.java#10-24) (fallback returns `{"fallback": true}`)

**Debug:** Look for logs:
```
# order-service console
WARN  - Notification failed for order 1: Connection refused

# admin-service console
WARN  - Notification failed for order 1: ...
```

---

### 8.4 DB Connection Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| `Communications link failure` | MySQL not running | Start MySQL: `net start MySQL80` |
| `Access denied for user 'root'@'localhost'` | Wrong password | Check `spring.datasource.password=root` |
| `Unknown database 'cartdb'` | DB not auto-created | Add `?createDatabaseIfNotExist=true` to URL (already present in your configs) |
| `Table doesn't exist` | JPA didn't auto-create | Set `spring.jpa.hibernate.ddl-auto=update` (already set) |
| `Data too long for column` | Field value exceeds column length | Check `@Column(length=...)` annotations |

**Debug MySQL connectivity:**
```bash
mysql -u root -proot -e "SHOW DATABASES;"
# Should show: auth_db, userdb, productdb, cartdb, orderdb, paymentdb, notifydb, sellerdb
```

---

### 8.5 RestTemplate Failures (Cart/Order → Product)

| Symptom | Cause | Fix |
|---------|-------|-----|
| `Connection refused: connect` when adding to cart | Product service (8082) not running | Start product-service |
| `IllegalArgumentException: Product not found` | Invalid productId | Create the product first |
| Timeout errors | Product service slow/overloaded | Increase timeout or restart |

> [!CAUTION]
> RestTemplate calls use **hardcoded URLs** (`http://localhost:8082/api/products/{id}`) — not load-balanced via Eureka. If product-service moves to a different port, cart-service and order-service will break. This is in [CartServiceImpl.java](file:///d:/microservicesorientedecommereapplicationusingspringboot/cart-service/src/main/java/com/example/cartservice/service/impl/CartServiceImpl.java#L29) and [OrderServiceImpl.java](file:///d:/microservicesorientedecommereapplicationusingspringboot/order-service/src/main/java/com/example/orderservice/service/impl/OrderServiceImpl.java#L39).

---

### 8.6 API Gateway Errors

| Symptom | Cause | Fix |
|---------|-------|-----|
| 404 for valid endpoint | Route not configured in gateway [application.yml](file:///d:/microservicesorientedecommereapplicationusingspringboot/api-gateway/src/main/resources/application.yml) | Add route entry |
| 503 Service Unavailable | Target service not registered in Eureka | Start the target service |
| CORS errors in browser | CORS not configured | Already configured globally with `allowedOrigins: "*"` |
| Request goes to wrong service | Path overlap in route predicates | Check route order and path specificity |
