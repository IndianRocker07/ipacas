package com.ipacas.service;

import com.ipacas.dto.ClaimDocumentDto;
import com.ipacas.dto.ClaimDto;
import com.ipacas.dto.DashboardSummaryDto;
import com.ipacas.dto.PolicyDto;
import com.ipacas.entity.Claim;
import com.ipacas.entity.ClaimDocument;
import com.ipacas.entity.ClaimStatus;
import com.ipacas.entity.Customer;
import com.ipacas.entity.InsuranceProduct;
import com.ipacas.entity.Policy;
import com.ipacas.entity.PolicyStatus;
import com.ipacas.entity.VerificationStatus;
import com.ipacas.repository.ClaimDocumentRepository;
import com.ipacas.repository.ClaimRepository;
import com.ipacas.repository.CustomerRepository;
import com.ipacas.repository.InsuranceProductRepository;
import com.ipacas.repository.PolicyRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final int EXPIRING_SOON_DAYS = 30;
    private static final int RECENT_CLAIMS_LIMIT = 5;

    private static final List<VerificationStatus> PENDING_DOCUMENT_STATUSES =
            List.of(VerificationStatus.PENDING, VerificationStatus.REJECTED);

    private final CustomerRepository customerRepository;
    private final InsuranceProductRepository insuranceProductRepository;
    private final PolicyRepository policyRepository;
    private final ClaimRepository claimRepository;
    private final ClaimDocumentRepository claimDocumentRepository;

    public DashboardService(CustomerRepository customerRepository,
                            InsuranceProductRepository insuranceProductRepository,
                            PolicyRepository policyRepository,
                            ClaimRepository claimRepository,
                            ClaimDocumentRepository claimDocumentRepository) {
        this.customerRepository = customerRepository;
        this.insuranceProductRepository = insuranceProductRepository;
        this.policyRepository = policyRepository;
        this.claimRepository = claimRepository;
        this.claimDocumentRepository = claimDocumentRepository;
    }

    public DashboardSummaryDto getSummary() {
        LocalDate today = LocalDate.now();

        DashboardSummaryDto summary = new DashboardSummaryDto();

        summary.setTotalCustomers(customerRepository.count());
        summary.setTotalProducts(insuranceProductRepository.count());
        summary.setActiveProducts(insuranceProductRepository.countByActiveTrue());

        summary.setTotalPolicies(policyRepository.count());
        summary.setActivePolicies(policyRepository.countByPolicyStatus(PolicyStatus.ACTIVE));

        List<Policy> expiringPolicies =
                policyRepository.findExpiringPolicies(PolicyStatus.ACTIVE, today, today.plusDays(EXPIRING_SOON_DAYS));
        summary.setExpiringPolicies(expiringPolicies.stream().map(this::toPolicyDto).toList());
        summary.setExpiringSoonPolicies(expiringPolicies.size());

        Map<String, Long> policiesByStatus = new LinkedHashMap<>();
        for (PolicyStatus status : PolicyStatus.values()) {
            policiesByStatus.put(status.name(), policyRepository.countByPolicyStatus(status));
        }
        summary.setPoliciesByStatus(policiesByStatus);

        summary.setTotalClaims(claimRepository.count());

        Map<String, Long> claimsByStatus = new LinkedHashMap<>();
        long openClaims = 0L;
        for (ClaimStatus status : ClaimStatus.values()) {
            long count = claimRepository.countByClaimStatus(status);
            claimsByStatus.put(status.name(), count);
            if (status == ClaimStatus.SUBMITTED
                    || status == ClaimStatus.UNDER_REVIEW
                    || status == ClaimStatus.PENDING_DOCUMENTS) {
                openClaims += count;
            }
        }
        summary.setClaimsByStatus(claimsByStatus);
        summary.setOpenClaims(openClaims);

        summary.setTotalClaimedAmount(zeroIfNull(claimRepository.sumClaimedAmount()));
        summary.setTotalApprovedAmount(zeroIfNull(claimRepository.sumApprovedAmount()));

        Map<String, Long> documentsByStatus = new LinkedHashMap<>();
        long pendingDocumentsCount = 0L;
        for (VerificationStatus status : VerificationStatus.values()) {
            long count = claimDocumentRepository.countByVerificationStatus(status);
            documentsByStatus.put(status.name(), count);
            if (PENDING_DOCUMENT_STATUSES.contains(status)) {
                pendingDocumentsCount += count;
            }
        }
        summary.setDocumentsByStatus(documentsByStatus);
        summary.setPendingDocumentsCount(pendingDocumentsCount);

        summary.setRecentClaims(claimRepository.findAllRecentWithDetails().stream()
                .limit(RECENT_CLAIMS_LIMIT)
                .map(this::toClaimDto)
                .toList());

        summary.setPendingDocuments(
                claimDocumentRepository.findByVerificationStatusInWithDetails(PENDING_DOCUMENT_STATUSES).stream()
                        .map(this::toClaimDocumentDto)
                        .toList());

        return summary;
    }

    private static BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private PolicyDto toPolicyDto(Policy policy) {
        PolicyDto dto = new PolicyDto();
        dto.setPolicyId(policy.getPolicyId());
        dto.setPolicyNumber(policy.getPolicyNumber());

        Customer customer = policy.getCustomer();
        if (customer != null) {
            dto.setCustomerId(customer.getCustomerId());
            dto.setCustomerName(customer.getFullName());
            dto.setCustomerCode(customer.getCustomerCode());
        }

        InsuranceProduct product = policy.getProduct();
        if (product != null) {
            dto.setProductId(product.getProductId());
            dto.setProductName(product.getProductName());
            dto.setProductCode(product.getProductCode());
            dto.setInsuranceType(product.getInsuranceType());
        }

        dto.setStartDate(policy.getStartDate());
        dto.setEndDate(policy.getEndDate());
        dto.setPremiumAmount(policy.getPremiumAmount());
        dto.setSumInsured(policy.getSumInsured());
        dto.setPolicyStatus(policy.getPolicyStatus());
        dto.setClaimCount(policy.getPolicyId() == null
                ? 0L
                : claimRepository.countByPolicyPolicyId(policy.getPolicyId()));
        return dto;
    }

    private ClaimDto toClaimDto(Claim claim) {
        ClaimDto dto = new ClaimDto();
        dto.setClaimId(claim.getClaimId());
        dto.setClaimNumber(claim.getClaimNumber());

        Policy policy = claim.getPolicy();
        if (policy != null) {
            dto.setPolicyId(policy.getPolicyId());
            dto.setPolicyNumber(policy.getPolicyNumber());
            dto.setPolicyStartDate(policy.getStartDate());
            dto.setPolicyEndDate(policy.getEndDate());
            dto.setSumInsured(policy.getSumInsured());
            if (policy.getCustomer() != null) {
                dto.setCustomerName(policy.getCustomer().getFullName());
            }
        }

        dto.setIncidentDate(claim.getIncidentDate());
        dto.setClaimDate(claim.getClaimDate());
        dto.setClaimedAmount(claim.getClaimedAmount());
        dto.setApprovedAmount(claim.getApprovedAmount());
        dto.setClaimStatus(claim.getClaimStatus());
        dto.setRemarks(claim.getRemarks());

        Long claimId = claim.getClaimId();
        if (claimId == null) {
            dto.setDocumentCount(0L);
            dto.setPendingDocumentCount(0L);
        } else {
            dto.setDocumentCount(claimDocumentRepository.countByClaimClaimId(claimId));
            dto.setPendingDocumentCount(
                    claimDocumentRepository.countByClaimClaimIdAndVerificationStatusIn(claimId, PENDING_DOCUMENT_STATUSES));
        }
        return dto;
    }

    private ClaimDocumentDto toClaimDocumentDto(ClaimDocument document) {
        ClaimDocumentDto dto = new ClaimDocumentDto();
        dto.setDocumentId(document.getDocumentId());

        Claim claim = document.getClaim();
        if (claim != null) {
            dto.setClaimId(claim.getClaimId());
            dto.setClaimNumber(claim.getClaimNumber());
            if (claim.getPolicy() != null) {
                dto.setPolicyNumber(claim.getPolicy().getPolicyNumber());
            }
        }

        dto.setDocumentType(document.getDocumentType());
        dto.setDocumentReference(document.getDocumentReference());
        dto.setReceivedDate(document.getReceivedDate());
        dto.setVerificationStatus(document.getVerificationStatus());
        dto.setRemarks(document.getRemarks());
        return dto;
    }
}
