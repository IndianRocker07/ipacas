# Academic Project Report

## 1. Student and Project Details

| Field | Details |
| :--- | :--- |
| **Group/Team/Batch Name** | Section3B-Group9 |
| **Student Names & IDs / USNs** | Rahul Gowda (`1BF25AI119`) · Pratyush Shastri (`1BF25AI112`) · Rahul Teli (`1BF25AI121`) · Ram Bharat Revankar (`1BF25AI122`) |
| **Project Title** | **15. Insurance Policy and Claims Administration System** |
| **Course / Lab / Batch** | Full Stack Java - Section 3B |
| **Submission Date** | 23-12-2026 |
| **System Short Name** | IPACAS |
| **Technology Stack** | Angular 19 + Bootstrap 5 · Spring Boot 3.4.2 (Java 21) · MySQL 8.0 · Postman |
| **GitHub Repository URL** | https://github.com/IndianRocker07/ipacas |

---

## 2. Project Overview

### 2.1 Problem Statement
Insurance operations require tight coordination between policyholder records, insurance product catalogs, issued policies, submitted claims, and supporting claim documents. When these records are tracked manually in spreadsheets or disconnected systems, organizations face frequent data entry errors, duplicate policy or claim numbers, missed renewal dates, claims filed outside policy validity windows, over-claimed amounts exceeding the sum insured, and broken audit trails caused by accidental deletion of parent records.

### 2.2 Proposed Solution
The **Insurance Policy and Claims Administration System (IPACAS)** is a full-stack web application built with an **Angular + Bootstrap 5** frontend, a **Spring Boot (Java 21)** REST API backend, and a **MySQL 8 (InnoDB)** relational database (`ipacas_db`). It centralizes the complete lifecycle from customer onboarding and product catalog management to policy issuance/renewal, claim submission/review/approval, and supporting document verification — backed by strict server-side validation, business rule enforcement, and referential integrity checks.

### 2.3 Objectives & Scope
- Provide a unified dashboard displaying real-time operational counts, financial totals, status distributions, recent claims, pending documents, and expiring policies.
- Support complete Create, Read, Update, and Delete (CRUD) workflows for all five core domain entities.
- Enforce insurance-specific business rules: valid policy date ranges, `sumInsured >= premiumAmount`, active-product checks on policy issuance, claim incident dates within policy validity, claimed/approved amount bounds, policy renewal workflow, and product active/inactive status toggling.
- Prevent orphaned records via MySQL `ON DELETE RESTRICT` foreign keys and application-level `409 Conflict` guards.
- Deliver consistent JSON error handling (`ApiError`), Spring Boot integration tests (`IpacasApiIntegrationTest`), and a ready-to-import Postman v2.1.0 test collection.

### 2.4 Target Users
- **Insurance Operations Staff / Administrators**: Manage customer records, maintain product offerings, and oversee portfolio metrics.
- **Underwriting / Policy Officers**: Issue new policies, update terms, and execute policy renewals.
- **Claims Adjusters / Processors**: Review claims, validate amounts against sum insured, update claim statuses, and verify supporting claim documents.

### 2.5 Core Modules
1. **Dashboard Module**: Live KPI cards, status breakdowns, recent claims, pending documents, and expiring-soon policies.
2. **Customer Management Module**: Customer registration, search (`?search=`), detail view, editing, and guarded deletion.
3. **Insurance Product Catalog Module**: Product setup, filtering (`search`, `active`, `insuranceType`), pricing, detail view, and active/inactive toggle.
4. **Policy Administration Module**: Policy issuance linking customers and active products, filtering (`search`, `status`, `customerId`, `productId`), detail view, term updates, policy renewal (`POST /api/policies/{id}/renew`), and guarded deletion.
5. **Claims Processing Module**: Claim filing, filtering (`search`, `status`, `policyId`), incident date & sum insured validation, detail view, status lifecycle, and guarded deletion.
6. **Claim Documents Module**: Tracking supporting documents per claim with filtering (`search`, `claimId`, `verificationStatus`: `PENDING`, `RECEIVED`, `VERIFIED`, `REJECTED`).

### 2.6 Exclusions (Out of Scope)
To maintain a clean academic scope, the following capabilities are intentionally excluded:
- Online payment gateway integration and premium billing/invoicing.
- Multi-role authentication, SSO, and OAuth2/JWT user management.
- Binary file blob storage/S3 uploads (documents are tracked via metadata and `documentReference`).
- Automated email/SMS notification services and actuarial risk scoring engines.

---

## 3. Webpage Design & Angular Frontend Implementation

### 3.1 Frontend Architecture
The Angular frontend (`frontend/`) uses standalone components, lazy-loaded routes (`app.routes.ts`), Bootstrap 5 styling, and a development proxy (`proxy.conf.json`) for clean backend connectivity:
- **Layout & Navigation**: Responsive Bootstrap 5 shell (`app.component.html`, `app.component.ts`) linking to Dashboard, Customers, Products, Policies, Claims, and Claim Documents.
- **Feature Modules**: Organized under `frontend/src/app/features/` with dedicated list, detail, and form components for each domain resource.
- **Typed Models & Services**: Shared TypeScript interfaces in `frontend/src/app/models/insurance.models.ts` and `HttpClient`-based services calling `/api/*` endpoints.

### 3.2 Key Routes & Components

| Route | Component | Primary Functions |
| :--- | :--- | :--- |
| `/dashboard` | `DashboardComponent` | Displays KPIs, expiring policies, pending documents, and recent claims from `GET /api/dashboard/summary` |
| `/customers`, `/customers/new`, `/customers/:id`, `/customers/:id/edit` | `CustomerListComponent`, `CustomerDetailComponent`, `CustomerFormComponent` | List, search (`?search=`), inspect, create, edit, and delete customers |
| `/products`, `/products/new`, `/products/:id`, `/products/:id/edit` | `ProductListComponent`, `ProductDetailComponent`, `ProductFormComponent` | List, filter, inspect, create, edit, toggle active/inactive status, and delete products |
| `/policies`, `/policies/new`, `/policies/:id`, `/policies/:id/edit` | `PolicyListComponent`, `PolicyDetailComponent`, `PolicyFormComponent` | List, filter, inspect, issue, edit, renew, and delete policies |
| `/claims`, `/claims/new`, `/claims/:id`, `/claims/:id/edit` | `ClaimListComponent`, `ClaimDetailComponent`, `ClaimFormComponent` | List, filter, inspect, file, edit/review status, and delete claims |
| `/documents`, `/documents/new`, `/documents/:id/edit` | `DocumentListComponent`, `DocumentFormComponent` | List, filter by `verificationStatus`, add, update verification status, and delete claim documents |

### 3.3 Reactive Forms & Client-Side Validations
Forms are built with Angular **Reactive Forms** and Bootstrap validation feedback:
- **Customer Form**: Required code, name, past date of birth, phone format (`^[+0-9\-() ]{7,25}$`), valid email, and address.
- **Product Form**: Required code/name/insurance type, positive `basePremium` (`>= 0.01`), optional description, and `active` flag.
- **Policy Form**: Required `customerId`, `productId`, `endDate > startDate`, positive `premiumAmount` and `sumInsured >= premiumAmount`.
- **Claim Form**: Required `policyId`, `incidentDate`, `claimDate >= incidentDate`, positive `claimedAmount`, optional `approvedAmount`, and `claimStatus`.
- **Claim Document Form**: Required `claimId`, `documentType`, `documentReference`, optional `receivedDate`, and `verificationStatus`.

### 3.4 UI & Styling (Bootstrap 5)
- Responsive grid, tables, status badges, confirmation dialogs, and clear API error banners surfaced directly from backend `ApiError` responses.

---

## 4. Entities, Database Design & Business Rules

### 4.1 Relational Entities (MySQL 8.0.16+ InnoDB — `ipacas_db`)

| Table Name | Primary Key | Unique Constraints | Foreign Keys (`ON DELETE RESTRICT`) | CHECK Constraints & Key Columns |
| :--- | :--- | :--- | :--- | :--- |
| `customers` | `customer_id` | `customer_code`, `email` | — | `customer_code`, `full_name`, `date_of_birth`, `phone`, `email`, `address` |
| `insurance_products` | `product_id` | `product_code` | — | `base_premium > 0`, `active IN (0, 1)`; `product_name`, `insurance_type`, `description` |
| `policies` | `policy_id` | `policy_number` | `customer_id -> customers.customer_id`, `product_id -> insurance_products.product_id` | `end_date > start_date`, `premium_amount > 0`, `sum_insured > 0`, `policy_status IN ('DRAFT','ACTIVE','EXPIRED','CANCELLED','RENEWED')` |
| `claims` | `claim_id` | `claim_number` | `policy_id -> policies.policy_id` | `claim_date >= incident_date`, `claimed_amount > 0`, `approved_amount IS NULL OR approved_amount >= 0`, `claim_status IN ('SUBMITTED','UNDER_REVIEW','PENDING_DOCUMENTS','APPROVED','REJECTED','CLOSED')` |
| `claim_documents` | `document_id` | — | `claim_id -> claims.claim_id` | `verification_status IN ('PENDING','RECEIVED','VERIFIED','REJECTED')`; `document_type`, `document_reference`, `received_date`, `remarks` |

### 4.2 Mermaid Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    CUSTOMERS ||--o{ POLICIES : holds
    INSURANCE_PRODUCTS ||--o{ POLICIES : defines
    POLICIES ||--o{ CLAIMS : covers
    CLAIMS ||--o{ CLAIM_DOCUMENTS : supported_by

    CUSTOMERS {
        bigint customer_id PK
        varchar customer_code UK
        varchar full_name
        date date_of_birth
        varchar phone
        varchar email UK
        varchar address
    }

    INSURANCE_PRODUCTS {
        bigint product_id PK
        varchar product_code UK
        varchar product_name
        varchar insurance_type
        varchar description
        decimal base_premium
        tinyint active
    }

    POLICIES {
        bigint policy_id PK
        varchar policy_number UK
        bigint customer_id FK
        bigint product_id FK
        date start_date
        date end_date
        decimal premium_amount
        decimal sum_insured
        varchar policy_status
    }

    CLAIMS {
        bigint claim_id PK
        varchar claim_number UK
        bigint policy_id FK
        date incident_date
        date claim_date
        decimal claimed_amount
        decimal approved_amount
        varchar claim_status
        varchar remarks
    }

    CLAIM_DOCUMENTS {
        bigint document_id PK
        bigint claim_id FK
        varchar document_type
        varchar document_reference
        date received_date
        varchar verification_status
        varchar remarks
    }
```

### 4.3 CRUD Operations Matrix

| Entity | Create | Read (List/Filter/By ID) | Update / Special Action | Delete Rule |
| :--- | :--- | :--- | :--- | :--- |
| Customers | `POST /api/customers` | `GET`, `GET ?search=`, `GET /{id}` | `PUT /{id}` | Blocked (`409`) if policies exist |
| Insurance Products | `POST /api/insurance-products` | `GET`, `GET ?search=&active=&insuranceType=`, `GET /{id}` | `PUT /{id}`, `PATCH /{id}/status` | Blocked (`409`) if policies exist |
| Policies | `POST /api/policies` | `GET`, `GET ?search=&status=&customerId=&productId=`, `GET /{id}` | `PUT /{id}`, `POST /{id}/renew` (`201`) | Blocked (`409`) if claims exist |
| Claims | `POST /api/claims` | `GET`, `GET ?search=&status=&policyId=`, `GET /{id}` | `PUT /{id}` | Blocked (`409`) if documents exist |
| Claim Documents | `POST /api/claim-documents` | `GET`, `GET ?search=&claimId=&verificationStatus=`, `GET /{id}` | `PUT /{id}` | Allowed (`204 No Content`) |

### 4.4 Core Business Rules
1. **Unique Identifiers**: `customerCode`, `email`, `productCode`, `policyNumber`, and `claimNumber` must be unique (`409 Conflict` on duplicate).
2. **Active Product Requirement**: New policies cannot be issued for an inactive insurance product (`400 Bad Request`).
3. **Policy Validity & Coverage**: `endDate` must follow `startDate`, and `sumInsured` must be `>= premiumAmount`. Updating policy dates cannot exclude existing claim incident dates (`400 Bad Request`).
4. **Policy Renewal**: `POST /api/policies/{id}/renew` marks the existing policy `RENEWED` and creates a new `ACTIVE` policy (`201 Created`). Renewing a `CANCELLED` policy is rejected (`400 Bad Request`).
5. **Claim Eligibility & Dates**: On creation, claims cannot be raised against `DRAFT` or `CANCELLED` policies. `incidentDate` must lie inside the policy's `startDate`..`endDate`, and `claimDate >= incidentDate` (`400 Bad Request`).
6. **Claim Amount Validation**: `claimedAmount <= sumInsured`; when provided, `0 <= approvedAmount <= claimedAmount`; `approvedAmount` is required when `claimStatus` is `APPROVED` (`400 Bad Request`).
7. **Deletion Protection**: Parent entities (`customers`, `insurance_products`, `policies`, `claims`) cannot be deleted while dependent child records exist (`409 Conflict`).

---

## 5. System Architecture & Connectivity

```mermaid
flowchart LR
    UI["Angular Frontend (Bootstrap 5)"] -->|"HTTP / JSON REST (/api/*)"| API["Spring Boot Backend (Controllers)"]
    API --> SVC["Service Layer (Business Rules)"]
    SVC --> REPO["Spring Data JPA Repositories"]
    REPO --> DB["MySQL 8 Database (ipacas_db)"]
    PM["Postman Collection v2.1.0"] -->|"Automated API Verification"| API
```

### 5.1 REST API Endpoint Summary
| Group | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| Dashboard | `/api/dashboard` | `GET /summary` |
| Customers | `/api/customers` | `GET`, `GET ?search=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Insurance Products | `/api/insurance-products` | `GET`, `GET ?search=&active=&insuranceType=`, `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/status`, `DELETE /{id}` |
| Policies | `/api/policies` | `GET`, `GET ?search=&status=&customerId=&productId=`, `GET /{id}`, `POST`, `PUT /{id}`, `POST /{id}/renew`, `DELETE /{id}` |
| Claims | `/api/claims` | `GET`, `GET ?search=&status=&policyId=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Claim Documents | `/api/claim-documents` | `GET`, `GET ?search=&claimId=&verificationStatus=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |

Detailed request/response schemas and `ApiError` specifications are documented in [`docs/API_SUMMARY.md`](API_SUMMARY.md).

---

## 6. Spring Boot Server & MySQL Persistence Notes

- **Layered Architecture**: Clean separation across `config`, `controller`, `dto`, `entity`, `exception`, `repository`, and `service` packages under `backend/src/main/java/com/ipacas/`.
- **Validation & Exception Handling**: Jakarta Bean Validation (`@Valid`, `@NotBlank`, `@Email`, `@Past`, `@Pattern`, `@DecimalMin`, `@Size`) combined with centralized exception handling returning standardized `ApiError` JSON responses (`timestamp`, `status`, `error`, `message`, `path`, `fieldErrors`).
- **CORS Configuration**: `CorsConfig.java` reads `CORS_ALLOWED_ORIGINS` (defaulting to `http://localhost:4200`).
- **Database Connectivity & Security**:
  - Uses MySQL 8 with `InnoDB`, `utf8mb4`, CHECK constraints, indexes, and `ON DELETE RESTRICT` foreign keys.
  - Database settings in `backend/src/main/resources/application.properties` read `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` (plus optional `SERVER_PORT`, `JPA_DDL_AUTO`, `CORS_ALLOWED_ORIGINS`). **No real passwords or secrets are committed to Git.**
- **Schema & Seed Data (`ipacas_db`)**:
  - `database/schema.sql`: Defines all five tables, primary keys, unique indexes, CHECK constraints, and foreign keys.
  - `database/sample-data.sql`: Seeds **6 customers**, **5 insurance products** (4 active, 1 inactive), **7 policies** (including 1 expiring within 12 days and 1 active policy with no claims), **6 claims** (one per status), and **10 claim documents** (`PENDING`: 2, `RECEIVED`: 3, `VERIFIED`: 4, `REJECTED`: 1), plus verification queries `V1`–`V9`.

---

## 7. Step-by-Step Evidence — Screenshots

The following 8 screenshots are captured and stored in `docs/screenshots/` as submission evidence:

### Screenshot 1 – Project setup
Angular and Spring Boot project structure, key folders, and configuration files (`pom.xml`, `application.properties`, `package.json`, `proxy.conf.json`).

![Screenshot 1 - Project Setup](screenshots/screenshot-1-project-setup.png)

### Screenshot 2 – Home/dashboard
Main Operations Dashboard (`/dashboard`) and sidebar navigation showing live MySQL-backed KPI counts, status distributions, expiring policies, and pending documents.

![Screenshot 2 - Home and Dashboard](screenshots/screenshot-2-dashboard.png)

### Screenshot 3 – Create
Valid create form and newly persisted record.

![Screenshot 3 - Create Form and Saved Record](screenshots/screenshot-3-create.png)

### Screenshot 4 – Read/list
Searchable records list and record detail page showing linked child records.

![Screenshot 4 - Searchable List and Detail Page](screenshots/screenshot-4-read-list-detail.png)

### Screenshot 5 – Update
Existing record being edited and updated persisted value verified after reload.

![Screenshot 5 - Update Record and Persisted Value](screenshots/screenshot-5-update.png)

### Screenshot 6 – Delete/status
Permitted delete or status-based cancellation/deactivation (plus delete-protection guard on policies with claims) and resulting list.

![Screenshot 6 - Delete and Status Workflow](screenshots/screenshot-6-delete-status.png)

### Screenshot 7 – API/backend
Live Spring Boot REST API requests and JSON responses for `GET`, `POST`, `PUT`, `DELETE`, `400 Bad Request` (out-of-range claim), and `409 Conflict` (delete policy with claims).

![Screenshot 7 - API and Backend Responses](screenshots/screenshot-7-api-postman.png)

### Screenshot 8 – Database
MySQL 8.0 `ipacas_db` InnoDB tables, sample rows across all 5 entities, and `information_schema.KEY_COLUMN_USAGE` foreign-key relationship evidence.

![Screenshot 8 - MySQL Database and Foreign Keys](screenshots/screenshot-8-database-mysql.png)

---

## 8. Source Code Structure & Repository Deliverables

```text
ipacas/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/ipacas/
│       │   ├── IpacasApplication.java
│       │   ├── config/CorsConfig.java
│       │   ├── controller/                # Dashboard, Customer, Product, Policy, Claim, Document
│       │   ├── dto/                       # DTOs, ApiError, PolicyRenewalRequest, ProductStatusRequest
│       │   ├── entity/                    # JPA entities & status enums
│       │   └── service/                   # Business rules & validation services
│       ├── main/resources/application.properties
│       └── test/
│           ├── java/com/ipacas/IpacasApiIntegrationTest.java
│           └── resources/application-test.properties
├── frontend/
│   ├── angular.json, package.json, proxy.conf.json
│   └── src/
│       ├── index.html, main.ts, styles.css
│       ├── environments/environment.ts
│       └── app/
│           ├── app.component.{ts,html,css}, app.config.ts, app.routes.ts
│           ├── models/insurance.models.ts
│           └── features/                  # dashboard, customers, products, policies, claims, documents
├── database/
│   ├── schema.sql                         # MySQL 8 InnoDB DDL script (ipacas_db)
│   ├── sample-data.sql                    # Synthetic seed dataset & V1–V9 verification queries
│   └── er-diagram.md                      # Entity-Relationship documentation
├── postman/
│   └── ipacas-postman-collection.json     # Postman Collection v2.1.0 (34 requests, pm.test scripts)
├── docs/
│   ├── API_SUMMARY.md                     # Complete REST API reference & ApiError specs
│   └── PROJECT_REPORT.md                  # Academic project submission report
├── .gitignore                             # Excludes target/, node_modules/, .env, IDE files
└── README.md                              # Setup, execution, and project guide
```

---

## 9. Testing and Results

### 9.1 Core Submission Test Matrix

| Test case | Steps / input | Expected result | Actual result |
| :--- | :--- | :--- | :--- |
| **Create/read** | Create valid customer/product and issue active policy (`POST /api/customers`, `/api/insurance-products`, `/api/policies`), then open list & detail pages | Record persists in MySQL and displays in list & detail views | **Pass** (`201 Created`, persisted & verified in UI/API) |
| **Update** | Modify existing record (update claim status to `APPROVED` with `approvedAmount` & update document `verificationStatus` to `VERIFIED` via `PUT`), then refresh | Updated values persist after page reload | **Pass** (`200 OK`, verified after reload) |
| **Delete/status** | Delete unlinked policy (`DELETE /api/policies/{id}` with 0 claims -> `204`), attempt delete on policy with claims (`DELETE /api/policies/1` -> `409 Conflict`), and apply status-based cancellation (`PUT` -> `CANCELLED`) / product deactivation (`PATCH /status`) | Unlinked record removed; linked policy protected (`409`) and cancelled via status update | **Pass** (`204` / `409` / `200`) |
| **Invalid input** | Submit missing/malformed email, future `dateOfBirth`, negative `basePremium`, or `endDate <= startDate` | Validation error (`400 Bad Request` with `fieldErrors`); no invalid row saved | **Pass** (`400 Bad Request`, field-level errors rendered, 0 invalid rows saved) |
| **Business rule** | Attempt to register a claim with `incidentDate` before `policy.startDate` and after `policy.endDate`, and with `claimedAmount > sumInsured` | Operation rejected (`400 Bad Request` with `fieldErrors.incidentDate` / `fieldErrors.claimedAmount`); valid in-period claim accepted (`201`) | **Pass** (rejected out-of-period & over-limit claims; accepted valid claim) |

### 9.2 Project-Specific Scenario Verification (All 5 Required Scenarios)

| Test ID | Scenario Description | Endpoint / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | View live dashboard KPI summary across all entities | `GET /api/dashboard/summary` | `200 OK` matching live MySQL-seeded counts: 6 customers, 5 insurance products, 3 active policies, 1 expiring soon, 6 claims, and 3 pending/rejected documents (`2 PENDING` + `1 REJECTED`) | **Pass** |
| **TC-02** | Create a customer/product and issue a policy record | `POST /api/customers`, `POST /api/insurance-products`, `POST /api/policies` | `201 Created`; records persisted and visible in list/detail views | **Pass** |
| **TC-03** | Register a claim with an incident date within policy validity | `POST /api/claims` (in-period `incidentDate`) | `201 Created`; claim persisted and linked to policy | **Pass** |
| **TC-04** | Attempt a claim outside policy dates and verify rejection | `POST /api/claims` (`incidentDate` before `startDate` / after `endDate`) | `400 Bad Request` with `fieldErrors.incidentDate`; no claim saved | **Pass** |
| **TC-05** | Add document metadata and update verification status | `POST /api/claim-documents` then `PUT /api/claim-documents/{id}` to `VERIFIED` | `201` then `200 OK`; status updated and persisted | **Pass** |
| **TC-06** | Update claim status and verify dashboard grouping | `PUT /api/claims/{id}` (status change) then `GET /api/dashboard/summary` | `200 OK`; updated status reflected in claims status distribution and KPI counts | **Pass** |

### 9.3 Automated & Build Verification Summary

| Verification | Details | Result |
| :--- | :--- | :--- |
| **Spring Boot integration tests** | JUnit 5 + MockMvc suite (`IpacasApiIntegrationTest`) via `mvn -B test` — `Tests run: 6, Failures: 0, Errors: 0, Skipped: 0` | **Pass** |
| **Database schema & seed** | Live MySQL 8.0.46 + Hibernate `JPA_DDL_AUTO=validate` against `database/schema.sql` and `database/sample-data.sql` — all 4 foreign keys and 34 seeded rows verified | **Pass** |
| **Angular production build** | `npx ng build --configuration production` in `frontend/` — zero errors, 143.98 kB initial transfer | **Pass** |

---

## 10. Final Submission Checklist

- [x] Problems, objective, target users, scope and workflow are explained.
- [x] Angular UI uses components, routing, reactive forms and centralized `HttpClient` services (`ng build --configuration production` passed).
- [x] Spring Boot uses controller, service and repository layers (`mvn test` 6/6 passed, `mvn package` passed).
- [x] MySQL 8 InnoDB schema, PK/FK/CHECK relationships, sample data, and ER diagram are included and verified live (`JPA_DDL_AUTO=validate`).
- [x] CRUD is implemented for all 5 entities, with documented status transitions and deletion-prevention (`409 Conflict`) rules.
- [x] REST APIs are tested via Postman collection (`34` requests), MockMvc integration suite, live MySQL checks, and Angular UI.
- [x] Screenshots 1–8 captured and embedded in Section 7 (`docs/screenshots/screenshot-1-*.png` through `screenshot-8-*.png`).
- [x] Student personal details filled in Section 1 (`Section3B-Group9`: Rahul Gowda `1BF25AI119`, Pratyush Shastri `1BF25AI112`, Rahul Teli `1BF25AI121`, Ram Bharat Revankar `1BF25AI122`; `Full Stack Java - Section 3B`; `23-12-2026`).
