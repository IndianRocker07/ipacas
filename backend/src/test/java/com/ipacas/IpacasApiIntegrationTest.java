package com.ipacas;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class IpacasApiIntegrationTest {

    private static final String CUSTOMERS_URL = "/api/customers";
    private static final String PRODUCTS_URL = "/api/insurance-products";
    private static final String POLICIES_URL = "/api/policies";
    private static final String CLAIMS_URL = "/api/claims";
    private static final String CLAIM_DOCUMENTS_URL = "/api/claim-documents";
    private static final String DASHBOARD_SUMMARY_URL = "/api/dashboard/summary";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    // -------------------------------------------------------------------------
    // 1. Customer & Product Master CRUD + Validation
    // -------------------------------------------------------------------------

    @Test
    @DisplayName("Customer CRUD succeeds and validation rejects missing email, invalid email, and future DOB")
    void customerCrudAndValidation() throws Exception {
        String suffix = uniqueSuffix();
        String customerCode = "CUST-" + suffix;
        String email = "alice." + suffix.toLowerCase() + "@example.com";

        JsonNode created = createCustomer(customerCode, "Alice Walker", email, "+1-555-0101",
                LocalDate.of(1990, 5, 15), "100 Main Street");
        long customerId = created.path("customerId").asLong();
        assertTrue(customerId > 0, "Created customer should have a positive customerId");

        // GET list includes created customer
        MvcResult listResult = mockMvc.perform(get(CUSTOMERS_URL))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(containsId(readItems(listResult), "customerId", customerId),
                "Customer list should contain created customer");

        // GET by id returns expected record
        mockMvc.perform(get(CUSTOMERS_URL + "/{id}", customerId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerId", is((int) customerId)))
                .andExpect(jsonPath("$.email", is(email)));

        // PUT updates customer details
        String updatedEmail = "alice.updated." + suffix.toLowerCase() + "@example.com";
        Map<String, Object> updatePayload = customerPayload(customerCode, "Alice Morgan",
                updatedEmail, "+1-555-0199", LocalDate.of(1990, 5, 15), "200 Oak Avenue");
        mockMvc.perform(put(CUSTOMERS_URL + "/{id}", customerId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(updatePayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email", is(updatedEmail)))
                .andExpect(jsonPath("$.fullName", is("Alice Morgan")));

        // Missing email -> 400 with fieldErrors
        Map<String, Object> missingEmailPayload = customerPayload("CUST-M" + suffix, "Bob Smith",
                "", "+1-555-0102", LocalDate.of(1988, 3, 10), "10 Elm Street");
        mockMvc.perform(post(CUSTOMERS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(missingEmailPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists());

        // Bad email format -> 400 with fieldErrors
        Map<String, Object> badEmailPayload = customerPayload("CUST-B" + suffix, "Bob Smith",
                "not-a-valid-email", "+1-555-0103", LocalDate.of(1988, 3, 10), "10 Elm Street");
        mockMvc.perform(post(CUSTOMERS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(badEmailPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists());

        // Future dateOfBirth -> 400 with fieldErrors
        Map<String, Object> futureDobPayload = customerPayload("CUST-F" + suffix, "Bob Smith",
                "future." + suffix.toLowerCase() + "@example.com", "+1-555-0104",
                LocalDate.now().plusDays(10), "10 Elm Street");
        mockMvc.perform(post(CUSTOMERS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(futureDobPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.dateOfBirth").exists());
    }

    @Test
    @DisplayName("Product creation, status toggle via PATCH, and invalid basePremium validation")
    void productCrudStatusToggleAndValidation() throws Exception {
        String suffix = uniqueSuffix();
        JsonNode product = createProduct("PROD-" + suffix, "Comprehensive Health", "HEALTH",
                "Standard health coverage", new BigDecimal("1250.00"), true);
        long productId = product.path("productId").asLong();
        assertTrue(productId > 0, "Created product should have a positive productId");
        assertTrue(product.path("active").asBoolean(), "Created product should be active");

        // Deactivate via PATCH
        mockMvc.perform(patch(PRODUCTS_URL + "/{id}/status", productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("active", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active", is(false)));

        // Invalid basePremium -> 400
        Map<String, Object> invalidPremiumPayload = productPayload("PROD-BAD-" + suffix,
                "Invalid Product", "AUTO", "Negative premium should fail", new BigDecimal("-50.00"), true);
        mockMvc.perform(post(PRODUCTS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(invalidPremiumPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.basePremium").exists());
    }

    // -------------------------------------------------------------------------
    // 2. Policy Lifecycle, Renewal & Delete Prevention
    // -------------------------------------------------------------------------

    @Test
    @DisplayName("Policy lifecycle validates dates and active product, supports renewal, and blocks delete when claims exist")
    void policyLifecycleRenewalAndDeletePrevention() throws Exception {
        String suffix = uniqueSuffix();
        long customerId = createDefaultCustomer(suffix).path("customerId").asLong();
        long activeProductId = createProduct("PROD-A-" + suffix, "Auto Shield", "AUTO",
                "Comprehensive auto insurance", new BigDecimal("850.00"), true).path("productId").asLong();
        long inactiveProductId = createProduct("PROD-I-" + suffix, "Legacy Plan", "AUTO",
                "Discontinued plan", new BigDecimal("500.00"), false).path("productId").asLong();

        LocalDate startDate = LocalDate.now().minusMonths(2);
        LocalDate endDate = LocalDate.now().plusMonths(10);

        // Issue valid policy -> 201
        JsonNode policy = createPolicy("POL-" + suffix, customerId, activeProductId,
                startDate, endDate, new BigDecimal("850.00"), new BigDecimal("50000.00"), "ACTIVE");
        long policyId = policy.path("policyId").asLong();
        assertEquals("ACTIVE", policy.path("policyStatus").asText());

        // Reject policy where endDate <= startDate -> 400
        Map<String, Object> equalDatesPayload = policyPayload("POL-EQ-" + suffix, customerId, activeProductId,
                startDate, startDate, new BigDecimal("850.00"), new BigDecimal("50000.00"), "ACTIVE");
        mockMvc.perform(post(POLICIES_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(equalDatesPayload)))
                .andExpect(status().isBadRequest());

        Map<String, Object> reversedDatesPayload = policyPayload("POL-REV-" + suffix, customerId, activeProductId,
                endDate, startDate, new BigDecimal("850.00"), new BigDecimal("50000.00"), "ACTIVE");
        mockMvc.perform(post(POLICIES_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(reversedDatesPayload)))
                .andExpect(status().isBadRequest());

        // Reject policy for inactive product -> 400
        Map<String, Object> inactiveProductPayload = policyPayload("POL-INACT-" + suffix, customerId,
                inactiveProductId, startDate, endDate, new BigDecimal("500.00"), new BigDecimal("25000.00"), "ACTIVE");
        mockMvc.perform(post(POLICIES_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(inactiveProductPayload)))
                .andExpect(status().isBadRequest());

        // Renew policy -> 201 (new ACTIVE policy; original becomes RENEWED)
        Map<String, Object> renewPayload = renewalPayload("POL-REN-" + suffix,
                endDate.plusDays(1), endDate.plusYears(1),
                new BigDecimal("890.00"), new BigDecimal("55000.00"));
        MvcResult renewResult = mockMvc.perform(post(POLICIES_URL + "/{id}/renew", policyId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(renewPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.policyStatus", is("ACTIVE")))
                .andExpect(jsonPath("$.policyId", not((int) policyId)))
                .andReturn();
        JsonNode renewedPolicy = readJson(renewResult);
        long renewedPolicyId = renewedPolicy.path("policyId").asLong();
        assertNotEquals(policyId, renewedPolicyId);

        mockMvc.perform(get(POLICIES_URL + "/{id}", policyId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.policyStatus", is("RENEWED")));

        // Permitted delete of policy WITHOUT claims -> 204
        mockMvc.perform(delete(POLICIES_URL + "/{id}", renewedPolicyId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(POLICIES_URL + "/{id}", renewedPolicyId))
                .andExpect(status().isNotFound());

        // Create policy WITH a claim, verify DELETE -> 409 Conflict, and verify it still exists
        JsonNode claimedPolicy = createPolicy("POL-CLM-" + suffix, customerId, activeProductId,
                startDate, endDate, new BigDecimal("900.00"), new BigDecimal("60000.00"), "ACTIVE");
        long claimedPolicyId = claimedPolicy.path("policyId").asLong();
        createClaim("CLM-BLK-" + suffix, claimedPolicyId, startDate.plusDays(15), startDate.plusDays(17),
                new BigDecimal("5000.00"), "Collision damage");

        mockMvc.perform(delete(POLICIES_URL + "/{id}", claimedPolicyId))
                .andExpect(status().isConflict());

        mockMvc.perform(get(POLICIES_URL + "/{id}", claimedPolicyId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.policyId", is((int) claimedPolicyId)));

        // Policy with claims can still be cancelled via PUT -> 200
        Map<String, Object> cancelPayload = policyPayload("POL-CLM-" + suffix, customerId, activeProductId,
                startDate, endDate, new BigDecimal("900.00"), new BigDecimal("60000.00"), "CANCELLED");
        mockMvc.perform(put(POLICIES_URL + "/{id}", claimedPolicyId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(cancelPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.policyStatus", is("CANCELLED")));
    }

    // -------------------------------------------------------------------------
    // 3. Claim Registration & Policy Period Validation
    // -------------------------------------------------------------------------

    @Test
    @DisplayName("Claim registration validates incidentDate window and sumInsured cap, and supports status transitions")
    void claimRegistrationValidationAndStatusUpdates() throws Exception {
        String suffix = uniqueSuffix();
        long customerId = createDefaultCustomer(suffix).path("customerId").asLong();
        long productId = createProduct("PROD-CLM-" + suffix, "Home Protector", "HOME",
                "Property protection", new BigDecimal("1000.00"), true).path("productId").asLong();

        LocalDate startDate = LocalDate.now().minusMonths(3);
        LocalDate endDate = LocalDate.now().plusMonths(9);
        BigDecimal sumInsured = new BigDecimal("100000.00");

        long policyId = createPolicy("POL-CVG-" + suffix, customerId, productId,
                startDate, endDate, new BigDecimal("1000.00"), sumInsured, "ACTIVE").path("policyId").asLong();

        // Valid claim inside [policy.startDate, policy.endDate] -> 201
        String validClaimNumber = "CLM-OK-" + suffix;
        LocalDate validIncidentDate = startDate.plusDays(10);
        LocalDate validClaimDate = startDate.plusDays(12);
        JsonNode createdClaim = createClaim(validClaimNumber, policyId, validIncidentDate, validClaimDate,
                new BigDecimal("20000.00"), "Storm roof damage");
        long claimId = createdClaim.path("claimId").asLong();
        assertTrue(claimId > 0, "Created claim should have a positive claimId");

        int claimsCountAfterValid = readItems(mockMvc.perform(get(CLAIMS_URL))
                .andExpect(status().isOk())
                .andReturn()).size();

        // incidentDate BEFORE policy.startDate -> 400 with fieldErrors.incidentDate and no row persisted
        String beforeClaimNumber = "CLM-BEFORE-" + suffix;
        Map<String, Object> beforeStartPayload = claimPayload(beforeClaimNumber, policyId,
                startDate.minusDays(1), startDate.plusDays(1), new BigDecimal("5000.00"), "Incident before coverage");
        mockMvc.perform(post(CLAIMS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(beforeStartPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.incidentDate").exists());

        // incidentDate AFTER policy.endDate -> 400 with fieldErrors.incidentDate and no row persisted
        String afterClaimNumber = "CLM-AFTER-" + suffix;
        Map<String, Object> afterEndPayload = claimPayload(afterClaimNumber, policyId,
                endDate.plusDays(1), endDate.plusDays(2), new BigDecimal("5000.00"), "Incident after coverage");
        mockMvc.perform(post(CLAIMS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(afterEndPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.incidentDate").exists());

        MvcResult claimsAfterInvalidResult = mockMvc.perform(get(CLAIMS_URL))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode claimsAfterInvalid = readItems(claimsAfterInvalidResult);
        assertEquals(claimsCountAfterValid, claimsAfterInvalid.size(),
                "Rejected claims with out-of-range incidentDate must not be persisted");
        assertFalse(containsFieldValue(claimsAfterInvalid, "claimNumber", beforeClaimNumber),
                "Out-of-range early claim should not exist");
        assertFalse(containsFieldValue(claimsAfterInvalid, "claimNumber", afterClaimNumber),
                "Out-of-range late claim should not exist");

        // claimedAmount > sumInsured -> 400
        Map<String, Object> excessiveAmountPayload = claimPayload("CLM-MAX-" + suffix, policyId,
                validIncidentDate, validClaimDate, new BigDecimal("100000.01"), "Exceeds sum insured");
        mockMvc.perform(post(CLAIMS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(excessiveAmountPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.claimedAmount").exists());

        // Update claim status to UNDER_REVIEW -> 200
        Map<String, Object> underReviewPayload = claimPayload(validClaimNumber, policyId,
                validIncidentDate, validClaimDate, new BigDecimal("20000.00"), "Storm roof damage");
        underReviewPayload.put("claimStatus", "UNDER_REVIEW");
        mockMvc.perform(put(CLAIMS_URL + "/{id}", claimId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(underReviewPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.claimStatus", is("UNDER_REVIEW")));

        // Update claim status to APPROVED with approvedAmount -> 200
        BigDecimal approvedAmount = new BigDecimal("18000.00");
        Map<String, Object> approvedPayload = claimPayload(validClaimNumber, policyId,
                validIncidentDate, validClaimDate, new BigDecimal("20000.00"), "Approved after survey");
        approvedPayload.put("claimStatus", "APPROVED");
        approvedPayload.put("approvedAmount", approvedAmount);
        MvcResult approvedResult = mockMvc.perform(put(CLAIMS_URL + "/{id}", claimId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(approvedPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.claimStatus", is("APPROVED")))
                .andReturn();
        JsonNode approvedNode = readJson(approvedResult);
        assertEquals(0, approvedAmount.compareTo(approvedNode.path("approvedAmount").decimalValue()),
                "Approved amount should match submitted value");
    }

    // -------------------------------------------------------------------------
    // 4. Claim Document Metadata CRUD & Verification Status
    // -------------------------------------------------------------------------

    @Test
    @DisplayName("Claim document metadata supports creation as PENDING, verification update, and deletion")
    void claimDocumentCrudAndVerificationStatus() throws Exception {
        String suffix = uniqueSuffix();
        long customerId = createDefaultCustomer(suffix).path("customerId").asLong();
        long productId = createProduct("PROD-DOC-" + suffix, "Travel Care", "TRAVEL",
                "Travel insurance", new BigDecimal("120.00"), true).path("productId").asLong();
        LocalDate startDate = LocalDate.now().minusDays(15);
        LocalDate endDate = LocalDate.now().plusDays(45);
        long policyId = createPolicy("POL-DOC-" + suffix, customerId, productId,
                startDate, endDate, new BigDecimal("120.00"), new BigDecimal("15000.00"), "ACTIVE")
                .path("policyId").asLong();
        long claimId = createClaim("CLM-DOC-" + suffix, policyId, startDate.plusDays(5), startDate.plusDays(6),
                new BigDecimal("2500.00"), "Lost baggage").path("claimId").asLong();

        // POST -> 201 with PENDING status
        String docRef = "DOC-BAG-" + suffix;
        JsonNode createdDoc = createClaimDocument(claimId, "INCIDENT_REPORT", docRef, "Initial submission");
        long docId = createdDoc.path("documentId").asLong();
        assertTrue(docId > 0, "Created document should have a positive documentId");
        assertEquals("PENDING", createdDoc.path("verificationStatus").asText());

        // PUT verificationStatus -> VERIFIED -> 200
        Map<String, Object> verifyPayload = claimDocumentPayload(claimId, "INCIDENT_REPORT", docRef, "Verified against airline report");
        verifyPayload.put("verificationStatus", "VERIFIED");
        mockMvc.perform(put(CLAIM_DOCUMENTS_URL + "/{id}", docId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(verifyPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus", is("VERIFIED")));

        // DELETE -> 204
        mockMvc.perform(delete(CLAIM_DOCUMENTS_URL + "/{id}", docId))
                .andExpect(status().isNoContent());

        MvcResult listAfterDelete = mockMvc.perform(get(CLAIM_DOCUMENTS_URL))
                .andExpect(status().isOk())
                .andReturn();
        assertFalse(containsId(readItems(listAfterDelete), "documentId", docId),
                "Deleted claim document should no longer appear in list");
    }

    // -------------------------------------------------------------------------
    // 5. Dashboard Summary Grouping
    // -------------------------------------------------------------------------

    @Test
    @DisplayName("Dashboard summary accurately reflects counts and groupings across persisted records")
    void dashboardSummaryGroupingReflectsPersistedRecords() throws Exception {
        JsonNode baseline = readJson(mockMvc.perform(get(DASHBOARD_SUMMARY_URL))
                .andExpect(status().isOk())
                .andReturn());

        long baseTotalCustomers = baseline.path("totalCustomers").asLong(0);
        long baseActivePolicies = baseline.path("activePolicies").asLong(0);
        long basePendingDocuments = baseline.path("pendingDocumentsCount").asLong(0);
        long basePoliciesActive = baseline.path("policiesByStatus").path("ACTIVE").asLong(0);
        long basePoliciesRenewed = baseline.path("policiesByStatus").path("RENEWED").asLong(0);
        long basePoliciesCancelled = baseline.path("policiesByStatus").path("CANCELLED").asLong(0);
        long baseClaimsApproved = baseline.path("claimsByStatus").path("APPROVED").asLong(0);
        long baseDocsPending = baseline.path("documentsByStatus").path("PENDING").asLong(0);
        long baseDocsVerified = baseline.path("documentsByStatus").path("VERIFIED").asLong(0);

        String suffix = uniqueSuffix();
        long customerId = createDefaultCustomer(suffix).path("customerId").asLong();
        long productId = createProduct("PROD-DASH-" + suffix, "Life Plus", "LIFE",
                "Term life coverage", new BigDecimal("600.00"), true).path("productId").asLong();

        LocalDate startDate = LocalDate.now().minusMonths(1);
        LocalDate endDate = LocalDate.now().plusMonths(11);

        // Policy 1: remains ACTIVE
        long activePolicyId = createPolicy("POL-DA-" + suffix, customerId, productId,
                startDate, endDate, new BigDecimal("600.00"), new BigDecimal("200000.00"), "ACTIVE")
                .path("policyId").asLong();

        // Policy 2: renewed -> original RENEWED, new policy ACTIVE
        long policyToRenewId = createPolicy("POL-DR-" + suffix, customerId, productId,
                startDate, endDate, new BigDecimal("600.00"), new BigDecimal("150000.00"), "ACTIVE")
                .path("policyId").asLong();
        Map<String, Object> renewPayload = renewalPayload("POL-DR-REN-" + suffix,
                endDate.plusDays(1), endDate.plusYears(1),
                new BigDecimal("620.00"), new BigDecimal("160000.00"));
        mockMvc.perform(post(POLICIES_URL + "/{id}/renew", policyToRenewId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(renewPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.policyStatus", is("ACTIVE")));

        // Policy 3: cancelled via PUT
        long policyToCancelId = createPolicy("POL-DC-" + suffix, customerId, productId,
                startDate, endDate, new BigDecimal("600.00"), new BigDecimal("100000.00"), "ACTIVE")
                .path("policyId").asLong();
        Map<String, Object> cancelPayload = policyPayload("POL-DC-" + suffix, customerId, productId,
                startDate, endDate, new BigDecimal("600.00"), new BigDecimal("100000.00"), "CANCELLED");
        mockMvc.perform(put(POLICIES_URL + "/{id}", policyToCancelId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(cancelPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.policyStatus", is("CANCELLED")));

        // Claim 1: stays in initial SUBMITTED status
        JsonNode initialClaim = createClaim("CLM-D1-" + suffix, activePolicyId, startDate.plusDays(5),
                startDate.plusDays(6), new BigDecimal("10000.00"), "Initial status claim");
        String initialClaimStatus = initialClaim.path("claimStatus").asText();
        long initialClaimId = initialClaim.path("claimId").asLong();
        long baseClaimsInitial = baseline.path("claimsByStatus").path(initialClaimStatus).asLong(0);

        // Claim 2: moved to APPROVED
        long claimToApproveId = createClaim("CLM-D2-" + suffix, activePolicyId, startDate.plusDays(8),
                startDate.plusDays(9), new BigDecimal("12000.00"), "Approved claim").path("claimId").asLong();
        Map<String, Object> approvePayload = claimPayload("CLM-D2-" + suffix, activePolicyId,
                startDate.plusDays(8), startDate.plusDays(9), new BigDecimal("12000.00"), "Approved claim");
        approvePayload.put("claimStatus", "APPROVED");
        approvePayload.put("approvedAmount", new BigDecimal("11000.00"));
        mockMvc.perform(put(CLAIMS_URL + "/{id}", claimToApproveId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(approvePayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.claimStatus", is("APPROVED")));

        // Document 1: remains PENDING
        createClaimDocument(initialClaimId, "CLAIM_FORM", "REF-PEND-" + suffix, "Pending receipt");

        // Document 2: updated to VERIFIED
        String verifiedDocRef = "REF-VER-" + suffix;
        long verifiedDocId = createClaimDocument(initialClaimId, "ID_PROOF", verifiedDocRef, "Received copy")
                .path("documentId").asLong();
        Map<String, Object> verifyPayload = claimDocumentPayload(initialClaimId, "ID_PROOF", verifiedDocRef, "Verified");
        verifyPayload.put("verificationStatus", "VERIFIED");
        mockMvc.perform(put(CLAIM_DOCUMENTS_URL + "/{id}", verifiedDocId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(verifyPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus", is("VERIFIED")));

        // Verify dashboard summary deltas
        mockMvc.perform(get(DASHBOARD_SUMMARY_URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCustomers", is((int) (baseTotalCustomers + 1))))
                .andExpect(jsonPath("$.activePolicies", is((int) (baseActivePolicies + 2))))
                .andExpect(jsonPath("$.pendingDocumentsCount", is((int) (basePendingDocuments + 1))))
                .andExpect(jsonPath("$.policiesByStatus.ACTIVE", is((int) (basePoliciesActive + 2))))
                .andExpect(jsonPath("$.policiesByStatus.RENEWED", is((int) (basePoliciesRenewed + 1))))
                .andExpect(jsonPath("$.policiesByStatus.CANCELLED", is((int) (basePoliciesCancelled + 1))))
                .andExpect(jsonPath("$.claimsByStatus." + initialClaimStatus, is((int) (baseClaimsInitial + 1))))
                .andExpect(jsonPath("$.claimsByStatus.APPROVED", is((int) (baseClaimsApproved + 1))))
                .andExpect(jsonPath("$.documentsByStatus.PENDING", is((int) (baseDocsPending + 1))))
                .andExpect(jsonPath("$.documentsByStatus.VERIFIED", is((int) (baseDocsVerified + 1))))
                .andExpect(jsonPath("$.totalCustomers", greaterThan(0)));
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private JsonNode createDefaultCustomer(String suffix) throws Exception {
        return createCustomer("CUST-" + suffix, "Jane Doe",
                "jane." + suffix.toLowerCase() + "@example.com", "+1-555-0100",
                LocalDate.of(1992, 7, 20), "42 Market Street");
    }

    private JsonNode createCustomer(String code, String fullName, String email,
                                    String phone, LocalDate dateOfBirth, String address) throws Exception {
        MvcResult result = mockMvc.perform(post(CUSTOMERS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(customerPayload(code, fullName, email, phone, dateOfBirth, address))))
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result);
    }

    private JsonNode createProduct(String code, String productName, String insuranceType, String description,
                                   BigDecimal basePremium, boolean active) throws Exception {
        MvcResult result = mockMvc.perform(post(PRODUCTS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(productPayload(code, productName, insuranceType, description, basePremium, active))))
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result);
    }

    private JsonNode createPolicy(String policyNumber, long customerId, long productId,
                                  LocalDate startDate, LocalDate endDate,
                                  BigDecimal premiumAmount, BigDecimal sumInsured, String statusValue) throws Exception {
        MvcResult result = mockMvc.perform(post(POLICIES_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(policyPayload(policyNumber, customerId, productId, startDate, endDate,
                                premiumAmount, sumInsured, statusValue))))
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result);
    }

    private JsonNode createClaim(String claimNumber, long policyId, LocalDate incidentDate, LocalDate claimDate,
                                 BigDecimal claimedAmount, String remarks) throws Exception {
        MvcResult result = mockMvc.perform(post(CLAIMS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(claimPayload(claimNumber, policyId, incidentDate, claimDate, claimedAmount, remarks))))
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result);
    }

    private JsonNode createClaimDocument(long claimId, String documentType, String documentReference,
                                         String remarks) throws Exception {
        MvcResult result = mockMvc.perform(post(CLAIM_DOCUMENTS_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(claimDocumentPayload(claimId, documentType, documentReference, remarks))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.verificationStatus", is("PENDING")))
                .andReturn();
        return readJson(result);
    }

    private Map<String, Object> customerPayload(String code, String fullName, String email,
                                                String phone, LocalDate dateOfBirth, String address) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("customerCode", code);
        payload.put("fullName", fullName);
        payload.put("email", email);
        payload.put("phone", phone);
        payload.put("dateOfBirth", dateOfBirth.toString());
        payload.put("address", address);
        return payload;
    }

    private Map<String, Object> productPayload(String code, String productName, String insuranceType,
                                               String description, BigDecimal basePremium, boolean active) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("productCode", code);
        payload.put("productName", productName);
        payload.put("insuranceType", insuranceType);
        payload.put("description", description);
        payload.put("basePremium", basePremium);
        payload.put("active", active);
        return payload;
    }

    private Map<String, Object> policyPayload(String policyNumber, long customerId, long productId,
                                              LocalDate startDate, LocalDate endDate,
                                              BigDecimal premiumAmount, BigDecimal sumInsured, String statusValue) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("policyNumber", policyNumber);
        payload.put("customerId", customerId);
        payload.put("productId", productId);
        payload.put("startDate", startDate.toString());
        payload.put("endDate", endDate.toString());
        payload.put("premiumAmount", premiumAmount);
        payload.put("sumInsured", sumInsured);
        payload.put("policyStatus", statusValue);
        return payload;
    }

    private Map<String, Object> renewalPayload(String newPolicyNumber, LocalDate startDate, LocalDate endDate,
                                               BigDecimal premiumAmount, BigDecimal sumInsured) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("newPolicyNumber", newPolicyNumber);
        payload.put("startDate", startDate.toString());
        payload.put("endDate", endDate.toString());
        payload.put("premiumAmount", premiumAmount);
        payload.put("sumInsured", sumInsured);
        return payload;
    }

    private Map<String, Object> claimPayload(String claimNumber, long policyId, LocalDate incidentDate,
                                             LocalDate claimDate, BigDecimal claimedAmount, String remarks) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("claimNumber", claimNumber);
        payload.put("policyId", policyId);
        payload.put("incidentDate", incidentDate.toString());
        payload.put("claimDate", claimDate.toString());
        payload.put("claimedAmount", claimedAmount);
        payload.put("remarks", remarks);
        return payload;
    }

    private Map<String, Object> claimDocumentPayload(long claimId, String documentType,
                                                     String documentReference, String remarks) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("claimId", claimId);
        payload.put("documentType", documentType);
        payload.put("documentReference", documentReference);
        payload.put("remarks", remarks);
        return payload;
    }

    private String toJson(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode readItems(MvcResult result) throws Exception {
        JsonNode root = readJson(result);
        return root.isArray() ? root : root.path("content");
    }

    private boolean containsId(JsonNode items, String idField, long id) {
        for (JsonNode item : items) {
            if (item.path(idField).asLong(-1) == id) {
                return true;
            }
        }
        return false;
    }

    private boolean containsFieldValue(JsonNode items, String fieldName, String expected) {
        for (JsonNode item : items) {
            if (expected.equals(item.path(fieldName).asText(null))) {
                return true;
            }
        }
        return false;
    }

    private String uniqueSuffix() {
        return UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
}
