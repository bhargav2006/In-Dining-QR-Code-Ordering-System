# Comprehensive Security Audit Report

**Product:** Restaurant QR Ordering Platform (`qr-restaurant-backend` & `frontend-v2`)  
**Audit Scope:** Spring Boot 4.1.0 Backend, React 19 / Vite 6 Frontend, MariaDB / MySQL Cloud Database  
**Audit Date:** November 3, 2026  
**Auditor Classification Standard:** `PASS`, `WARNING`, `FAILED`, `NOT TESTED`  

---

## 1. Executive Summary

This security audit performs an independent, code-level vulnerability assessment of the complete Restaurant QR Ordering System prior to production deployment. All authentication handlers, token generation/verification pipelines, database seeders, role authorization configurations, and frontend credential handling were evaluated.

No critical remote code execution or SQL injection vulnerabilities were detected. However, several **critical pre-production configuration risks** were uncovered, notably:
1. Default development credentials seeded automatically if the user table is empty.
2. Hardcoded fallback secrets in configuration properties (`jwt.secret` and database connection).
3. Permissive CORS configuration combining origin patterns with credentials enabled.
4. Pre-filled demonstration credentials present in frontend modal components.

---

## 2. Security Findings Matrix

| Ref ID | Security Domain | Finding Title | Risk Level | Status |
| :--- | :--- | :--- | :---: | :---: |
| **SEC-01** | Authentication | JWT Signing Algorithm & Tamper Resistance | Low | `PASS` |
| **SEC-02** | Authentication | Password Hashing Standard (BCrypt Cost 10) | Low | `PASS` |
| **SEC-03** | Authorization | Role-Based Access Control (RBAC) Enforcement | Low | `PASS` |
| **SEC-04** | Authorization | Restaurant Multi-Tenant Isolation in Management APIs | Low | `PASS` |
| **SEC-05** | API Protection | HTTP Security Headers (HSTS, CSP, X-Frame-Options) | Low | `PASS` |
| **SEC-06** | API Protection | In-Memory Request Rate Limiting (120 req/min) | Medium | `PASS` |
| **SEC-07** | Session Management | Token Storage & Lifecycle in Web Browser | Medium | `WARNING` |
| **SEC-08** | Authentication | JWT Token Lifetime & Revocation Mechanism | Medium | `WARNING` |
| **SEC-09** | API Protection | Permissive CORS Configuration (`*` with Credentials) | High | `WARNING` |
| **SEC-10** | Credentials | Default Demo Accounts Auto-Seeded in Empty DB | High | `FAILED` |
| **SEC-11** | Credentials | Hardcoded Secret Fallbacks in `application.properties` | Critical | `FAILED` |
| **SEC-12** | Frontend Security | Pre-filled Demo Credentials in Staff Login Modals | High | `FAILED` |
| **SEC-13** | Payment Integrity | Simulated Online Payment Processing (No Gateway) | Medium | `WARNING` |
| **SEC-14** | Infrastructure | Database SSL Server Certificate Verification Disabled | High | `WARNING` |
| **SEC-15** | Infrastructure | Hibernate `ddl-auto=update` in Production Profile | High | `FAILED` |
| **SEC-16** | Penetration Test | Distributed Denial of Service (DDoS) / Load Testing | High | `NOT TESTED` |
| **SEC-17** | Penetration Test | Dynamic Automated Web Penetration Scanning (DAST) | Medium | `NOT TESTED` |

---

## 3. In-Depth Security Analysis

### 3.1 Authentication & Token Lifecycle

#### JWT Generation & Validation (`TokenProvider.java`)
- **Status:** `PASS` (Implementation) / `WARNING` (Operational Strategy)
- **Algorithm:** HMAC-SHA256 using standard JJWT library.
- **Claims Embedded:** `username` (subject), `userId`, `role` (enum: `ADMIN`, `KITCHEN`, `WAITER`), `restaurantId`.
- **Validation:** Signature checked with `verifyWith(signingKey).build().parseSignedClaims(token)`. Expired tokens, malformed headers, and forged signatures throw `JwtException` and are rejected with HTTP 401.
- **Weaknesses:**
  - Tokens expire after 24 hours (`86400000ms`). There is no refresh token rotation or server-side token revocation list (blacklist). If a staff device is lost or compromised, the token remains valid until expiration.

#### Password Hashing (`PasswordEncoderUtil.java` & `SecurityConfig.java`)
- **Status:** `PASS`
- Passwords are encrypted using `BCryptPasswordEncoder(10)`. No plain-text passwords exist in database columns.

#### Frontend Token Storage
- **Status:** `WARNING`
- Staff tokens are stored in `localStorage` under `qr_staff_token`. While standard for modern single-page applications, `localStorage` is accessible via JavaScript (XSS exposure).
- *Recommendation for Production:* Consider using `HttpOnly; SameSite=Strict; Secure` cookies for authentication tokens to eliminate XSS token theft vectors.

---

### 3.2 Authorization & Multi-Tenant Isolation

#### Role-Based Access Control (`SecurityConfig.java`)
- **Status:** `PASS`
- Endpoint authorization rules strictly defined:
  - `/api/manager/**` requires `ROLE_ADMIN`.
  - `/api/kitchen/**` requires `ROLE_KITCHEN` or `ROLE_ADMIN`.
  - `/api/waiter/**` requires `ROLE_WAITER` or `ROLE_ADMIN`.
  - `/api/customer/**`, `/api/auth/**`, `/api/health` are publicly accessible.
- An unauthorized caller attempting to access an elevated endpoint receives a clean HTTP 403 Forbidden without stack trace leaks.

#### Multi-Tenant Data Isolation (`ManagerService.java`)
- **Status:** `PASS`
- In `ManagerService.java`, every category, dish, and table operation verifies:
  ```java
  Long restaurantId = SecurityUtil.getRequiredRestaurantId();
  if (!entity.getRestaurant().getId().equals(restaurantId)) {
      throw new UnauthorizedException("Tenant ownership violation");
  }
  ```
- Cross-tenant data modification is blocked at the service layer, preventing Restaurant A's manager from modifying or viewing Restaurant B's data.

---

### 3.3 Credentials & Secrets Assessment

#### Demo Account Auto-Seeding (`DataInitializer.java`)
- **Status:** `FAILED`
- **File:** `backend/src/main/java/com/qr_restaurant/qr_restaurant_backend/config/DataInitializer.java`
- **Why It Matters:** When `userRepository.count() == 0`, the system automatically inserts:
  - Username: `admin` (Role: ADMIN)
  - Username: `chef` (Role: KITCHEN)
  - Username: `waiter` (Role: WAITER)
  All with known development passwords. In an empty production database, these well-known accounts would be created immediately on boot.
- **Recommended Fix:** Guard `DataInitializer` with `@Profile("!prod")` or a configuration property `app.seed.enabled=false`.
- **Backend Change Required:** Yes.

#### Hardcoded Fallback Secrets (`application.properties`)
- **Status:** `FAILED`
- **File:** `backend/src/main/resources/application.properties`
- **Why It Matters:** Fallback values are defined inline for `jwt.secret` and `spring.datasource.password`. If environment variables are omitted or misconfigured in production, the application silently defaults to predictable hardcoded values.
- **Recommended Fix:** Remove default fallback values for `jwt.secret` and database passwords in production profiles, causing the application to fail fast at startup if required environment variables are absent.
- **Backend Change Required:** Yes (via `application-prod.properties`).

#### Pre-filled Credentials in Frontend Modals
- **Status:** `FAILED`
- **Files:**
  - `frontend-v2/src/components/manager/ManagerLoginModal.jsx`
  - `frontend-v2/src/components/kitchen/KitchenLoginModal.jsx`
  - `frontend-v2/src/components/waiter/WaiterLoginModal.jsx`
- **Why It Matters:** These modals initialize React state with default usernames and passwords and provide "Quick Fill" demo buttons. In a production build, any user opening the login form would see the staff login credentials.
- **Recommended Fix:** Initialize form inputs to empty strings `""` and wrap quick-fill buttons in `import.meta.env.DEV` conditions so they are excluded from production builds.
- **Backend Change Required:** No (Frontend only).

---

### 3.4 API Security, CORS & Network Protection

#### Cross-Origin Resource Sharing (`SecurityConfig.java`)
- **Status:** `WARNING`
- **Configuration:** `cors.allowed-origins` includes `*` alongside `allowCredentials(true)`.
- **Why It Matters:** In browsers supporting origin patterns, wildcard CORS combined with credentials allows untrusted origins to send authenticated cross-site requests.
- **Recommended Fix:** In production, explicitly whitelist exact trusted domains (e.g., `https://order.restaurant.com`, `https://admin.restaurant.com`) without wildcards.
- **Backend Change Required:** Yes (via environment variable `CORS_ALLOWED_ORIGINS`).

#### Rate Limiting (`RateLimitingFilter.java`)
- **Status:** `PASS`
- Implements an IP-based request counter limiting clients to 120 requests/minute with HTTP 429 Too Many Requests response.
- *Production Note:* Because rate limiting is in-memory (`ConcurrentHashMap`), in a multi-instance container environment (Kubernetes / ECS), rate limiting should be delegated to a Redis store or Cloudflare/API Gateway edge layer.

#### Security Headers (`SecurityHeadersFilter.java`)
- **Status:** `PASS`
- Every HTTP response includes:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `X-XSS-Protection: 1; mode=block`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  - `Content-Security-Policy: default-src 'self' ...`

---

### 3.5 Database Connection Security

#### SSL Verification
- **Status:** `WARNING`
- **Configuration:** `verifyServerCertificate=false&allowPublicKeyRetrieval=true`
- **Why It Matters:** Disabling server certificate validation permits man-in-the-middle (MITM) attacks on database connections.
- **Recommended Fix:** In production, provide the database CA certificate and set `sslMode=VERIFY_CA` or `VERIFY_IDENTITY`.
- **Backend Change Required:** Yes (via `SPRING_DATASOURCE_URL`).

#### Hibernate DDL Auto Strategy
- **Status:** `FAILED`
- **Configuration:** `spring.jpa.hibernate.ddl-auto=update`
- **Why It Matters:** Automatic schema updates in production can lock production tables, introduce schema drifts, or fail silently during rollbacks.
- **Recommended Fix:** Set `spring.jpa.hibernate.ddl-auto=validate` in production and manage all database migrations using Flyway or versioned SQL migration scripts.
- **Backend Change Required:** Yes (via `application-prod.properties`).

---

## 4. Failed Items & Required Remediations

| Finding | File Involved | Why It Matters | Recommended Fix | Backend Change? |
| :--- | :--- | :--- | :--- | :---: |
| **SEC-10** | `DataInitializer.java` | Demo staff accounts with known passwords seeded automatically. | Wrap in `@Profile("!prod")` or check `app.seed.enabled=false`. | **Yes** |
| **SEC-11** | `application.properties` | Hardcoded fallback for JWT secret & DB password. | Create `application-prod.properties` requiring strict env variables without fallbacks. | **Yes** |
| **SEC-12** | `*LoginModal.jsx` | Pre-filled demo credentials and quick-fill buttons in staff modals. | Set default state to `""` and wrap demo helpers with `import.meta.env.DEV`. | **No (Frontend)** |
| **SEC-15** | `application.properties` | `ddl-auto=update` can corrupt production schemas or cause locks. | Change to `ddl-auto=validate` for production profile. | **Yes** |

---

## 5. Security Certification Sign-Off

> [!CAUTION]
> **AUDIT CONCLUSION: CONDITIONAL PASS**  
> The core cryptographic and authorization architecture is sound. However, the system must not be exposed to public production traffic until the 4 failed items above (SEC-10, SEC-11, SEC-12, SEC-15) are configured for the production deployment profile.

