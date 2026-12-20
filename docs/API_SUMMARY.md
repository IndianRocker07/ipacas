# IPACAS — REST API Summary

Base URL (local development): `http://localhost:8080/api`  
Content Type: `application/json`  
Character Encoding: `UTF-8`

---

## 1. Endpoint Reference Table

| Resource | Method | Endpoint | Query Parameters | Description | Success Code | Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Dashboard** | `GET` | `/api/dashboard/summary` | — | Aggregated counts, totals, status breakdowns, recent claims, pending documents, and expiring policies | `200 OK` | — |
| **Customers** | `GET` | `/api/customers` | `search` *(optional)* | List all customers or filter by name/code/email | `200 OK` | — |
| **Customers** | `GET` | `/api/customers/{id}` | — | Retrieve a single customer by `customerId` | `200 OK` | `404` |
| **Customers** | `POST` | `/api/customers` | — | Create a new customer | `201 Created` | `400`, `409` |
| **Customers** | `PUT` | `/api/customers/{id}` | — | Update an existing customer | `200 OK` | `400`, `404`, `409` |
| **Customers** | `DELETE` | `/api/customers/{id}` | — | Delete a customer (blocked if policies exist) | `204 No Content` | `404`, `409` |
| **Insurance Products** | `GET` | `/api/insurance-products` | `search`, `active`, `insuranceType` *(all optional)* | List/filter insurance products | `200 OK` | `400` |
| **Insurance Products** | `GET` | `/api/insurance-products/{id}` | — | Retrieve a single insurance product by `productId` | `200 OK` | `404` |
| **Insurance Products** | `POST` | `/api/insurance-products` | — | Create a new insurance product | `201 Created` | `400`, `409` |
| **Insurance Products** | `PUT` | `/api/insurance-products/{id}` | — | Update an existing insurance product | `200 OK` | `400`, `404`, `409` |
| **Insurance Products** | `PATCH` | `/api/insurance-products/{id}/status` | — | Toggle product active/inactive status (`ProductStatusRequest`) | `200 OK` | `400`, `404` |
| **Insurance Products** | `DELETE` | `/api/insurance-products/{id}` | — | Delete a product (blocked if policies exist) | `204 No Content` | `404`, `409` |
| **Policies** | `GET` | `/api/policies` | `search`, `status`, `customerId`, `productId` *(all optional)* | List/filter insurance policies | `200 OK` | `400` |
| **Policies** | `GET` | `/api/policies/{id}` | — | Retrieve a single policy by `policyId` | `200 OK` | `404` |
| **Policies** | `POST` | `/api/policies` | — | Issue a new insurance policy | `201 Created` | `400`, `404`, `409` |
| **Policies** | `PUT` | `/api/policies/{id}` | — | Update an existing policy | `200 OK` | `400`, `404`, `409` |
| **Policies** | `POST` | `/api/policies/{id}/renew` | — | Mark existing policy `RENEWED` and create a new `ACTIVE` policy (`PolicyRenewalRequest`) | `201 Created` | `400`, `404`, `409` |
| **Policies** | `DELETE` | `/api/policies/{id}` | — | Delete a policy (blocked if claims exist) | `204 No Content` | `404`, `409` |
| **Claims** | `GET` | `/api/claims` | `search`, `status`, `policyId` *(all optional)* | List/filter insurance claims | `200 OK` | `400` |
| **Claims** | `GET` | `/api/claims/{id}` | — | Retrieve a single claim by `claimId` | `200 OK` | `404` |
| **Claims** | `POST` | `/api/claims` | — | Submit a new claim against an eligible policy | `201 Created` | `400`, `404`, `409` |
| **Claims** | `PUT` | `/api/claims/{id}` | — | Update claim details or status | `200 OK` | `400`, `404`, `409` |
| **Claims** | `DELETE` | `/api/claims/{id}` | — | Delete a claim (blocked if claim documents exist) | `204 No Content` | `404`, `409` |
| **Claim Documents** | `GET` | `/api/claim-documents` | `search`, `claimId`, `verificationStatus` *(all optional)* | List/filter claim documents (`PENDING`, `RECEIVED`, `VERIFIED`, `REJECTED`) | `200 OK` | `400` |
| **Claim Documents** | `GET` | `/api/claim-documents/{id}` | — | Retrieve a single claim document by `documentId` | `200 OK` | `404` |
| **Claim Documents** | `POST` | `/api/claim-documents` | — | Record a new supporting document for a claim | `201 Created` | `400`, `404`, `409` |
| **Claim Documents** | `PUT` | `/api/claim-documents/{id}` | — | Update document metadata or verification status | `200 OK` | `400`, `404` |
| **Claim Documents** | `DELETE` | `/api/claim-documents/{id}` | — | Delete a claim document record | `204 No Content` | `404` |

---

## 2. Standard HTTP Status Codes

| Status Code | Meaning | When Returned |
| :--- | :--- | :--- |
| `200 OK` | Request succeeded | `GET`, `PUT`, and `PATCH /api/insurance-products/{id}/status` |
| `201 Created` | Resource created | `POST` on all resources and `POST /api/policies/{id}/renew` |
| `204 No Content` | Resource deleted | Successful `DELETE` operations |
| `400 Bad Request` | Validation or business rule failure | Bean validation errors, incident date outside policy validity, claimed/approved amount violations, inactive product on policy creation, invalid renewal or status rules |
| `404 Not Found` | Resource missing | Requested ID or referenced foreign key (`customerId`, `productId`, `policyId`, `claimId`) does not exist |
| `409 Conflict` | Uniqueness or referential integrity violation | Duplicate unique codes/emails/numbers, or deleting a parent record with dependent child records |

---

## 3. Standard Error Response Format (`ApiError`)

Defined in `backend/src/main/java/com/ipacas/dto/ApiError.java`:

```json
{
  "timestamp": "2026-12-20T15:30:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed for request body",
  "path": "/api/customers",
  "fieldErrors": {
    "customerCode": "Customer code is required",
    "fullName": "Full name is required",
    "dateOfBirth": "Date of birth must be in the past",
    "phone": "Phone number format is invalid",
    "email": "Email must be a valid email address",
    "address": "Address is required"
  }
}
```

Example conflict error (`409 Conflict`):

```json
{
  "timestamp": "2026-12-20T15:32:10Z",
  "status": 409,
  "error": "Conflict",
  "message": "Cannot delete policy with existing claims. Change policy status to CANCELLED to retain history.",
  "path": "/api/policies/1",
  "fieldErrors": null
}
```

---

## 4. Sample Request & Response Payloads

### 4.1 Dashboard Summary — `GET /api/dashboard/summary`

**Response (`200 OK`, `DashboardSummaryDto`)**
```json
{
  "totalCustomers": 6,
  "totalProducts": 5,
  "activeProducts": 4,
  "totalPolicies": 7,
  "activePolicies": 3,
  "expiringSoonPolicies": 1,
  "totalClaims": 6,
  "openClaims": 3,
  "totalClaimedAmount": 200000.00,
  "totalApprovedAmount": 156820.00,
  "pendingDocumentsCount": 2,
  "policiesByStatus": {
    "DRAFT": 0,
    "ACTIVE": 3,
    "EXPIRED": 1,
    "CANCELLED": 1,
    "RENEWED": 2
  },
  "claimsByStatus": {
    "SUBMITTED": 1,
    "UNDER_REVIEW": 1,
    "PENDING_DOCUMENTS": 1,
    "APPROVED": 1,
    "REJECTED": 1,
    "CLOSED": 1
  },
  "documentsByStatus": {
    "PENDING": 2,
    "RECEIVED": 3,
    "VERIFIED": 4,
    "REJECTED": 1
  },
  "recentClaims": [],
  "pendingDocuments": [],
  "expiringPolicies": []
}
```

---

### 4.2 Customers — `/api/customers`

**Request Body (`POST` / `PUT`, `CustomerDto`)**
```json
{
  "customerCode": "CUST-PM-001",
  "fullName": "Rohan Kulkarni",
  "dateOfBirth": "1991-06-18",
  "phone": "+1-206-555-0199",
  "email": "rohan.kulkarni.pm@example.com",
  "address": "421 Pine Street, Suite 300, Seattle, WA 98101, USA"
}
```

**Response (`201 Created` / `200 OK`)**
```json
{
  "customerId": 7,
  "customerCode": "CUST-PM-001",
  "fullName": "Rohan Kulkarni",
  "dateOfBirth": "1991-06-18",
  "phone": "+1-206-555-0199",
  "email": "rohan.kulkarni.pm@example.com",
  "address": "421 Pine Street, Suite 300, Seattle, WA 98101, USA",
  "policyCount": 0
}
```

---

### 4.3 Insurance Products — `/api/insurance-products`

**Request Body (`POST` / `PUT`, `InsuranceProductDto`)**
```json
{
  "productCode": "PROD-PM-001",
  "productName": "Comprehensive Health Shield Plus",
  "insuranceType": "HEALTH",
  "description": "Individual and family health plan covering hospitalisation, day-care procedures, and diagnostics.",
  "basePremium": 1450.00,
  "active": true
}
```

**Status Toggle Request Body (`PATCH /api/insurance-products/{id}/status`, `ProductStatusRequest`)**
```json
{
  "active": false
}
```

**Response (`201 Created` / `200 OK`)**
```json
{
  "productId": 6,
  "productCode": "PROD-PM-001",
  "productName": "Comprehensive Health Shield Plus",
  "insuranceType": "HEALTH",
  "description": "Individual and family health plan covering hospitalisation, day-care procedures, and diagnostics.",
  "basePremium": 1450.00,
  "active": true,
  "policyCount": 0
}
```

---

### 4.4 Policies — `/api/policies`

**Request Body (`POST` / `PUT`, `PolicyDto`)**
```json
{
  "policyNumber": "POL-PM-2026-001",
  "customerId": 1,
  "productId": 1,
  "startDate": "2026-06-01",
  "endDate": "2027-05-31",
  "premiumAmount": 780.00,
  "sumInsured": 60000.00,
  "policyStatus": "ACTIVE"
}
```

**Renewal Request Body (`POST /api/policies/{id}/renew`, `PolicyRenewalRequest`)**
```json
{
  "newPolicyNumber": "POL-PM-2027-001-R1",
  "startDate": "2027-06-01",
  "endDate": "2028-05-31",
  "premiumAmount": 890.00,
  "sumInsured": 80000.00
}
```

**Response (`201 Created` / `200 OK`)**
```json
{
  "policyId": 8,
  "policyNumber": "POL-PM-2026-001",
  "customerId": 1,
  "customerName": "Amara Okafor",
  "customerCode": "CUST-1001",
  "productId": 1,
  "productName": "Comprehensive Auto Shield",
  "productCode": "PROD-AUTO-01",
  "insuranceType": "AUTO",
  "startDate": "2026-06-01",
  "endDate": "2027-05-31",
  "premiumAmount": 780.00,
  "sumInsured": 60000.00,
  "policyStatus": "ACTIVE",
  "claimCount": 0
}
```

---

### 4.5 Claims — `/api/claims`

**Request Body (`POST` / `PUT`, `ClaimDto`)**
```json
{
  "claimNumber": "CLM-PM-2026-001",
  "policyId": 3,
  "incidentDate": "2026-04-10",
  "claimDate": "2026-04-12",
  "claimedAmount": 18500.00,
  "approvedAmount": null,
  "claimStatus": "SUBMITTED",
  "remarks": "Hospitalisation claim for minor orthopedic surgery."
}
```

**Response (`201 Created` / `200 OK`)**
```json
{
  "claimId": 7,
  "claimNumber": "CLM-PM-2026-001",
  "policyId": 3,
  "policyNumber": "POL-2026-000103",
  "customerName": "Daniel Whitmore",
  "policyStartDate": "2026-02-01",
  "policyEndDate": "2027-01-31",
  "sumInsured": 250000.00,
  "incidentDate": "2026-04-10",
  "claimDate": "2026-04-12",
  "claimedAmount": 18500.00,
  "approvedAmount": null,
  "claimStatus": "SUBMITTED",
  "remarks": "Hospitalisation claim for minor orthopedic surgery.",
  "documentCount": 0,
  "pendingDocumentCount": 0
}
```

---

### 4.6 Claim Documents — `/api/claim-documents`

**Request Body (`POST` / `PUT`, `ClaimDocumentDto`)**
```json
{
  "claimId": 1,
  "documentType": "Hospital Invoice",
  "documentReference": "DOC-PM-2026-001.pdf",
  "receivedDate": "2026-11-20",
  "verificationStatus": "PENDING",
  "remarks": "Itemised final hospital invoice submitted for verification."
}
```

**Response (`201 Created` / `200 OK`)**
```json
{
  "documentId": 11,
  "claimId": 1,
  "claimNumber": "CLM-2026-000201",
  "policyNumber": "POL-2026-000101",
  "documentType": "Hospital Invoice",
  "documentReference": "DOC-PM-2026-001.pdf",
  "receivedDate": "2026-11-20",
  "verificationStatus": "PENDING",
  "remarks": "Itemised final hospital invoice submitted for verification."
}
```

---

## 5. Validation, Status Values & Deletion-Prevention Rules

### 5.1 Field & Business Validation Rules
- **Customers (`CustomerDto`)**
  - `customerCode`: Required, max 30 chars, unique (`409 Conflict` on duplicate).
  - `fullName`: Required, max 120 chars.
  - `dateOfBirth`: Required, must be in the past (`@Past`).
  - `phone`: Required, max 25 chars, matches `^[+0-9\-() ]{7,25}$`.
  - `email`: Required, valid email, max 120 chars, unique (`409 Conflict` on duplicate).
  - `address`: Required, max 300 chars.
- **Insurance Products (`InsuranceProductDto`)**
  - `productCode`: Required, max 30 chars, unique (`409 Conflict` on duplicate).
  - `productName`: Required, max 120 chars.
  - `insuranceType`: Required, max 50 chars (e.g., `AUTO`, `HEALTH`, `PROPERTY`, `LIFE`, `TRAVEL`).
  - `description`: Optional, max 500 chars.
  - `basePremium`: Required, `>= 0.01`.
- **Policies (`PolicyDto` & `PolicyRenewalRequest`)**
  - `policyNumber` / `newPolicyNumber`: Required, max 40 chars, unique (`409 Conflict` on duplicate).
  - `customerId` and `productId`: Required, must reference existing records (`404 Not Found` otherwise).
  - New policies **cannot** be issued for an inactive insurance product (`400 Bad Request`).
  - `endDate` must be strictly after `startDate` (`400 Bad Request`).
  - `premiumAmount` and `sumInsured`: Required, `>= 0.01`, and `sumInsured >= premiumAmount` (`400 Bad Request`).
  - Updating a policy's dates **cannot** exclude any existing claim's `incidentDate` (`400 Bad Request`).
  - Renewing a `CANCELLED` policy is rejected (`400 Bad Request`); renewal `startDate` cannot precede the existing policy's `startDate`. On success, the existing policy is updated to `RENEWED` and a new `ACTIVE` policy is created (`201 Created`).
- **Claims (`ClaimDto`)**
  - `claimNumber`: Required, max 40 chars, unique (`409 Conflict` on duplicate).
  - `policyId`: Required, must reference an existing policy.
  - On creation, claims **cannot** be registered against `DRAFT` or `CANCELLED` policies (`400 Bad Request`).
  - `incidentDate`: Must fall within the policy's validity period (`startDate <= incidentDate <= endDate`).
  - `claimDate`: Cannot be earlier than `incidentDate`.
  - `claimedAmount`: Required, `>= 0.01`, and must not exceed `policy.sumInsured`.
  - `approvedAmount`: Optional (`>= 0.00`); when provided, must be between `0` and `claimedAmount`. Required when `claimStatus` is `APPROVED`.
  - `remarks`: Optional, max 500 chars.
- **Claim Documents (`ClaimDocumentDto`)**
  - `claimId`: Required, must reference an existing claim.
  - `documentType`: Required, max 80 chars.
  - `documentReference`: Required, max 100 chars.
  - `receivedDate`: Optional date.
  - `remarks`: Optional, max 500 chars.

### 5.2 Enum Values
- **`PolicyStatus`**: `DRAFT`, `ACTIVE`, `EXPIRED`, `CANCELLED`, `RENEWED`
- **`ClaimStatus`**: `SUBMITTED`, `UNDER_REVIEW`, `PENDING_DOCUMENTS`, `APPROVED`, `REJECTED`, `CLOSED`
- **`VerificationStatus`**: `PENDING`, `RECEIVED`, `VERIFIED`, `REJECTED`

### 5.3 Referential Integrity & Deletion Prevention (`409 Conflict`)
Aligned with `ON DELETE RESTRICT` foreign keys in MySQL 8:
- **Customer**: Cannot be deleted if any `policies` reference `customer_id`.
- **Insurance Product**: Cannot be deleted if any `policies` reference `product_id` (deactivate via `PATCH /api/insurance-products/{id}/status` instead).
- **Policy**: Cannot be deleted if any `claims` reference `policy_id` (change `policyStatus` to `CANCELLED` to retain history).
- **Claim**: Cannot be deleted if any `claim_documents` reference `claim_id` (remove documents first or update `claimStatus` to `CLOSED`/`REJECTED`).
- **Claim Document**: Leaf entity; can be deleted directly (`204 No Content`).

---

## 6. Postman Testing
Import [`postman/ipacas-postman-collection.json`](../postman/ipacas-postman-collection.json) into Postman to run all positive CRUD flows and negative/business-rule verification checks (`400 Bad Request` and `409 Conflict`) with built-in `pm.test(...)` assertions.
