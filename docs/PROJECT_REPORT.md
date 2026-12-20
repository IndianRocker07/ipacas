# Academic Project Report

## 1. Student and Project Details

| Field | Details |
| :--- | :--- |
| **Student Name** | `[Enter Full Name]` |
| **Register / Roll Number** | `[Enter Register / Roll Number]` |
| **Program / Branch** | `[Enter Program / Branch, e.g., B.E. / B.Tech / MCA]` |
| **Semester / Section** | `[Enter Semester / Section]` |
| **Course / Subject Code** | `[Enter Course Name & Code]` |
| **Faculty / Guide Name** | `[Enter Faculty / Guide Name]` |
| **Institution** | `[Enter College / University Name]` |
| **Submission Date** | `[Enter Submission Date]` |
| **Project Title** | **15. Insurance Policy and Claims Administration System** |
| **System Short Name** | IPACAS |
| **Technology Stack** | Angular + Bootstrap 5 · Spring Boot (Java 21) · MySQL 8 · Postman |
| **Repository URL** | `[Enter Git Repository URL]` |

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

## 7. Step-by-Step Evidence — Screenshot Checklist

Capture and attach the following 8 screenshots in sequence as submission evidence:

- [ ] **Screenshot 1 — MySQL Database Schema & Seed Data**: Open MySQL Workbench (or CLI) showing `ipacas_db` tables (`customers`, `insurance_products`, `policies`, `claims`, `claim_documents`) and sample rows / verification query results from `sample-data.sql`.
- [ ] **Screenshot 2 — Spring Boot Backend Running**: Terminal showing `mvn spring-boot:run` started successfully on port `8080` connected to `ipacas_db` with zero errors.
- [ ] **Screenshot 3 — Dashboard Summary Page**: Browser view of `/dashboard` showing live KPI counts, expiring policies, pending documents, and recent claims from `GET /api/dashboard/summary`.
- [ ] **Screenshot 4 — Customers Module (List, Search & Validation)**: `/customers` showing populated records, searching `Amara`, and inline validation errors on invalid input.
- [ ] **Screenshot 5 — Insurance Products Module & Status Toggle**: `/products` showing insurance categories, base premiums, and toggling a product between `Active` and `Inactive`.
- [ ] **Screenshot 6 — Policies Module & Policy Renewal**: `/policies` showing customer/product linkage and completing a **Renew Policy** action producing a new `ACTIVE` policy (`201 Created`).
- [ ] **Screenshot 7 — Claims & Claim Documents Workflow**: `/claims` showing a valid claim and `/documents` filtered by `PENDING` status (plus updating a document to `VERIFIED`).
- [ ] **Screenshot 8 — Postman Test Suite Results**: Postman Collection Runner executing `postman/ipacas-postman-collection.json` showing passing `pm.test(...)` assertions across CRUD endpoints and all 4 negative/business-rule tests (`400` invalid customer, `400` claim outside policy dates, `400` claim exceeding sum insured, `409` delete policy with existing claims).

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

### 9.1 Project-Specific Functional & Business Rule Scenarios

| Test ID | Scenario Description | Endpoint / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | View live dashboard KPI summary across all entities | `GET /api/dashboard/summary` | `200 OK` matching seeded counts (6 customers, 5 products, 7 policies, 6 claims, 2 pending docs) | `[Pass / Pending Verification]` |
| **TC-02** | Create customer with invalid/blank fields and malformed email | `POST /api/customers` | `400 Bad Request` with `ApiError` and `fieldErrors` | `[Pass / Pending Verification]` |
| **TC-03** | Submit claim with `incidentDate` outside policy `startDate`..`endDate` | `POST /api/claims` | `400 Bad Request` rejecting out-of-range incident date | `[Pass / Pending Verification]` |
| **TC-04** | Submit claim with `claimedAmount` exceeding policy `sumInsured` | `POST /api/claims` | `400 Bad Request` rejecting over-insured claim amount | `[Pass / Pending Verification]` |
| **TC-05** | Attempt to delete a policy that has existing associated claims (`policyId = 1`) | `DELETE /api/policies/1` | `409 Conflict` preserving referential integrity | `[Pass / Pending Verification]` |

### 9.2 CRUD & Integration Test Matrix

| Test ID | Module | Test Case | Expected HTTP Status | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| **TC-06** | Customers | List, search (`?search=Amara`), get by ID | `200 OK` | Postman + Angular UI |
| **TC-07** | Customers | Create, update, delete (unlinked customer) | `201` / `200` / `204` | Postman + `IpacasApiIntegrationTest` |
| **TC-08** | Insurance Products | Create, update, toggle status (`PATCH /{id}/status`), delete (unlinked) | `201` / `200` / `200` / `204` | Postman + Angular UI |
| **TC-09** | Policies | Issue new policy, update terms, renew (`POST /{id}/renew`), delete (unlinked) | `201` / `200` / `201` / `204` | Postman + `IpacasApiIntegrationTest` |
| **TC-10** | Claims | Submit valid claim, update to `UNDER_REVIEW`, delete (unlinked) | `201` / `200` / `204` | Postman + `IpacasApiIntegrationTest` |
| **TC-11** | Claim Documents | List all, filter `?verificationStatus=PENDING`, create, mark `VERIFIED`, delete | `200` / `200` / `201` / `200` / `204` | Postman + Angular UI |
| **TC-12** | Error Handling | Request non-existent ID (e.g., `/api/customers/99999`) | `404 Not Found` (`ApiError`) | `IpacasApiIntegrationTest` / Postman |

---

## 10. Final Submission Checklist

- [x] **Project Report Completed**: Sections 1–10 structured in [`docs/PROJECT_REPORT.md`](PROJECT_REPORT.md) (student details placeholders ready to fill).
- [x] **REST API Summary Documented**: Complete reference, sample payloads, `ApiError`, and rules in [`docs/API_SUMMARY.md`](API_SUMMARY.md).
- [x] **Postman Collection Ready**: v2.1.0 collection (34 requests) covering all 5 resources, Dashboard, and 4 negative/business rule tests in [`postman/ipacas-postman-collection.json`](../postman/ipacas-postman-collection.json).
- [x] **Database Scripts Created**: [`database/schema.sql`](../database/schema.sql), [`database/sample-data.sql`](../database/sample-data.sql), and [`database/er-diagram.md`](../database/er-diagram.md).
- [x] **Setup & Security Guide**: Environment-variable-based DB config and step-by-step instructions in [`README.md`](../README.md).
- [ ] **Backend Build & Tests Verified**: Run `mvn test` inside `backend/` and confirm all `IpacasApiIntegrationTest` cases pass.
- [ ] **Frontend Build Verified**: Verify Angular app compiles and serves cleanly in `frontend/`.
- [ ] **Live MySQL Seed Verified**: Run `schema.sql` and `sample-data.sql` in MySQL 8 and confirm `V1`–`V9` verification queries.
- [ ] **Screenshots Captured**: Complete Screenshots 1–8 listed in Section 7 before final PDF/archive submission.
- [ ] **Student Details Filled**: Replace all `[Enter ...]` placeholders in Section 1 and update test statuses in Section 9 after live run.
