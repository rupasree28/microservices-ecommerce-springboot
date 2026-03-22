# ⚙️ Step 1: Startup Commands for All Services

## 📋 Service Port & Database Summary

| # | Service | Port | Database (MySQL) | Spring App Name | Eureka Name |
|---|---------|------|-------------------|-----------------|-------------|
| 1 | Config Server | `8888` | — | `config-server` | — |
| 2 | Eureka Server | `8761` | — | `eureka-server` | — |
| 3 | API Gateway | `8080` | — | `runique-gateway` | `RUNIQUE-GATEWAY` |
| 4 | Auth Service | `8081` | `auth_db` | `auth-service` | `AUTH-SERVICE` |
| 5 | Product Service | `8082` | `productdb` | `product-service` | `PRODUCT-SERVICE` |
| 6 | Order Service | `8083` | `orderdb` | `order-service` | `ORDER-SERVICE` |
| 7 | Cart Service | `8084` | `cartdb` | `cart-service` | `CART-SERVICE` |
| 8 | User Service | `8085` | `userdb` | `user-service` | `USER-SERVICE` |
| 9 | Payment Service | `8086` | `paymentdb` | `payment-service` | `payment-service` |
| 10 | Seller Service | `8087` | `sellerdb` | `seller-service` | `SELLER-SERVICE` |
| 11 | Admin Service | `8088` | — | `admin-service` | `admin-service` |
| 12 | Notification Service | `8089` | `notifydb` | `notification-service` | `notification-service` |

---

## 🔗 Startup Dependency Graph

```mermaid
graph TD
    A["1. MySQL Server"] --> B["2. Config Server :8888"]
    B --> C["3. Eureka Server :8761"]
    C --> D["4. API Gateway :8080"]
    C --> E["5. Auth Service :8081"]
    C --> F["6. Product Service :8082"]
    C --> G["7. Notification Service :8089"]
    F --> H["8. Cart Service :8084"]
    F --> I["9. Order Service :8083"]
    G --> I
    C --> J["10. User Service :8085"]
    C --> K["11. Payment Service :8086"]
    C --> L["12. Seller Service :8087"]
    I --> M["13. Admin Service :8088"]
    G --> M
```

---

## 🚀 Startup Commands (In Order)

> [!IMPORTANT]
> **MySQL must be running first** on `localhost:3306` with user `root` / password `root`.
> All databases use `createDatabaseIfNotExist=true`, so they will be auto-created.

### Prerequisites
```bash
# Verify MySQL is running
mysql -u root -proot -e "SELECT 1;"
```

---

### 1️⃣ Config Server (Port 8888)
**Dependencies:** MySQL
**Why first:** Provides centralized config from Git repo `https://github.com/rupasree287-del/ecommerce-config-repo`

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\config-server
mvn spring-boot:run
```

**Verify:** Open `http://localhost:8888/actuator/health`

---

### 2️⃣ Eureka Server (Port 8761)
**Dependencies:** Config Server
**Why second:** All services register here for service discovery

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\eureka-server
mvn spring-boot:run
```

**Verify:** Open `http://localhost:8761` — Eureka dashboard should show up with no registered services yet.

---

### 3️⃣ API Gateway (Port 8080)
**Dependencies:** Eureka Server
**Why third:** Routes incoming requests to services via `lb://SERVICE-NAME`

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\api-gateway
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` should show `RUNIQUE-GATEWAY` registered.

---

### 4️⃣ Auth Service (Port 8081)
**Dependencies:** Eureka, MySQL (`auth_db`)
**Why here:** Other services need JWT tokens from auth for secured endpoints

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\auth-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `AUTH-SERVICE` appears. DB `auth_db` is created.

---

### 5️⃣ Product Service (Port 8082)
**Dependencies:** Eureka, MySQL (`productdb`)
**Why here:** Cart and Order services call product-service via RestTemplate on `http://localhost:8082`

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\product-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `PRODUCT-SERVICE` appears. DB `productdb` is created.

---

### 6️⃣ Notification Service (Port 8089)
**Dependencies:** Eureka, MySQL (`notifydb`)
**Why here:** Order service and Admin service call notification-service via Feign. Start it before them.

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\notification-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `notification-service` appears. DB `notifydb` is created.

---

### 7️⃣ Cart Service (Port 8084)
**Dependencies:** Eureka, MySQL (`cartdb`), Product Service (calls `localhost:8082`)

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\cart-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `CART-SERVICE` appears. DB `cartdb` is created.

---

### 8️⃣ Order Service (Port 8083)
**Dependencies:** Eureka, MySQL (`orderdb`), Product Service (RestTemplate `localhost:8082`), Notification Service (Feign)

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\order-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `ORDER-SERVICE` appears. DB `orderdb` is created.

---

### 9️⃣ User Service (Port 8085)
**Dependencies:** Eureka, MySQL (`userdb`)

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\user-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `USER-SERVICE` appears. DB `userdb` is created.

---

### 🔟 Payment Service (Port 8086)
**Dependencies:** Eureka, MySQL (`paymentdb`)

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\payment-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `payment-service` appears. DB `paymentdb` is created.

---

### 1️⃣1️⃣ Seller Service (Port 8087)
**Dependencies:** Eureka, MySQL (`sellerdb`)

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\seller-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `SELLER-SERVICE` appears. DB `sellerdb` is created.

---

### 1️⃣2️⃣ Admin Service (Port 8088)
**Dependencies:** Eureka, Order Service (Feign), Notification Service (Feign)
**Note:** No database — calls other services via Feign clients with circuit breaker (Resilience4j)

```bash
cd d:\microservicesorientedecommereapplicationusingspringboot\admin-service
mvn spring-boot:run
```

**Verify:** `http://localhost:8761` → `admin-service` appears.

---

## ✅ Final Verification Checklist

Once all services are running, **check Eureka Dashboard** at `http://localhost:8761`:

You should see **10 services registered**:

| Application | Status |
|---|---|
| `AUTH-SERVICE` | UP |
| `CART-SERVICE` | UP |
| `notification-service` | UP |
| `ORDER-SERVICE` | UP |
| `payment-service` | UP |
| `PRODUCT-SERVICE` | UP |
| `RUNIQUE-GATEWAY` | UP |
| `SELLER-SERVICE` | UP |
| `USER-SERVICE` | UP |
| `admin-service` | UP |

> [!TIP]
> **Quick health check via API Gateway** — If gateway routing works, these calls should NOT return 404:
> ```
> GET http://localhost:8080/api/products       → Product Service
> GET http://localhost:8080/api/auth/login      → Auth Service
> ```

---

## 🛠️ Common Startup Issues

| Issue | Solution |
|---|---|
| `Communications link failure` — MySQL not running | Start MySQL service: `net start MySQL` |
| `Connection refused` on port 8761 | Eureka server not started yet — start it first |
| Service not appearing in Eureka | Check `eureka.client.register-with-eureka=true` in config |
| Port already in use | Kill process: `netstat -ano \| findstr :<PORT>` then `taskkill /F /PID <PID>` |
| Config server fails | Check if Git repo URL is accessible |
