-- ============================================================================
-- IPACAS — Insurance Policy and Claims Administration System
-- Database schema (MySQL 8.0.16+; InnoDB; utf8mb4)
--
-- This script is idempotent: it creates the database if needed and rebuilds
-- all tables from scratch. It is the single source of truth for the DDL and
-- maps 1-to-1 onto the Spring Boot JPA entities:
--   Customer, InsuranceProduct, Policy, Claim, ClaimDocument
--
-- NOTE: CHECK constraints are enforced by MySQL 8.0.16 and later.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS ipacas_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ipacas_db;

-- ----------------------------------------------------------------------------
-- Re-initialization
-- Drop child tables first, in reverse FK dependency order, so no foreign key
-- blocks the drop. FOREIGN_KEY_CHECKS is disabled as an extra safety net for
-- partially created schemas.
-- ----------------------------------------------------------------------------
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS claim_documents;
DROP TABLE IF EXISTS claims;
DROP TABLE IF EXISTS policies;
DROP TABLE IF EXISTS insurance_products;
DROP TABLE IF EXISTS customers;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. customers
-- The policyholder. Customers are never deleted while they still hold
-- policies (ON DELETE RESTRICT).
-- ----------------------------------------------------------------------------
CREATE TABLE customers (
  customer_id   BIGINT       NOT NULL AUTO_INCREMENT,
  customer_code VARCHAR(30)  NOT NULL,
  full_name     VARCHAR(120) NOT NULL,
  date_of_birth DATE         NOT NULL,
  phone         VARCHAR(25)  NOT NULL,
  email         VARCHAR(120) NOT NULL,
  address       VARCHAR(300) NOT NULL,
  PRIMARY KEY (customer_id),
  UNIQUE KEY uk_customers_code (customer_code),
  UNIQUE KEY uk_customers_email (email)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. insurance_products
-- Catalogue of sellable products. `active` flags whether the product can be
-- sold; existing policies may still reference an inactive product.
-- ----------------------------------------------------------------------------
CREATE TABLE insurance_products (
  product_id      BIGINT        NOT NULL AUTO_INCREMENT,
  product_code    VARCHAR(30)   NOT NULL,
  product_name    VARCHAR(120)  NOT NULL,
  insurance_type  VARCHAR(50)   NOT NULL,
  description     VARCHAR(500)  NULL,
  base_premium    DECIMAL(12,2) NOT NULL,
  active          TINYINT(1)    NOT NULL DEFAULT 1,
  PRIMARY KEY (product_id),
  UNIQUE KEY uk_insurance_products_code (product_code),
  CONSTRAINT chk_products_base_premium CHECK (base_premium > 0),
  CONSTRAINT chk_products_active       CHECK (active IN (0, 1))
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. policies
-- A contract between one customer and one insurance product. A customer may
-- hold many policies; a product may be used by many policies.
-- ----------------------------------------------------------------------------
CREATE TABLE policies (
  policy_id      BIGINT        NOT NULL AUTO_INCREMENT,
  policy_number  VARCHAR(40)   NOT NULL,
  customer_id    BIGINT        NOT NULL,
  product_id     BIGINT        NOT NULL,
  start_date     DATE          NOT NULL,
  end_date       DATE          NOT NULL,
  premium_amount DECIMAL(12,2) NOT NULL,
  sum_insured    DECIMAL(14,2) NOT NULL,
  policy_status  VARCHAR(30)   NOT NULL,
  PRIMARY KEY (policy_id),
  UNIQUE KEY uk_policies_number (policy_number),
  KEY idx_policies_customer (customer_id),
  KEY idx_policies_product (product_id),
  KEY idx_policies_status (policy_status),
  CONSTRAINT fk_policies_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_policies_product
    FOREIGN KEY (product_id) REFERENCES insurance_products (product_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_policies_dates       CHECK (end_date > start_date),
  CONSTRAINT chk_policies_premium     CHECK (premium_amount > 0),
  CONSTRAINT chk_policies_sum_insured CHECK (sum_insured > 0),
  CONSTRAINT chk_policies_status      CHECK (policy_status IN
    ('DRAFT', 'ACTIVE', 'EXPIRED', 'CANCELLED', 'RENEWED'))
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. claims
-- A claim is always raised against exactly one policy. A policy may have zero
-- or many claims. approved_amount stays NULL until a decision is recorded.
-- ----------------------------------------------------------------------------
CREATE TABLE claims (
  claim_id        BIGINT        NOT NULL AUTO_INCREMENT,
  claim_number    VARCHAR(40)   NOT NULL,
  policy_id       BIGINT        NOT NULL,
  incident_date   DATE          NOT NULL,
  claim_date      DATE          NOT NULL,
  claimed_amount  DECIMAL(14,2) NOT NULL,
  approved_amount DECIMAL(14,2) NULL,
  claim_status    VARCHAR(30)   NOT NULL,
  remarks         VARCHAR(500)  NULL,
  PRIMARY KEY (claim_id),
  UNIQUE KEY uk_claims_number (claim_number),
  KEY idx_claims_policy (policy_id),
  KEY idx_claims_status (claim_status),
  CONSTRAINT fk_claims_policy
    FOREIGN KEY (policy_id) REFERENCES policies (policy_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_claims_dates    CHECK (claim_date >= incident_date),
  CONSTRAINT chk_claims_claimed  CHECK (claimed_amount > 0),
  CONSTRAINT chk_claims_approved CHECK (approved_amount IS NULL OR approved_amount >= 0),
  CONSTRAINT chk_claims_status   CHECK (claim_status IN
    ('SUBMITTED', 'UNDER_REVIEW', 'PENDING_DOCUMENTS', 'APPROVED', 'REJECTED', 'CLOSED'))
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. claim_documents
-- Supporting evidence attached to a claim (0..N documents per claim). The
-- claim cannot be deleted while documents still reference it.
-- ----------------------------------------------------------------------------
CREATE TABLE claim_documents (
  document_id         BIGINT       NOT NULL AUTO_INCREMENT,
  claim_id            BIGINT       NOT NULL,
  document_type       VARCHAR(80)  NOT NULL,
  document_reference  VARCHAR(100) NOT NULL,
  received_date       DATE         NULL,
  verification_status VARCHAR(30)  NOT NULL,
  remarks             VARCHAR(500) NULL,
  PRIMARY KEY (document_id),
  KEY idx_claim_documents_claim (claim_id),
  KEY idx_claim_documents_status (verification_status),
  CONSTRAINT fk_claim_documents_claim
    FOREIGN KEY (claim_id) REFERENCES claims (claim_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_claim_documents_status CHECK (verification_status IN
    ('PENDING', 'RECEIVED', 'VERIFIED', 'REJECTED'))
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
