# 🔍 Step 2: Service-Wise API Testing (Complete Postman Guide)

> [!IMPORTANT]
> **All URLs below use the API Gateway** (`http://localhost:8080`) unless noted otherwise.
> For endpoints requiring authentication, you must first get a JWT token from `/api/auth/login` and pass it as `Authorization: Bearer <token>`.

---

## 1. 🔐 Auth Service (Port 8081)

**Base Path:** `/api/auth` | **DB:** `auth_db` → Table: `users`

### Endpoints


| #   | Method | URL                  | Auth Required |
| --- | ------ | -------------------- | ------------- |
| 1   | POST   | `/api/auth/register` | ❌             |
| 2   | POST   | `/api/auth/login`    | ❌             |


---

#### 1.1 Register User

```
POST http://localhost:8080/api/auth/register
Content-Type: application/json
```

**Request Body:**

```json
{
  "username": "testuser",
  "email": "testuser@example.com",
  "password": "password123"
}
```

**Expected Response (200 OK):**

```json
{
  "id": 1,
  "username": "testuser",
  "email": "testuser@example.com",
  "password": "<bcrypt_hashed>",
  "role": "ROLE_USER"
}
```

> [!NOTE]
> Validation: `username` (3-50 chars), `email` (valid format), `password` (6-100 chars). Role is auto-set to `ROLE_USER`.

---

#### 1.2 Login User

```
POST http://localhost:8080/api/auth/login
Content-Type: application/json
```

**Request Body:**

```json
{
  "username": "testuser",
  "password": "password123"
}
```

**Expected Response (200 OK):**

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

**Error Response (401):** Empty body — bad credentials.

> [!TIP]
> **Save this token!** You need it for all authenticated endpoints. In Postman, set a global variable:
>
> ```
> pm.globals.set("jwt_token", pm.response.json().token);
> ```
>
> Then use `{{jwt_token}}` in Authorization headers.

---

## 2. 👤 User Service (Port 8085)

**Base Path:** `/api/users` | **DB:** `userdb` → Table: `users`

### Endpoints


| #   | Method | URL                               | Auth Required |
| --- | ------ | --------------------------------- | ------------- |
| 1   | GET    | `/api/users/me`                   | ✅             |
| 2   | PUT    | `/api/users/me`                   | ✅             |
| 3   | PUT    | `/api/users/{userId}`             | ❌             |
| 4   | POST   | `/api/users`                      | ❌             |
| 5   | GET    | `/api/users`                      | ❌             |
| 6   | GET    | `/api/users/{username}/addresses` | ❌             |


---

#### 2.1 Get My Profile

```
GET http://localhost:8080/api/users/me
Authorization: Bearer {{jwt_token}}
```

**Expected Response (200 OK):**

```json
{
  "id": 1,
  "username": "testuser",
  "name": "Test User",
  "email": "test@example.com",
  "phone": "9876543210",
  "address": "123 Main St",
  "createdAt": "2026-03-21T10:00:00"
}
```

---

#### 2.2 Update My Profile

```
PUT http://localhost:8080/api/users/me
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body:**

```json
{
  "name": "Updated Name",
  "email": "updated@example.com",
  "phone": "1234567890",
  "address": "456 New Street, City"
}
```

---

#### 2.3 Create Profile (No Auth)

```
POST http://localhost:8080/api/users
Content-Type: application/json
```

**Request Body:**

```json
{
  "username": "testuser",
  "name": "Test User",
  "email": "test@example.com",
  "phone": "9876543210",
  "address": "123 Main St"
}
```

---

#### 2.4 Get All Users

```
GET http://localhost:8080/api/users
```

---

#### 2.5 Get User Addresses

```
GET http://localhost:8080/api/users/testuser/addresses
```

**Expected Response:** `["123 Main St"]`

---

## 3. 📦 Product Service (Port 8082)

**Base Path:** `/api/products` | **DB:** `productdb` → Table: `products`

### Endpoints


| #   | Method | URL                                                        | Auth Required |
| --- | ------ | ---------------------------------------------------------- | ------------- |
| 1   | GET    | `/api/products`                                            | ❌             |
| 2   | GET    | `/api/products/{id}`                                       | ❌             |
| 3   | GET    | `/api/products/search?keyword=`                            | ❌             |
| 4   | GET    | `/api/products/filter?category=&brand=&min=&max=&keyword=` | ❌             |
| 5   | POST   | `/api/products`                                            | ✅             |
| 6   | PUT    | `/api/products/{id}`                                       | ✅             |
| 7   | DELETE | `/api/products/{id}`                                       | ❌             |


---

#### 3.1 Get All Products

```
GET http://localhost:8080/api/products
```

**With filters:**

```
GET http://localhost:8080/api/products?category=Electronics
GET http://localhost:8080/api/products?keyword=phone
```

---

#### 3.2 Get Product by ID

```
GET http://localhost:8080/api/products/1
```

**Expected Response (200 OK):**

```json
{
  "id": 1,
  "name": "iPhone 15",
  "description": "Latest Apple phone",
  "brand": "Apple",
  "category": "Electronics",
  "price": 79999.0,
  "discount": 5.0,
  "stock": 50,
  "rating": 4.5,
  "sellerId": "testuser",
  "imageUrl": "https://example.com/iphone.jpg",
  "createdAt": "2026-03-21T10:00:00"
}
```

---

#### 3.3 Search Products

```
GET http://localhost:8080/api/products/search?keyword=iPhone
```

---

#### 3.4 Filter Products

```
GET http://localhost:8080/api/products/filter?category=Electronics&brand=Apple&min=10000&max=100000
```

---

#### 3.5 Create Product (Requires Auth — sellerId auto-set from JWT)

```
POST http://localhost:8080/api/products
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body:**

```json
{
  "name": "iPhone 15",
  "description": "Latest Apple smartphone with A16 chip",
  "brand": "Apple",
  "category": "Electronics",
  "price": 79999.0,
  "discount": 5.0,
  "stock": 50,
  "rating": 4.5,
  "imageUrl": "https://example.com/iphone15.jpg"
}
```

**Expected Response (201 Created):**

```json
{
  "id": 1,
  "name": "iPhone 15",
  "sellerId": "testuser",
  ...
}
```

---

#### 3.6 Update Product

```
PUT http://localhost:8080/api/products/1
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body:** (same fields as create — overrides all)

```json
{
  "name": "iPhone 15 Pro",
  "description": "Updated description",
  "brand": "Apple",
  "category": "Electronics",
  "price": 89999.0,
  "discount": 10.0,
  "stock": 30,
  "rating": 4.7,
  "imageUrl": "https://example.com/iphone15pro.jpg"
}
```

---

#### 3.7 Delete Product

```
DELETE http://localhost:8080/api/products/1
```

**Expected Response:** `204 No Content`

---

## 4. 🛒 Cart Service (Port 8084)

**Base Path:** `/api/cart` | **DB:** `cartdb` → Tables: `carts`, `cart_items`

### Endpoints


| #   | Method | URL                                    | Auth Required |
| --- | ------ | -------------------------------------- | ------------- |
| 1   | GET    | `/api/cart`                            | ✅             |
| 2   | POST   | `/api/cart/add`                        | ✅             |
| 3   | GET    | `/api/cart/my`                         | ✅             |
| 4   | DELETE | `/api/cart/clear`                      | ✅             |
| 5   | DELETE | `/api/cart/remove/{productId}`         | ✅             |
| 6   | DELETE | `/api/cart/{userId}/items/{productId}` | ❌             |
| 7   | DELETE | `/api/cart/{userId}`                   | ❌             |


> [!NOTE]
> Cart service calls **Product Service** (`http://localhost:8082/api/products/{id}`) via RestTemplate when adding to cart. Product Service MUST be running.

---

#### 4.1 Get Cart

```
GET http://localhost:8080/api/cart
Authorization: Bearer {{jwt_token}}
```

**Expected Response:**

```json
[
  {
    "id": 1,
    "userId": "1",
    "productId": 1,
    "productName": "iPhone 15",
    "price": 79999.0,
    "quantity": 2,
    "totalPrice": 159998.0,
    "createdAt": "2026-03-21T10:00:00"
  }
]
```

---

#### 4.2 Add to Cart

```
POST http://localhost:8080/api/cart/add
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body:**

```json
{
  "productId": 1,
  "quantity": 2
}
```

> [!IMPORTANT]
> The `productId` must exist in product-service. The cart fetches product name and price from product-service in real-time.

---

#### 4.3 Remove Item from Cart (Authenticated)

```
DELETE http://localhost:8080/api/cart/remove/1
Authorization: Bearer {{jwt_token}}
```

**Expected Response:** `204 No Content`

---

#### 4.4 Clear Entire Cart (Authenticated)

```
DELETE http://localhost:8080/api/cart/clear
Authorization: Bearer {{jwt_token}}
```

---

#### 4.5 Remove Item by userId (No Auth)

```
DELETE http://localhost:8080/api/cart/1/items/1
```

---

#### 4.6 Clear Cart by userId (No Auth)

```
DELETE http://localhost:8080/api/cart/1
```

---

## 5. 📋 Order Service (Port 8083)

**Base Path:** `/api/orders` | **DB:** `orderdb` → Table: `orders`

### Endpoints


| #   | Method | URL                               | Auth Required |
| --- | ------ | --------------------------------- | ------------- |
| 1   | POST   | `/api/orders/place`               | ✅             |
| 2   | GET    | `/api/orders/my`                  | ✅             |
| 3   | GET    | `/api/orders`                     | ❌             |
| 4   | GET    | `/api/orders/{id}`                | ❌             |
| 5   | PUT    | `/api/orders/{orderId}/cancel`    | ✅             |
| 6   | PUT    | `/api/orders/{id}/status?status=` | ❌             |
| 7   | GET    | `/api/orders/{id}/tracking`       | ❌             |


> [!NOTE]
> Order service calls **Product Service** (`http://localhost:8082`) via RestTemplate and **Notification Service** via Feign when placing/cancelling orders.

---

#### 5.1 Place Order

```
POST http://localhost:8080/api/orders/place
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body:**

```json
{
  "productId": 1,
  "quantity": 1,
  "shippingAddressSnapshot": "123 Main Street, Hyderabad, TS 500001"
}
```

**Expected Response (201 Created):**

```json
{
  "id": 1,
  "userId": "testuser",
  "productId": 1,
  "productName": "iPhone 15",
  "quantity": 1,
  "price": 79999.0,
  "totalAmount": 79999.0,
  "status": "PLACED",
  "orderStatus": "PLACED",
  "trackingId": "TRK1711000000000",
  "estimatedDeliveryDate": "2026-03-25",
  "shippingAddressSnapshot": "123 Main Street, Hyderabad, TS 500001",
  "createdAt": "2026-03-21T10:00:00"
}
```

---

#### 5.2 Get My Orders

```
GET http://localhost:8080/api/orders/my
Authorization: Bearer {{jwt_token}}
```

---

#### 5.3 Get All Orders

```
GET http://localhost:8080/api/orders
```

---

#### 5.4 Get Order by ID

```
GET http://localhost:8080/api/orders/1
```

---

#### 5.5 Cancel Order

```
PUT http://localhost:8080/api/orders/1/cancel
Authorization: Bearer {{jwt_token}}
```

**Expected Response (200):** `{"message": "Order cancelled successfully"}`

> [!WARNING]
> Cannot cancel orders in `SHIPPED`, `ON_THE_WAY`, `OUT_FOR_DELIVERY`, or `DELIVERED` status.

---

#### 5.6 Update Order Status

```
PUT http://localhost:8080/api/orders/1/status?status=CONFIRMED
```

**Valid [OrderStatus](file:///d:/microservicesorientedecommereapplicationusingspringboot/order-service/src/main/java/com/example/orderservice/entity/Order.java#137-140) values:** `PLACED`, `CONFIRMED`, `SHIPPED`, `OUT_FOR_DELIVERY`, `ON_THE_WAY`, `DELIVERED`, `CANCELLED`

---

#### 5.7 Get Order Tracking

```
GET http://localhost:8080/api/orders/1/tracking
```

**Expected Response:**

```json
{
  "status": "PLACED",
  "trackingId": "TRK1711000000000",
  "estimatedDelivery": "2026-03-25",
  "timeline": ["Order placed"]
}
```

---

## 6. 💳 Payment Service (Port 8086)

**Base Path:** `/api/payments` | **DB:** `paymentdb` → Table: `payments`

### Endpoints


| #   | Method | URL                             | Auth Required |
| --- | ------ | ------------------------------- | ------------- |
| 1   | POST   | `/api/payments/process`         | ✅             |
| 2   | POST   | `/api/payments/pay`             | ✅             |
| 3   | GET    | `/api/payments/order/{orderId}` | ❌             |
| 4   | GET    | `/api/payments/my`              | ✅             |


---

#### 6.1 Process Payment (Fake/Demo)

```
POST http://localhost:8080/api/payments/process
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body (optional):**

```json
{
  "orderId": 1,
  "amount": 79999.0
}
```

**Expected Response:** `{"status": "SUCCESS"}` — always returns SUCCESS (demo mode).

---

#### 6.2 Pay (Real DB Insert)

```
POST http://localhost:8080/api/payments/pay
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body:**

```json
{
  "orderId": 1,
  "amount": 79999.0
}
```

**Expected Response (200 OK):**

```json
{
  "id": 1,
  "orderId": 1,
  "userId": "testuser",
  "amount": 79999.0,
  "status": "SUCCESS",
  "method": "WALLET",
  "createdAt": "2026-03-21T10:00:00"
}
```

---

#### 6.3 Get Payment by Order ID

```
GET http://localhost:8080/api/payments/order/1
```

---

#### 6.4 Get My Payments

```
GET http://localhost:8080/api/payments/my
Authorization: Bearer {{jwt_token}}
```

---

## 7. 🔔 Notification Service (Port 8089)

**Base Path:** `/api/notify` | **DB:** `notifydb` → Table: `notifications`

### Endpoints


| #   | Method | URL                                 | Auth Required |
| --- | ------ | ----------------------------------- | ------------- |
| 1   | POST   | `/api/notify`                       | ❌             |
| 2   | GET    | `/api/notify/{userId}`              | ❌             |
| 3   | GET    | `/api/notify/{userId}/unread-count` | ❌             |
| 4   | PUT    | `/api/notify/{id}/read`             | ❌             |


---

#### 7.1 Create Notification

```
POST http://localhost:8080/api/notify
Content-Type: application/json
```

**Request Body:**

```json
{
  "userId": "testuser",
  "message": "Your order #1 has been placed.",
  "type": "ORDER_PLACED",
  "orderId": 1
}
```

---

#### 7.2 Get Notifications for User

```
GET http://localhost:8080/api/notify/testuser
```

**Expected Response:**

```json
[
  {
    "id": 1,
    "userId": "testuser",
    "message": "Your order #1 has been placed.",
    "type": "ORDER_PLACED",
    "read": false,
    "orderId": 1,
    "createdAt": "2026-03-21T10:00:00"
  }
]
```

---

#### 7.3 Get Unread Count

```
GET http://localhost:8080/api/notify/testuser/unread-count
```

**Expected Response:** `{"count": 3}`

---

#### 7.4 Mark Notification as Read

```
PUT http://localhost:8080/api/notify/1/read
```

---

## 8. 🏪 Seller Service (Port 8087)

**Base Path:** `/api/sellers` | **DB:** `sellerdb` → Table: `sellers`

### Endpoints


| #   | Method | URL                     | Auth Required |
| --- | ------ | ----------------------- | ------------- |
| 1   | POST   | `/api/sellers/register` | ✅             |
| 2   | GET    | `/api/sellers/me`       | ✅             |
| 3   | PUT    | `/api/sellers/me`       | ✅             |
| 4   | GET    | `/api/sellers`          | ❌             |


---

#### 8.1 Register as Seller

```
POST http://localhost:8080/api/sellers/register
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body:**

```json
{
  "storeName": "TechMart Store",
  "email": "seller@techmart.com",
  "phone": "9876543210",
  "address": "Shop 42, Tech Plaza, Hyderabad"
}
```

**Expected Response (200 OK):**

```json
{
  "id": 1,
  "username": "testuser",
  "storeName": "TechMart Store",
  "email": "seller@techmart.com",
  "phone": "9876543210",
  "address": "Shop 42, Tech Plaza, Hyderabad",
  "verified": false,
  "createdAt": "2026-03-21T10:00:00"
}
```

---

#### 8.2 Get My Seller Profile

```
GET http://localhost:8080/api/sellers/me
Authorization: Bearer {{jwt_token}}
```

---

#### 8.3 Update Seller Profile

```
PUT http://localhost:8080/api/sellers/me
Authorization: Bearer {{jwt_token}}
Content-Type: application/json
```

**Request Body:**

```json
{
  "storeName": "TechMart Premium",
  "email": "premium@techmart.com",
  "phone": "1234567890",
  "address": "New Address"
}
```

---

#### 8.4 Get All Sellers

```
GET http://localhost:8080/api/sellers
```

---

## 9. 🛡️ Admin Service (Port 8088)

**Base Path:** `/api/admin` | **DB:** None (calls other services via Feign)

### Endpoints


| #   | Method | URL                                         | Auth Required                |
| --- | ------ | ------------------------------------------- | ---------------------------- |
| 1   | PUT    | `/api/admin/orders/{orderId}/status?value=` | ❌ (uses `X-Admin-Id` header) |


---

#### 9.1 Update Order Status (Admin)

```
PUT http://localhost:8080/api/admin/orders/1/status?value=CONFIRMED
X-Admin-Id: admin_rupa
```

**Valid transitions (enforced):**


| Current Status | → Allowed Next |
| -------------- | -------------- |
| `PLACED`       | `CONFIRMED`    |
| `CONFIRMED`    | `SHIPPED`      |
| `SHIPPED`      | `ON_THE_WAY`   |
| `ON_THE_WAY`   | `DELIVERED`    |


> [!WARNING]
> Invalid transitions return `400 Bad Request` with error message. Orders in `DELIVERED` or `CANCELLED` state cannot be updated.

**Expected Response (200 OK):**

```json
{
  "id": 1,
  "userId": "testuser",
  "status": "CONFIRMED",
  ...
}
```

> [!NOTE]
> This endpoint triggers a Feign call to **order-service** to update status, then a Feign call to **notification-service** to notify the user. Circuit breaker (Resilience4j) protects against notification-service failures.

