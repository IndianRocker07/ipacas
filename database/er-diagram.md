# IPACAS — Entity-Relationship Model

**Insurance Policy and Claims Administration System**
Database: `ipacas_db` · Engine: InnoDB · Charset: `utf8mb4` / `utf8mb4_unicode_ci`
DDL source: [`schema.sql`](./schema.sql) · Seed data: [`sample-data.sql`](./sample-data.sql)

The model has exactly five entities. A **Customer** holds many **Policies**, each Policy is
written against one **Insurance Product**, each Policy can raise many **Claims**, and each
Claim can collect many **Claim Documents**. Every relationship is optional on the "many"
side (0..N), which is why deleting a parent that still has children is blocked by
`ON DELETE RESTRICT`.

---

## 1. ER Diagram

```mermaid
erDiagram
    CUSTOMERS ||--o{ POLICIES : "holds"
    INSURANCE_PRODUCTS ||--o{ POLICIES : "is used by"
    POLICIES ||--o{ CLAIMS : "covers"
    CLAIMS ||--o{ CLAIM_DOCUMENTS : "requires"

    CUSTOMERS {
        bigint  customer_id   PK "AUTO_INCREMENT"
        varchar customer_code UK "VARCHAR(30) NOT NULL"
        varchar full_name        "VARCHAR(120) NOT NULL"
        date    date_of_birth    "DATE NOT NULL"
        varchar phone            "VARCHAR(25) NOT NULL"
        varchar email         UK "VARCHAR(120) NOT NULL"
        varchar address          "VARCHAR(300) NOT NULL"
    }

    INSURANCE_PRODUCTS {
        bigint  product_id     PK "AUTO_INCREMENT"
        varchar product_code   UK "VARCHAR(30) NOT NULL"
        varchar product_name      "VARCHAR(120) NOT NULL"
        varchar insurance_type    "VARCHAR(50) NOT NULL"
        varchar description       "VARCHAR(500) NULL"
        decimal base_premium      "DECIMAL(12,2) NOT NULL, CHECK > 0"
        tinyint active            "TINYINT(1) NOT NULL DEFAULT 1"
    }

    POLICIES {
        bigint  policy_id      PK "AUTO_INCREMENT"
        varchar policy_number  UK "VARCHAR(40) NOT NULL"
        bigint  customer_id    FK "FK -> CUSTOMERS.customer_id"
        bigint  product_id     FK "FK -> INSURANCE_PRODUCTS.product_id"
        date    start_date        "DATE NOT NULL"
        date    end_date          "DATE NOT NULL, CHECK > start_date"
        decimal premium_amount    "DECIMAL(12,2) NOT NULL, CHECK > 0"
        decimal sum_insured       "DECIMAL(14,2) NOT NULL, CHECK > 0"
        varchar policy_status     "VARCHAR(30) NOT NULL, CHECK IN (5 values)"
    }

    CLAIMS {
        bigint  claim_id        PK "AUTO_INCREMENT"
        varchar claim_number    UK "VARCHAR(40) NOT NULL"
        bigint  policy_id       FK "FK -> POLICIES.policy_id"
        date    incident_date      "DATE NOT NULL"
        date    claim_date         "DATE NOT NULL, CHECK >= incident_date"
        decimal claimed_amount     "DECIMAL(14,2) NOT NULL, CHECK > 0"
        decimal approved_amount    "DECIMAL(14,2) NULL, CHECK >= 0"
        varchar claim_status       "VARCHAR(30) NOT NULL, CHECK IN (6 values)"
        varchar remarks            "VARCHAR(500) NULL"
    }

    CLAIM_DOCUMENTS {
        bigint  document_id         PK "AUTO_INCREMENT"
        bigint  claim_id            FK "FK -> CLAIMS.claim_id"
        varchar document_type          "VARCHAR(80) NOT NULL"
        varchar document_reference     "VARCHAR(100) NOT NULL"
        date    received_date          "DATE NULL"
        varchar verification_status    "VARCHAR(30) NOT NULL, CHECK IN (4 values)"
        varchar remarks                "VARCHAR(500) NULL"
    }
```

### Cardinality summary

| Relationship | Cardinality | Meaning |
|---|---|---|
| `CUSTOMERS` → `POLICIES` | `1 : 0..N` | A customer may hold zero or many policies; every policy belongs to exactly one customer. |
| `INSURANCE_PRODUCTS` → `POLICIES` | `1 : 0..N` | A product may be used by zero or many policies (e.g. the inactive `PROD-TRVL-01` has none); every policy references exactly one product. |
| `POLICIES` → `CLAIMS` | `1 : 0..N` | A policy may have no claims (e.g. `POL-2026-000102`) or many; every claim is tied to exactly one policy. |
| `CLAIMS` → `CLAIM_DOCUMENTS` | `1 : 0..N` | A claim may have no documents yet or many; every document belongs to exactly one claim. |

---

## 2. Data Dictionary

### 2.1 `customers`

| Column | Type | Null | Key | Constraints / Default |
|---|---|---|---|---|
| `customer_id` | `BIGINT` | No | PK | `AUTO_INCREMENT` |
| `customer_code` | `VARCHAR(30)` | No | UK | Unique business reference, e.g. `CUST-1001` |
| `full_name` | `VARCHAR(120)` | No | — | — |
| `date_of_birth` | `DATE` | No | — | — |
| `phone` | `VARCHAR(25)` | No | — | — |
| `email` | `VARCHAR(120)` | No | UK | Unique contact email |
| `address` | `VARCHAR(300)` | No | — | — |

### 2.2 `insurance_products`

| Column | Type | Null | Key | Constraints / Default |
|---|---|---|---|---|
| `product_id` | `BIGINT` | No | PK | `AUTO_INCREMENT` |
| `product_code` | `VARCHAR(30)` | No | UK | Unique business reference, e.g. `PROD-AUTO-01` |
| `product_name` | `VARCHAR(120)` | No | — | — |
| `insurance_type` | `VARCHAR(50)` | No | — | e.g. `AUTO`, `HEALTH`, `PROPERTY`, `LIFE`, `TRAVEL` |
| `description` | `VARCHAR(500)` | Yes | — | — |
| `base_premium` | `DECIMAL(12,2)` | No | — | `CHECK (base_premium > 0)` |
| `active` | `TINYINT(1)` | No | — | `DEFAULT 1`; `CHECK (active IN (0,1))` |

### 2.3 `policies`

| Column | Type | Null | Key | Constraints / Default |
|---|---|---|---|---|
| `policy_id` | `BIGINT` | No | PK | `AUTO_INCREMENT` |
| `policy_number` | `VARCHAR(40)` | No | UK | Unique policy reference, e.g. `POL-2026-000101` |
| `customer_id` | `BIGINT` | No | FK | → `customers.customer_id`, `ON DELETE RESTRICT ON UPDATE CASCADE` |
| `product_id` | `BIGINT` | No | FK | → `insurance_products.product_id`, `ON DELETE RESTRICT ON UPDATE CASCADE` |
| `start_date` | `DATE` | No | — | — |
| `end_date` | `DATE` | No | — | `CHECK (end_date > start_date)` |
| `premium_amount` | `DECIMAL(12,2)` | No | — | `CHECK (premium_amount > 0)` |
| `sum_insured` | `DECIMAL(14,2)` | No | — | `CHECK (sum_insured > 0)` |
| `policy_status` | `VARCHAR(30)` | No | IDX | `CHECK IN ('DRAFT','ACTIVE','EXPIRED','CANCELLED','RENEWED')` |

Indexes: `idx_policies_customer (customer_id)`, `idx_policies_product (product_id)`, `idx_policies_status (policy_status)`.

### 2.4 `claims`

| Column | Type | Null | Key | Constraints / Default |
|---|---|---|---|---|
| `claim_id` | `BIGINT` | No | PK | `AUTO_INCREMENT` |
| `claim_number` | `VARCHAR(40)` | No | UK | Unique claim reference, e.g. `CLM-2026-000201` |
| `policy_id` | `BIGINT` | No | FK | → `policies.policy_id`, `ON DELETE RESTRICT ON UPDATE CASCADE` |
| `incident_date` | `DATE` | No | — | — |
| `claim_date` | `DATE` | No | — | `CHECK (claim_date >= incident_date)` |
| `claimed_amount` | `DECIMAL(14,2)` | No | — | `CHECK (claimed_amount > 0)` |
| `approved_amount` | `DECIMAL(14,2)` | Yes | — | `CHECK (approved_amount IS NULL OR approved_amount >= 0)` |
| `claim_status` | `VARCHAR(30)` | No | IDX | `CHECK IN ('SUBMITTED','UNDER_REVIEW','PENDING_DOCUMENTS','APPROVED','REJECTED','CLOSED')` |
| `remarks` | `VARCHAR(500)` | Yes | — | Free-text adjuster notes |

Indexes: `idx_claims_policy (policy_id)`, `idx_claims_status (claim_status)`.

### 2.5 `claim_documents`

| Column | Type | Null | Key | Constraints / Default |
|---|---|---|---|---|
| `document_id` | `BIGINT` | No | PK | `AUTO_INCREMENT` |
| `claim_id` | `BIGINT` | No | FK | → `claims.claim_id`, `ON DELETE RESTRICT ON UPDATE CASCADE` |
| `document_type` | `VARCHAR(80)` | No | — | e.g. `Repair Estimate`, `Death Certificate` |
| `document_reference` | `VARCHAR(100)` | No | — | File/scan reference, e.g. `EST-2026-11-0091.pdf` |
| `received_date` | `DATE` | Yes | — | `NULL` until the document physically arrives |
| `verification_status` | `VARCHAR(30)` | No | IDX | `CHECK IN ('PENDING','RECEIVED','VERIFIED','REJECTED')` |
| `remarks` | `VARCHAR(500)` | Yes | — | Free-text review notes |

Indexes: `idx_claim_documents_claim (claim_id)`, `idx_claim_documents_status (verification_status)`.

---

## 3. Referential Integrity Rules

| Rule | Enforcement |
|---|---|
| Every policy must reference an existing customer and product. | `fk_policies_customer`, `fk_policies_product` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`). |
| Every claim must reference an existing policy. | `fk_claims_policy` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`). |
| Every claim document must reference an existing claim. | `fk_claim_documents_claim` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`). |
| A customer with policies cannot be deleted. | `ON DELETE RESTRICT` on `policies.customer_id`. |
| A product used by any policy cannot be deleted (it can be deactivated via `active = 0`). | `ON DELETE RESTRICT` on `policies.product_id`. |
| A policy with claims cannot be deleted. | `ON DELETE RESTRICT` on `claims.policy_id`. |
| A claim with documents cannot be deleted. | `ON DELETE RESTRICT` on `claim_documents.claim_id`. |
| Business codes and contact emails are unique. | `uk_policies_number`, `uk_claims_number`, `uk_customers_code`, `uk_customers_email`, `uk_insurance_products_code`. |
| Parent key updates cascade to children. | `ON UPDATE CASCADE` on all four foreign keys. |
| Re-initialization drops children first (`claim_documents` → `claims` → `policies` → `insurance_products` → `customers`). | `schema.sql` drop block. |

---

## 4. Business / Domain Rules

These are the domain invariants the schema and application rely on:

1. **Policy term** — `end_date > start_date` (DB `CHECK`). A policy's status is one of `DRAFT`, `ACTIVE`, `EXPIRED`, `CANCELLED`, `RENEWED`.
2. **Policy amounts** — `premium_amount > 0` and `sum_insured > 0` (DB `CHECK`).
3. **Claim timing** — `claim_date >= incident_date` (DB `CHECK`).
4. **Claim amounts** — `claimed_amount > 0`; `approved_amount` is `NULL` until a decision and, when present, `>= 0` (DB `CHECK`). A rejection may record `0.00`.
5. **Incident inside cover** — `incident_date` must fall within the claim's policy `[start_date, end_date]`. Enforced by the service layer and verified by query V7 in `sample-data.sql`.
6. **Claim not above cover** — `claimed_amount <= policy.sum_insured`. Enforced by the service layer and verified by query V7.
7. **Claim lifecycle** — `SUBMITTED` → `UNDER_REVIEW` / `PENDING_DOCUMENTS` → `APPROVED` / `REJECTED` → `CLOSED`.
8. **Document lifecycle** — `PENDING` → `RECEIVED` → `VERIFIED`, or `REJECTED`. `received_date` stays `NULL` while `PENDING`.
9. **Deactivation over deletion** — products are retired with `active = 0` rather than deleted, preserving historical policies. Travel product `PROD-TRVL-01` demonstrates this.
10. **Safe-delete demonstration** — `POL-2026-000102` is `ACTIVE` with zero claims, so policy deletion can be tested without FK violations; every other policy has at least one claim.
11. **Dashboard "Expiring Soon"** — active policies whose `end_date` falls within the next 30 days. `POL-2026-000101` uses `DATE_ADD(CURDATE(), INTERVAL 12 DAY)` so this card is always populated.
