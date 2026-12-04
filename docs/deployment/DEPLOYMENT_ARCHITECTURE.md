# Deployment Architecture Specification

**Product:** Restaurant QR Ordering Platform (`qr-restaurant-backend` & `frontend-v2`)  
**Scope:** Hosting Topology, Reverse Proxy, HTTPS, Deep Route Handling & Observability  
**Date:** November 3, 2026  

---

## 1. Architectural Overview

The Restaurant QR Ordering System is composed of two decoupled runtime artifacts:
1. **Client Single-Page Application (`frontend-v2`):** Pre-compiled static HTML5, CSS3, and JavaScript chunks bundled by Vite.
2. **Backend API Service (`backend`):** A standalone, containerized Spring Boot 4.1.0 JAR running on OpenJDK 21.

Both artifacts communicate strictly over secure HTTPS/REST and can be scaled and deployed independently.

```mermaid
flowchart TD
    Diners["Diners (QR Scan)<br/>Mobile Browsers"] --> CDN["Cloudflare / AWS CloudFront<br/>(TLS 1.3 Termination & WAF)"]
    Staff["Kitchen / Waiter / Manager<br/>Tablets & Desktops"] --> CDN

    subgraph "Edge Routing Layer"
        CDN -->|Static Assets & SPA Routes<br/>/table/*, /kitchen, /waiter, /manager| S3["Static Hosting<br/>(Vercel / Netlify / AWS S3)"]
        CDN -->|REST API Traffic<br/>/api/**| Proxy["Reverse Proxy / Ingress<br/>(Nginx / ALB)"]
    end

    subgraph "Application Layer"
        Proxy --> App1["Spring Boot Instance 1<br/>Port 8080"]
        Proxy --> App2["Spring Boot Instance 2<br/>Port 8080"]
    end

    subgraph "Persistence Layer"
        App1 --> PrimaryDB[(Managed MySQL / MariaDB<br/>Primary Writer)]
        App2 --> PrimaryDB
        PrimaryDB -.-> ReplicaDB[(Read Replica)]
    end
```

---

## 2. Deployment Topology Options

### Option A: Static Frontend CDN + Containerized Backend (Recommended)
- **Frontend:** Hosted on **Vercel, Netlify, or AWS CloudFront + S3**. Provides global edge caching, instant cache invalidation, and automated branch previews.
- **Backend:** Packaged into a Docker container and deployed to **AWS App Runner, Google Cloud Run, or Railway/Render**. Autoscales based on CPU/concurrency.
- **Database:** Managed **AWS RDS for MySQL** or **Google Cloud SQL for MySQL** with automated snapshots, daily backups, and SSL enforcement.

### Option B: Unified Single-Server VM with Nginx (Budget / On-Premise)
- A Linux virtual machine (e.g., Ubuntu 24.04 LTS) running Nginx as the reverse proxy, systemd managing the Spring Boot JAR, and a local or managed MySQL instance.

---

## 3. Reverse Proxy & Deep Route Handling

Because the frontend is a client-side Single-Page Application (SPA) with deep URLs (`/table/2`, `/r/tasty-tacos/table/1`, `/kitchen`, `/waiter`, `/manager`), direct browser visits or page refreshes will fail with HTTP 404 unless the web server is configured to rewrite non-file requests to `/index.html`.

### 3.1 Nginx Configuration (`nginx.conf`)
```nginx
server {
    listen 80;
    server_name order.yourrestaurant.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name order.yourrestaurant.com;

    ssl_certificate /etc/letsencrypt/live/order.yourrestaurant.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/order.yourrestaurant.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    root /var/www/restaurant-frontend/dist;
    index index.html;

    # Gzip Compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;

    # Static Assets with Cache Control
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # SPA Deep Route Fallback (Prevents 404 on refresh)
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy REST API requests to Spring Boot
    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 10s;
        proxy_read_timeout 60s;
    }
}
```

### 3.2 Vercel Configuration (`frontend-v2/vercel.json`)
```json
{
  "rewrites": [
    {
      "source": "/api/:match*",
      "destination": "https://api.yourrestaurant.com/api/:match*"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### 3.3 Netlify Configuration (`frontend-v2/public/_redirects`)
```text
/api/*  https://api.yourrestaurant.com/api/:splat  200
/*      /index.html                               200
```

---

## 4. Containerization (Docker)

### 4.1 Backend Dockerfile (`backend/Dockerfile`)
```dockerfile
# Multi-stage build for optimal image size and security
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /workspace
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw dependency:go-offline -B
COPY src/ src/
RUN ./mvnw clean package -DskipTests -B

# Minimal distroless or JRE runtime image
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser
WORKDIR /app
COPY --from=builder /workspace/target/qr-restaurant-backend-0.0.1-SNAPSHOT.jar app.jar

ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8080

ENTRYPOINT ["java", "-XX:+UseZGC", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
```

---

## 5. Monitoring, Health Checks & Observability

1. **Liveness & Readiness Probes:**
   - Spring Boot Actuator endpoints:
     - Liveness: `GET /actuator/health/liveness` (Returns HTTP 200 if container is running).
     - Readiness: `GET /actuator/health/readiness` (Returns HTTP 200 if database pool is ready).
2. **Log Aggregation:**
   - Output structured JSON logs to `stdout`/`stderr` using Logback for capture by AWS CloudWatch, Datadog, or Grafana Loki.
3. **Frontend Telemetry:**
   - Integrate Sentry or LogRocket in `frontend-v2/src/main.jsx` for client-side JavaScript error tracking and Core Web Vitals monitoring.

