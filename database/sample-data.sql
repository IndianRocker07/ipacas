-- ============================================================================
-- IPACAS — Insurance Policy and Claims Administration System
-- Sample / seed data (100% synthetic — no real personal data)
--
-- Run AFTER database/schema.sql:
--   mysql -u root -p < database/schema.sql
--   mysql -u root -p < database/sample-data.sql
--
-- Contents
--   * 6 customers        (CUST-1001 .. CUST-1006)
--   * 5 products         (4 active, 1 inactive: PROD-TRVL-01)
--   * 7 policies         (3 ACTIVE, 2 RENEWED, 1 EXPIRED, 1 CANCELLED)
--                        - POL-2026-000101 expires within 12 days of today
--                          so the "Expiring Soon" dashboard card lights up
--                        - POL-2026-000102 is ACTIVE with NO claims, so the
--                          delete-without-children scenario can be tested
--   * 6 claims           (one per status; every incident_date falls inside its
--                        policy term, claim_date >= incident_date and
--                        claimed_amount <= sum_insured)
--   * 10 claim documents (PENDING / RECEIVED / VERIFIED / REJECTED)
--
-- The script is re-runnable: it clears the five tables in FK-safe order first.
-- WARNING: do not run against a database holding data you want to keep.
-- ============================================================================

USE ipacas_db;

SET NAMES utf8mb4;

-- ----------------------------------------------------------------------------
-- Repeatable seed: clear child tables first, then reset AUTO_INCREMENTs so
-- the IDs referenced by the INSERT statements below are deterministic.
-- ----------------------------------------------------------------------------
DELETE FROM claim_documents;
DELETE FROM claims;
DELETE FROM policies;
DELETE FROM insurance_products;
DELETE FROM customers;

ALTER TABLE claim_documents    AUTO_INCREMENT = 1;
ALTER TABLE claims             AUTO_INCREMENT = 1;
ALTER TABLE policies           AUTO_INCREMENT = 1;
ALTER TABLE insurance_products AUTO_INCREMENT = 1;
ALTER TABLE customers          AUTO_INCREMENT = 1;

-- ----------------------------------------------------------------------------
-- 1. customers (customer_id 1..6)
-- ----------------------------------------------------------------------------
INSERT INTO customers
  (customer_code, full_name, date_of_birth, phone, email, address)
VALUES
  ('CUST-1001', 'Amara Okafor',       '1988-04-12', '+1-415-555-0142', 'amara.okafor@example.com',
   '2148 Cedar Grove Ave, San Jose, CA 95125, USA'),
  ('CUST-1002', 'Daniel Whitmore',    '1979-11-03', '+1-312-555-0198', 'daniel.whitmore@example.com',
   '88 Lakeshore Drive, Apt 12B, Chicago, IL 60611, USA'),
  ('CUST-1003', 'Priya Raghavan',     '1992-07-25', '+1-206-555-0176', 'priya.raghavan@example.com',
   '4102 Rainier View Ct, Seattle, WA 98118, USA'),
  ('CUST-1004', 'Marcus Lindqvist',   '1965-02-18', '+1-617-555-0133', 'marcus.lindqvist@example.com',
   '27 Beacon Hill Terrace, Boston, MA 02108, USA'),
  ('CUST-1005', 'Sofia Delgado',      '1996-09-09', '+1-305-555-0121', 'sofia.delgado@example.com',
   '1600 Coral Way, Unit 705, Miami, FL 33145, USA'),
  ('CUST-1006', 'Hiroshi Nakamura',   '1983-06-30', '+1-808-555-0164', 'hiroshi.nakamura@example.com',
   '92 Kailua Ridge Rd, Honolulu, HI 96825, USA');

-- ----------------------------------------------------------------------------
-- 2. insurance_products (product_id 1..5)
--    PROD-TRVL-01 is intentionally inactive (active = 0) to demonstrate
--    product deactivation in the catalogue UI.
-- ----------------------------------------------------------------------------
INSERT INTO insurance_products
  (product_code, product_name, insurance_type, description, base_premium, active)
VALUES
  ('PROD-AUTO-01', 'Comprehensive Auto Shield', 'AUTO',
   'Private passenger vehicle cover: collision, theft, third-party liability and roadside assistance.',
   720.00, 1),
  ('PROD-HLTH-01', 'Family Health Plus', 'HEALTH',
   'Individual and family medical plan covering hospitalisation, outpatient care, diagnostics and prescription drugs.',
   1450.00, 1),
  ('PROD-HOME-01', 'Homeowner Protection Plan', 'PROPERTY',
   'Buildings and contents cover for owner-occupied homes against fire, storm, theft and accidental damage.',
   980.00, 1),
  ('PROD-LIFE-01', 'Term Life Secure 20', 'LIFE',
   '20-year level term life insurance with a guaranteed death benefit and optional critical illness rider.',
   540.00, 1),
  ('PROD-TRVL-01', 'Global Travel Guard', 'TRAVEL',
   'Single-trip international travel cover for medical emergencies, trip cancellation and lost baggage. Withdrawn from sale pending repricing.',
   210.00, 0);

-- ----------------------------------------------------------------------------
-- 3. policies (policy_id 1..7)
--    Dates are anchored to 2026-12-20 for the fixed-term records; policy 1's
--    end_date uses CURDATE() + 12 days so it is always "expiring soon".
-- ----------------------------------------------------------------------------
INSERT INTO policies
  (policy_number, customer_id, product_id, start_date, end_date,
   premium_amount, sum_insured, policy_status)
VALUES
  -- ACTIVE, annual auto policy expiring in 12 days (dashboard "Expiring Soon")
  ('POL-2026-000101', 1, 1,
   DATE_SUB(CURDATE(), INTERVAL 353 DAY), DATE_ADD(CURDATE(), INTERVAL 12 DAY),
   745.50, 50000.00, 'ACTIVE'),
  -- ACTIVE, current homeowner policy, deliberately has NO claims
  ('POL-2026-000102', 3, 3, '2026-03-15', '2027-03-14',
   1020.00, 350000.00, 'ACTIVE'),
  -- ACTIVE, family health policy with a claim under review
  ('POL-2026-000103', 2, 2, '2026-02-01', '2027-01-31',
   1580.00, 250000.00, 'ACTIVE'),
  -- RENEWED, previous-year auto policy (renewed into POL-2026-000101)
  ('POL-2025-000104', 1, 1, '2025-01-01', '2026-01-01',
   710.00, 45000.00, 'RENEWED'),
  -- EXPIRED, term life policy; death benefit claim closed during the term
  ('POL-2024-000105', 4, 4, '2024-05-10', '2025-05-09',
   560.00, 500000.00, 'EXPIRED'),
  -- CANCELLED by policyholder mid-term; claim filed before cancellation
  ('POL-2026-000106', 5, 2, '2026-04-01', '2027-03-31',
   1495.00, 200000.00, 'CANCELLED'),
  -- RENEWED, prior-year homeowner policy with a rejected claim
  ('POL-2025-000107', 6, 3, '2025-09-01', '2026-08-31',
   995.00, 400000.00, 'RENEWED');

-- ----------------------------------------------------------------------------
-- 4. claims (claim_id 1..6) — exactly one claim per status value
--    Every claim satisfies:
--      policy.start_date <= incident_date <= policy.end_date
--      claim_date >= incident_date
--      claimed_amount <= policy.sum_insured
-- ----------------------------------------------------------------------------
INSERT INTO claims
  (claim_number, policy_id, incident_date, claim_date,
   claimed_amount, approved_amount, claim_status, remarks)
VALUES
  -- APPROVED: single-vehicle collision, repair estimate partially approved
  ('CLM-2026-000201', 1,
   DATE_SUB(CURDATE(), INTERVAL 35 DAY),
   DATE_SUB(CURDATE(), INTERVAL 30 DAY),
   8250.00, 6820.00, 'APPROVED',
   'Front-end collision with a highway barrier during heavy rain. Assessor approved repairs net of policy excess and betterment on tyres.'),
  -- UNDER_REVIEW: planned hospitalisation, awaiting medical adjudication
  ('CLM-2026-000202', 3,
   '2026-10-02', '2026-10-05',
   12400.00, NULL, 'UNDER_REVIEW',
   'Three-night inpatient admission for laparoscopic surgery. Discharge summary received; itemised hospital invoice still outstanding.'),
  -- PENDING_DOCUMENTS: outpatient diagnostics, lab results not yet supplied
  ('CLM-2026-000203', 6,
   '2026-05-20', '2026-05-28',
   3150.00, NULL, 'PENDING_DOCUMENTS',
   'Outpatient cardiology consultation and stress test. Laboratory test results requested from provider on 2026-06-03. Policy cancelled effective 2026-07-31; claim remains valid for a pre-cancellation incident.'),
  -- CLOSED: term life death benefit paid in full and file closed
  ('CLM-2025-000204', 5,
   '2025-03-02', '2025-03-10',
   150000.00, 150000.00, 'CLOSED',
   'Death benefit claim under Term Life Secure 20. Death certificate verified, nominated beneficiary confirmed, settlement of 150,000.00 paid and file closed.'),
  -- REJECTED: kitchen fire claim declined — damage pre-dated the policy
  ('CLM-2026-000205', 7,
   '2026-06-14', '2026-06-19',
   22000.00, 0.00, 'REJECTED',
   'Kitchen fire damage. Fire investigator found faulty wiring that pre-dated inception and was not disclosed at underwriting; claim declined.'),
  -- SUBMITTED: minor parking-lot scrape on prior-year auto policy
  ('CLM-2025-000206', 4,
   '2025-11-18', '2025-11-22',
   4200.00, NULL, 'SUBMITTED',
   'Rear bumper and tail-light damage while parked. Photos uploaded; awaiting first-line review. Policy has since been renewed as POL-2026-000101.');

-- ----------------------------------------------------------------------------
-- 5. claim_documents (document_id 1..10)
--    PENDING = 2, RECEIVED = 3, VERIFIED = 4, REJECTED = 1
-- ----------------------------------------------------------------------------
INSERT INTO claim_documents
  (claim_id, document_type, document_reference, received_date,
   verification_status, remarks)
VALUES
  -- Claim 1 (APPROVED) — two verified documents
  (1, 'Repair Estimate', 'EST-2026-11-0091.pdf',
   DATE_SUB(CURDATE(), INTERVAL 29 DAY), 'VERIFIED',
   'Itemised body-shop estimate matching the assessor report.'),
  (1, 'Police Incident Report', 'PIR-2026-11-4471.pdf',
   DATE_SUB(CURDATE(), INTERVAL 28 DAY), 'VERIFIED',
   'Single-vehicle collision report, no third party involved.'),

  -- Claim 2 (UNDER_REVIEW) — one received, one pending
  (2, 'Hospital Discharge Summary', 'HDS-2026-10-008812.pdf', '2026-10-06', 'RECEIVED',
   'Received from provider; content check in progress.'),
  (2, 'Itemised Hospital Invoice', 'INV-2026-10-77120.pdf', NULL, 'PENDING',
   'Requested from billing department on 2026-10-07; not yet received.'),

  -- Claim 3 (PENDING_DOCUMENTS) — one received, one pending
  (3, 'Medical Examination Report', 'MER-2026-05-3320.pdf', '2026-06-02', 'RECEIVED',
   'Cardiology consultation notes received; pending clinical review.'),
  (3, 'Laboratory Test Results', 'LAB-2026-05-8841.pdf', NULL, 'PENDING',
   'Outstanding from laboratory since 2026-06-03; claim cannot progress until supplied.'),

  -- Claim 4 (CLOSED) — single verified document
  (4, 'Death Certificate', 'DC-2025-03-1187.pdf', '2025-03-12', 'VERIFIED',
   'Certified copy checked against beneficiary nomination on file.'),

  -- Claim 5 (REJECTED) — one verified, one rejected
  (5, 'Fire Investigation Report', 'FIR-2026-06-2210.pdf', '2026-06-24', 'VERIFIED',
   'Official report confirms pre-existing wiring fault as the cause.'),
  (5, 'Contractor Repair Quote', 'QUO-2026-06-5518.pdf', '2026-06-26', 'REJECTED',
   'Quote rejected: line items duplicated and totals did not reconcile.'),

  -- Claim 6 (SUBMITTED) — single received document
  (6, 'Vehicle Damage Photographs', 'PHO-2025-11-6620.zip', '2025-11-23', 'RECEIVED',
   'Six photographs of rear bumper and tail-light damage; not yet verified.');

-- ============================================================================
-- VERIFICATION QUERIES (commented out — uncomment and run individually)
-- ============================================================================

-- V1. Policy book: policies joined to customer and product (FK evidence).
-- SELECT p.policy_number, c.customer_code, c.full_name,
--        pr.product_code, pr.product_name, p.start_date, p.end_date,
--        p.premium_amount, p.sum_insured, p.policy_status
-- FROM policies p
-- JOIN customers c            ON c.customer_id = p.customer_id
-- JOIN insurance_products pr  ON pr.product_id = p.product_id
-- ORDER BY p.policy_number;

-- V2. Claims joined to policy and customer (FK evidence across two hops).
-- SELECT cl.claim_number, cl.claim_status, cl.incident_date, cl.claim_date,
--        cl.claimed_amount, cl.approved_amount,
--        p.policy_number, p.policy_status, p.sum_insured,
--        c.customer_code, c.full_name
-- FROM claims cl
-- JOIN policies p   ON p.policy_id = cl.policy_id
-- JOIN customers c  ON c.customer_id = p.customer_id
-- ORDER BY cl.claim_number;

-- V3. Claim documents joined to claims with verification breakdown
--     (pending-document checklist / dashboard grouping).
-- SELECT cl.claim_number, cl.claim_status,
--        d.document_type, d.document_reference, d.received_date,
--        d.verification_status
-- FROM claim_documents d
-- JOIN claims cl ON cl.claim_id = d.claim_id
-- ORDER BY cl.claim_number, d.document_id;
--
-- SELECT d.verification_status, COUNT(*) AS document_count
-- FROM claim_documents d
-- GROUP BY d.verification_status
-- ORDER BY FIELD(d.verification_status, 'PENDING','RECEIVED','VERIFIED','REJECTED');

-- V4. Dashboard: policies expiring within the next 30 days.
-- SELECT p.policy_number, c.full_name, p.end_date,
--        DATEDIFF(p.end_date, CURDATE()) AS days_to_expiry
-- FROM policies p
-- JOIN customers c ON c.customer_id = p.customer_id
-- WHERE p.policy_status = 'ACTIVE'
--   AND p.end_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
-- ORDER BY p.end_date;

-- V5. Dashboard: claim counts by status and policy counts by status.
-- SELECT claim_status, COUNT(*) AS claim_count
-- FROM claims
-- GROUP BY claim_status
-- ORDER BY FIELD(claim_status, 'SUBMITTED','UNDER_REVIEW','PENDING_DOCUMENTS','APPROVED','REJECTED','CLOSED');
--
-- SELECT policy_status, COUNT(*) AS policy_count
-- FROM policies
-- GROUP BY policy_status
-- ORDER BY FIELD(policy_status, 'DRAFT','ACTIVE','EXPIRED','CANCELLED','RENEWED');

-- V6. Referential integrity: orphan checks (all four queries must return 0).
-- SELECT COUNT(*) AS policies_without_customer
-- FROM policies p LEFT JOIN customers c ON c.customer_id = p.customer_id
-- WHERE c.customer_id IS NULL;
--
-- SELECT COUNT(*) AS policies_without_product
-- FROM policies p LEFT JOIN insurance_products pr ON pr.product_id = p.product_id
-- WHERE pr.product_id IS NULL;
--
-- SELECT COUNT(*) AS claims_without_policy
-- FROM claims cl LEFT JOIN policies p ON p.policy_id = cl.policy_id
-- WHERE p.policy_id IS NULL;
--
-- SELECT COUNT(*) AS documents_without_claim
-- FROM claim_documents d LEFT JOIN claims cl ON cl.claim_id = d.claim_id
-- WHERE cl.claim_id IS NULL;

-- V7. Business-rule checks (both queries must return 0 rows).
-- SELECT cl.claim_number, cl.incident_date, p.start_date, p.end_date
-- FROM claims cl JOIN policies p ON p.policy_id = cl.policy_id
-- WHERE cl.incident_date NOT BETWEEN p.start_date AND p.end_date;
--
-- SELECT cl.claim_number, cl.claimed_amount, p.sum_insured
-- FROM claims cl JOIN policies p ON p.policy_id = cl.policy_id
-- WHERE cl.claimed_amount > p.sum_insured;

-- V8. FK constraint evidence from the data dictionary.
-- SELECT constraint_name, table_name, column_name,
--        referenced_table_name, referenced_column_name
-- FROM information_schema.key_column_usage
-- WHERE table_schema = 'ipacas_db'
--   AND referenced_table_name IS NOT NULL
-- ORDER BY table_name, constraint_name;

-- V9. ACTIVE policy with no claims (safe-delete demonstration target).
-- SELECT p.policy_number, p.policy_status, COUNT(cl.claim_id) AS claim_count
-- FROM policies p
-- LEFT JOIN claims cl ON cl.policy_id = p.policy_id
-- WHERE p.policy_status = 'ACTIVE'
-- GROUP BY p.policy_id, p.policy_number, p.policy_status
-- HAVING COUNT(cl.claim_id) = 0;
