<img src="assets/icon.svg" width="64" height="64" alt="IPACAS icon">

# IPACAS — Insurance Policy and Claims Administration System

A full-stack insurance operations application built with **Angular + Bootstrap 5**, **Spring Boot (Java 21)**, and **MySQL 8 (InnoDB)**. It manages customers, insurance products, policies (including renewals), claims (with validity and sum-insured enforcement), and claim documents with verification tracking.

---

## Documentation & Deliverables

- **REST API Reference:** [`docs/API_SUMMARY.md`](docs/API_SUMMARY.md)
- **Entity-Relationship Diagram:** [`database/er-diagram.md`](database/er-diagram.md)
- **Academic Project Report:** [`docs/PROJECT_REPORT.md`](docs/PROJECT_REPORT.md)
- **Postman Collection (v2.1.0):** [`postman/ipacas-postman-collection.json`](postman/ipacas-postman-collection.json)

---

## Architecture Overview

```text
Angular + Bootstrap 5 (http://localhost:4200, proxy.conf.json -> /api)
        │  HTTP / JSON (/api/*)
        ▼
Spring Boot REST API (http://localhost:8080)
  ├── Controllers  (REST endpoints + Jakarta Bean Validation + ApiError advice)
  ├── Services     (Business rules, date/amount validation, status & delete guards)
  └── Repositories (Spring Data JPA)
        │  JDBC
        ▼
MySQL 8 InnoDB Database (ipacas_db)
```

---

## Directory Structure

```text
ipacas/
├── backend/                               # Spring Boot (Java 21, Maven) REST API + integration tests
├── frontend/                              # Angular + Bootstrap 5 frontend SPA
├── database/
│   ├── schema.sql                         # MySQL 8.0.16+ InnoDB DDL script (ipacas_db)
│   ├── sample-data.sql                    # Synthetic seed dataset (6 customers, 5 products, 7 policies, 6 claims, 10 documents)
│   └── er-diagram.md                      # ER diagram documentation
├── postman/
│   └── ipacas-postman-collection.json     # Postman v2.1.0 collection (34 requests + pm.test assertions)
├── docs/
│   ├── API_SUMMARY.md                     # Endpoints, payloads, ApiError & rules
│   └── PROJECT_REPORT.md                  # Academic submission report (Sections 1–10)
├── .gitignore                             # Ignores build output, node_modules, .env, secrets
└── README.md
```

---

## Prerequisites

- **Java:** JDK 21+
- **Maven:** 3.9+
- **Node.js:** 20+ (with `npm`)
- **MySQL:** 8.0.16+ (required for enforced `CHECK` constraints)
- **Postman:** Desktop or web client (optional, for API verification)

---

## 1. Database Setup (MySQL 8)

Load the schema and sample data scripts (note that `database/schema.sql` creates `ipacas_db` if it does not exist):

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/sample-data.sql
```

On Windows PowerShell:

```powershell
Get-Content database/schema.sql -Raw | mysql -u root -p
Get-Content database/sample-data.sql -Raw | mysql -u root -p
```

The seed script populates **6 customers**, **5 insurance products** (4 active, 1 inactive: `PROD-TRVL-01`), **7 policies** (`POL-2026-000101` expires in 12 days for the dashboard alert; `POL-2026-000102` has no claims), **6 claims** (one per status), and **10 claim documents** (`PENDING`: 2, `RECEIVED`: 3, `VERIFIED`: 4, `REJECTED`: 1).

---

## 2. Environment Variable Configuration

> **Security Note:** Never commit real database passwords, API keys, or `.env` files to version control. Configure credentials exclusively via environment variables (`.env` and `*.local.properties` are excluded in `.gitignore`).

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `DB_URL` | JDBC connection URL for MySQL 8 | `jdbc:mysql://localhost:3306/ipacas_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | `<your-local-password>` |
| `SERVER_PORT` | Backend HTTP port *(optional)* | `8080` |
| `JPA_DDL_AUTO` | Hibernate DDL strategy *(optional)* | `update` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin(s) *(optional)* | `http://localhost:4200` |

**Windows PowerShell:**

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/ipacas_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="<your-local-password>"
```

**macOS / Linux (Bash/Zsh):**

```bash
export DB_URL="jdbc:mysql://localhost:3306/ipacas_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
export DB_USERNAME="root"
export DB_PASSWORD="<your-local-password>"
```

---

## 3. Running the Spring Boot Backend

From the `backend/` directory (with the environment variables above set in the same shell):

```bash
cd backend
mvn spring-boot:run
```

The API will be available at **`http://localhost:8080/api`**.

### Running Backend Tests

Runs `IpacasApiIntegrationTest` against the test configuration (`backend/src/test/resources/application-test.properties`):

```bash
cd backend
mvn test
```

---

## 4. Running the Angular Frontend

In a separate terminal:

```bash
cd frontend
npm install
npm start
```

Open **`http://localhost:4200`** in your browser. The Angular dev server forwards `/api` requests to `http://localhost:8080` via `frontend/proxy.conf.json`.

---

## 5. Importing & Running the Postman Collection

1. Open Postman and click **Import**.
2. Select [`postman/ipacas-postman-collection.json`](postman/ipacas-postman-collection.json).
3. Verify the collection variable `baseUrl` is set to `http://localhost:8080/api`.
4. Ensure MySQL `ipacas_db` is seeded (`database/sample-data.sql`) and the backend is running.
5. Run individual requests or use **Run collection** (Folders `1` through `7`) to verify:
   - Dashboard summary (`GET /dashboard/summary`)
   - Full CRUD flows for Customers, Insurance Products, Policies, Claims, and Claim Documents
   - Customer search (`?search=Amara`), product status toggle (`PATCH /insurance-products/{id}/status`), policy renewal (`POST /policies/{id}/renew` → `201 Created`), and pending document filtering (`?verificationStatus=PENDING`)
   - Negative & business rule tests: invalid customer input (`400`), claim outside policy validity dates (`400`), claim exceeding sum insured (`400`), and deleting a policy with existing claims (`409`)

---

## Key Business Rules

- **Unique Identifiers:** Customer code, customer email, product code, policy number, and claim number must be unique (`409 Conflict`).
- **Policy Validity & Renewal:** `endDate` must follow `startDate`; `sumInsured >= premiumAmount`; new policies require an active product; `CANCELLED` policies cannot be renewed (`400 Bad Request`).
- **Claim Validation:** `incidentDate` must fall inside the policy validity window, `claimDate >= incidentDate`, `claimedAmount <= sumInsured`, and `approvedAmount` is required when `claimStatus` is `APPROVED` (`400 Bad Request`).
- **Deletion Guards:** Customers/products linked to policies, policies linked to claims, and claims linked to claim documents cannot be deleted (`409 Conflict`).
