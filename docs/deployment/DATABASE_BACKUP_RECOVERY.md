# Database Backup and Disaster Recovery Runbook

**Product:** Restaurant QR Ordering Platform (`qr_restaurant_db`)  
**Database Engine:** MariaDB / MySQL 8.0+  
**Target Architecture:** Multi-Tenant Relational Database  
**Date:** November 3, 2026  

---

## 1. Overview & Disaster Recovery Targets

This operational runbook defines backup procedures, disaster recovery protocols, and restoration workflows for the Restaurant QR Ordering System's relational database.

### Recovery Objectives:
- **RPO (Recovery Point Objective):** < 15 minutes (Max acceptable data loss during catastrophe).
- **RTO (Recovery Time Objective):** < 30 minutes (Max acceptable downtime to restore service).

---

## 2. Backup Strategy

```mermaid
flowchart TD
    DB[(Production MySQL/MariaDB)] --> Daily["Daily Full Logical Dump<br/>(mysqldump / Cloud Snapshot)"]
    DB --> Binlog["Continuous Binary Logging<br/>(binlog for PITR)"]
    Daily --> Encrypt["AES-256 Encryption"]
    Binlog --> Encrypt
    Encrypt --> Offsite["Off-site Cold Storage<br/>(AWS S3 / GCS Bucket)"]
    Offsite --> Retention["30-Day Automated Retention Lifecycle"]
```

### 2.1 Automated Nightly Backup (Logical Dump)
Execute a consistent logical export of `qr_restaurant_db` using `mysqldump` with single-transaction guarantees to prevent table locks during active service:

```bash
# Recommended Nightly Backup Command (Executed via Cron or Task Scheduler)
mysqldump \
  --host="${DB_HOST}" \
  --port="${DB_PORT:-3306}" \
  --user="${DB_BACKUP_USER}" \
  --password="${DB_BACKUP_PASSWORD}" \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  --default-character-set=utf8mb4 \
  --set-gtid-purged=OFF \
  qr_restaurant_db | gzip > "/var/backups/db/qr_restaurant_db_$(date +%Y%m%d_%H%M%S).sql.gz"
```

### 2.2 Point-In-Time Recovery (PITR)
- **Binary Logging:** Ensure `log_bin = ON` and `binlog_format = ROW` are enabled in `my.cnf`.
- **Binlog Retention:** Retain binary logs for a minimum of 7 days to enable restoration to any exact second between full dumps.

---

## 3. Safe Restoration Runbook

> [!CAUTION]
> **CRITICAL PRODUCTION RULE:** Never execute restoration commands directly into an active, healthy production database without first creating a pre-restoration snapshot.

### Step 1: Provision Isolated Target Instance
Never overwrite an in-flight production database. Provision a fresh staging instance or a temporary recovery database:
```sql
CREATE DATABASE qr_restaurant_db_recovered 
  CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;
```

### Step 2: Decompress & Restore from Logical Dump
```bash
# Unpack and stream SQL dump into the recovery database
gunzip < /var/backups/db/qr_restaurant_db_YYYYMMDD_HHMMSS.sql.gz | \
  mysql --host="${TARGET_HOST}" \
        --user="${RESTORE_USER}" \
        --password="${RESTORE_PASSWORD}" \
        qr_restaurant_db_recovered
```

### Step 3: Replay Binary Logs (If PITR is Required)
To recover transactions that occurred between the dump timestamp and the failure event:
```bash
mysqlbinlog \
  --start-datetime="2026-11-03 00:00:00" \
  --stop-datetime="2026-11-03 14:30:00" \
  /var/log/mysql/mysql-bin.000* | \
  mysql -u "${RESTORE_USER}" -p qr_restaurant_db_recovered
```

### Step 4: Verification & Integrity Audit
Execute the following verification queries before pointing the application to the recovered database:
```sql
-- 1. Verify entity counts
SELECT 'restaurants' AS entity, COUNT(*) AS count FROM qr_restaurant_db_recovered.restaurants
UNION ALL
SELECT 'users', COUNT(*) FROM qr_restaurant_db_recovered.users
UNION ALL
SELECT 'categories', COUNT(*) FROM qr_restaurant_db_recovered.categories
UNION ALL
SELECT 'dishes', COUNT(*) FROM qr_restaurant_db_recovered.dishes
UNION ALL
SELECT 'restaurant_tables', COUNT(*) FROM qr_restaurant_db_recovered.restaurant_tables
UNION ALL
SELECT 'orders', COUNT(*) FROM qr_restaurant_db_recovered.orders;

-- 2. Verify most recent order timestamp
SELECT MAX(created_at) AS latest_order_timestamp FROM qr_restaurant_db_recovered.orders;
```

### Step 5: Switch Application Traffic
Update `SPRING_DATASOURCE_URL` in the Spring Boot backend configuration to point to the verified restored database and restart the application containers.

---

## 4. Production Schema Migration Transition

Currently, the application relies on `spring.jpa.hibernate.ddl-auto=update`. To ensure production stability and zero accidental schema loss:

1. **Step 1 (Pre-Deployment):** Extract current live DDL:
   ```bash
   mysqldump --no-data --routines qr_restaurant_db > V1__initial_schema.sql
   ```
2. **Step 2 (Migration Tool Integration):** Add `org.flywaydb:flyway-core` and `flyway-mysql` to `backend/pom.xml`.
3. **Step 3 (Configuration):** In `application-prod.properties`, set:
   ```properties
   spring.jpa.hibernate.ddl-auto=validate
   spring.flyway.enabled=true
   spring.flyway.baseline-on-migrate=true
   ```
4. **Benefit:** Every schema change is explicitly versioned in Git (`V2__add_index.sql`), preventing unapproved or destructive DDL executions.

