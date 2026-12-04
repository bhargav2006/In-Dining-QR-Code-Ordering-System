# Environment Configuration Specification

**Product:** Restaurant QR Ordering Platform (`qr-restaurant-backend` & `frontend-v2`)  
**Scope:** Backend & Frontend Environment Variables, Secrets Hygiene & Profile Setup  
**Date:** November 3, 2026  

---

## 1. Overview & Security Principles

This document specifies all runtime configuration options and environment variables required to run the Restaurant QR Ordering System safely across Development, Staging, and Production environments.

### Core Security Rules:
1. **Zero Secret Hardcoding:** Never commit database credentials, API tokens, or JWT secrets to Git.
2. **Fail Fast on Missing Secrets:** In production, applications must fail to start immediately if required environment variables are unset.
3. **Frontend Variable Isolation:** Only variables prefixed with `VITE_` are bundled into the client build. No private backend secrets or database credentials should ever be accessible to the frontend.

---

## 2. Backend Environment Variables (`backend/`)

| Variable Name | Required | Default (Dev) | Production Example | Description |
| :--- | :---: | :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | Yes | `dev` | `prod` | Active Spring profile (`dev`, `staging`, `prod`). |
| `SERVER_PORT` | No | `8080` | `8080` | HTTP port for the Spring Boot application. |
| `SPRING_DATASOURCE_URL` | Yes | Local H2 / Layerbase Dev | `jdbc:mysql://<db-host>:3306/<db-name>?useSSL=true&sslMode=VERIFY_IDENTITY` | JDBC connection string. |
| `DB_USERNAME` | Yes | `root` | `app_user` | Database user with restricted table privileges. |
| `DB_PASSWORD` | Yes | *None (Must Provide)* | `<strong-generated-db-password>` | Secure database password. |
| `JWT_SECRET` | Yes | *None (Must Provide)* | `<min-64-character-random-hex-string>` | HMAC-SHA256 signing secret for JWTs. |
| `JWT_EXPIRATION_MS` | No | `86400000` (24h) | `28800000` (8h) | Token lifetime in milliseconds. |
| `CORS_ALLOWED_ORIGINS` | Yes | `http://localhost:[*]` | `https://order.yourdomain.com,https://admin.yourdomain.com` | Strict comma-separated list of allowed web origins. |
| `APP_SEED_ENABLED` | No | `true` | `false` | Controls whether `DataInitializer` seeds demo data on boot. |

---

## 3. Frontend Environment Variables (`frontend-v2/`)

| Variable Name | Required | Default (Dev) | Production Example | Description |
| :--- | :---: | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | No | `/api` (Proxied) | `https://api.yourdomain.com/api` (or `/api`) | Base URL for REST API endpoints. |
| `VITE_APP_ENV` | No | `development` | `production` | Environment name for error tracking / analytics. |
| `VITE_RESTAURANT_SLUG` | No | `tasty-tacos` | `gourmet-bistro` | Default fallback slug if not provided in URL route. |

---

## 4. Configuration Templates (Placeholders Only)

### 4.1 Backend: Production Profile (`application-prod.properties`)
Create this file in `backend/src/main/resources/application-prod.properties`:

```properties
# ==============================================================
# Production Configuration: qr-restaurant-backend (PROD Profile)
# ==============================================================

spring.application.name=qr-restaurant-backend
server.port=${SERVER_PORT:8080}

# Database Connection (Fail-fast: No hardcoded credentials)
spring.datasource.url=${SPRING_DATASOURCE_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

# Connection Pool (HikariCP)
spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.idle-timeout=300000
spring.datasource.hikari.connection-timeout=20000
spring.datasource.hikari.max-lifetime=1800000
spring.datasource.hikari.keepalive-time=30000

# Hibernate: STRICT SCHEMA VALIDATION (Never 'update' in prod)
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.format_sql=false
spring.jpa.properties.hibernate.default_batch_fetch_size=100
spring.jpa.properties.hibernate.jdbc.batch_size=50

# Actuator Health (Restricted exposure)
management.endpoints.web.exposure.include=health,info
management.endpoint.health.show-details=when-authorized

# Security & CORS (Strict whitelist without wildcards)
cors.allowed-origins=${CORS_ALLOWED_ORIGINS}
jwt.secret=${JWT_SECRET}
jwt.expiration-ms=${JWT_EXPIRATION_MS:28800000}

# Data Seeding Disabled in Production
app.seed.enabled=false
```

### 4.2 Frontend: `.env.example`
Create this template in `frontend-v2/.env.example`:

```bash
# ==============================================================
# Frontend Environment Template (.env.example)
# Copy to .env.local for development or configure in deployment platform
# ==============================================================

# Public API Endpoint Base URL (leave empty or '/api' if using reverse proxy)
VITE_API_BASE_URL=/api

# Environment descriptor
VITE_APP_ENV=development

# Fallback restaurant slug for testing
VITE_RESTAURANT_SLUG=tasty-tacos
```

---

## 5. `.gitignore` Verification Matrix

To verify that sensitive credential files cannot be committed, ensure the following entries exist in `.gitignore`:

```gitignore
# Environment & Local Secrets
.env
.env.local
.env.*.local
*.env
backend/.env
frontend-v2/.env
frontend-v2/.env.local
frontend-v2/.env.production.local
*.pem
*.key
*.p12
```

> [!IMPORTANT]
> Always verify before committing with: `git status --ignored` to confirm that all `.env` files are ignored by Git.

