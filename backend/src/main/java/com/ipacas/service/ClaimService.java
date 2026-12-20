package com.ipacas.service;

import com.ipacas.dto.ClaimDto;
import com.ipacas.entity.Claim;
import com.ipacas.entity.ClaimStatus;
import com.ipacas.entity.Policy;
import com.ipacas.entity.PolicyStatus;
import com.ipacas.entity.VerificationStatus;
import com.ipacas.exception.BusinessRuleException;
import com.ipacas.exception.ConflictException;
import com.ipacas.exception.ResourceNotFoundException;
import com.ipacas.repository.ClaimDocumentRepository;
import com.ipacas.repository.ClaimRepository;
import com.ipacas.repository.PolicyRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@Transactional(readOnly = true)
public class ClaimService {

    private static final List<VerificationStatus> PENDING_DOCUMENT_STATUSES =
            List.of(VerificationStatus.PENDING, VerificationStatus.REJECTED);

    private final ClaimRepository claimRepository;
    private final PolicyRepository policyRepository;
    private final ClaimDocumentRepository claimDocumentRepository;

    public ClaimService(ClaimRepository claimRepository,
                        PolicyRepository policyRepository,
                        ClaimDocumentRepository claimDocumentRepository) {
        this.claimRepository = claimRepository;
        this.policyRepository = policyRepository;
        this.claimDocumentRepository = claimDocumentRepository;
    }

    public List<ClaimDto> findAll(String search, ClaimStatus status, Long policyId) {
        return claimRepository.search(normalize(search), status, policyId).stream()
                .map(this::toDto)
                .toList();
    }

    public ClaimDto findById(Long id) {
        return toDto(load(id));
    }

    @Transactional
    public ClaimDto create(ClaimDto dto) {
        Policy policy = loadPolicy(dto.getPolicyId());

        if (StringUtils.hasText(dto.getClaimNumber())
                && claimRepository.existsByClaimNumberIgnoreCase(dto.getClaimNumber().trim())) {
            throw new ConflictException("A claim with number '" + dto.getClaimNumber().trim() + "' already exists.");
        }

        ClaimStatus status = dto.getClaimStatus() == null ? ClaimStatus.SUBMITTED : dto.getClaimStatus();
        validateClaim(policy, dto.getIncidentDate(), dto.getClaimDate(), dto.getClaimedAmount(),
                dto.getApprovedAmount(), status, true);

        Claim claim = new Claim();
        apply(claim, dto, policy);
        claim.setClaimStatus(status);

        return toDto(claimRepository.save(claim));
    }

    @Transactional
    public ClaimDto update(Long id, ClaimDto dto) {
        Claim claim = load(id);

        Policy policy = dto.getPolicyId() == null ? claim.getPolicy() : loadPolicy(dto.getPolicyId());
        if (policy == null) {
            throw new ResourceNotFoundException("Policy not found.");
        }

        if (StringUtils.hasText(dto.getClaimNumber())
                && claimRepository.existsByClaimNumberIgnoreCaseAndClaimIdNot(dto.getClaimNumber().trim(), id)) {
            throw new ConflictException("A claim with number '" + dto.getClaimNumber().trim() + "' already exists.");
        }

        LocalDate incidentDate = dto.getIncidentDate() == null ? claim.getIncidentDate() : dto.getIncidentDate();
        LocalDate claimDate = dto.getClaimDate() == null ? claim.getClaimDate() : dto.getClaimDate();
        BigDecimal claimedAmount = dto.getClaimedAmount() == null ? claim.getClaimedAmount() : dto.getClaimedAmount();
        BigDecimal approvedAmount = dto.getApprovedAmount() == null ? claim.getApprovedAmount() : dto.getApprovedAmount();
        ClaimStatus status = dto.getClaimStatus() == null ? claim.getClaimStatus() : dto.getClaimStatus();

        validateClaim(policy, incidentDate, claimDate, claimedAmount, approvedAmount, status, false);

        if (StringUtils.hasText(dto.getClaimNumber())) {
            claim.setClaimNumber(dto.getClaimNumber().trim());
        }
        claim.setPolicy(policy);
        claim.setIncidentDate(incidentDate);
        claim.setClaimDate(claimDate);
        claim.setClaimedAmount(claimedAmount);
        claim.setApprovedAmount(approvedAmount);
        claim.setClaimStatus(status);
        claim.setRemarks(trimToNull(dto.getRemarks()));

        return toDto(claimRepository.save(claim));
    }

    @Transactional
    public void delete(Long id) {
        Claim claim = load(id);

        if (claimDocumentRepository.existsByClaimClaimId(id)) {
            throw new ConflictException(
                    "Cannot delete claim because document records exist. "
                            + "Remove document records first or update claim status to CLOSED/REJECTED.");
        }

        claimRepository.delete(claim);
    }

    private Claim load(Long id) {
        return claimRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Claim not found with id: " + id));
    }

    private Policy loadPolicy(Long policyId) {
        if (policyId == null) {
            throw new ResourceNotFoundException("Policy not found.");
        }
        return policyRepository.findByIdWithDetails(policyId)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with id: " + policyId));
    }

    private void validateClaim(Policy policy, LocalDate incidentDate, LocalDate claimDate,
                               BigDecimal claimedAmount, BigDecimal approvedAmount,
                               ClaimStatus status, boolean isCreate) {
        if (isCreate && (policy.getPolicyStatus() == PolicyStatus.DRAFT
                || policy.getPolicyStatus() == PolicyStatus.CANCELLED)) {
            throw new BusinessRuleException("policyId",
                    "Claims cannot be registered against DRAFT or CANCELLED policies.");
        }

        if (incidentDate == null || policy.getStartDate() == null || policy.getEndDate() == null
                || incidentDate.isBefore(policy.getStartDate())
                || incidentDate.isAfter(policy.getEndDate())) {
            throw new BusinessRuleException("incidentDate",
                    "Incident date (" + incidentDate + ") must fall within the policy validity period ("
                            + policy.getStartDate() + " to " + policy.getEndDate() + ").");
        }

        if (claimDate == null || claimDate.isBefore(incidentDate)) {
            throw new BusinessRuleException("claimDate", "Claim date cannot be earlier than incident date.");
        }

        if (claimedAmount == null || policy.getSumInsured() == null
                || claimedAmount.compareTo(policy.getSumInsured()) > 0) {
            throw new BusinessRuleException("claimedAmount",
                    "Claimed amount cannot exceed policy sum insured (" + policy.getSumInsured() + ").");
        }

        if (approvedAmount != null) {
            if (approvedAmount.compareTo(BigDecimal.ZERO) < 0
                    || (claimedAmount != null && approvedAmount.compareTo(claimedAmount) > 0)) {
                throw new BusinessRuleException("approvedAmount",
                        "Approved amount must be between 0 and claimed amount.");
            }
        }

        if (status == ClaimStatus.APPROVED && approvedAmount == null) {
            throw new BusinessRuleException("approvedAmount",
                    "Approved amount is required when claim status is APPROVED.");
        }
    }

    private void apply(Claim claim, ClaimDto dto, Policy policy) {
        claim.setClaimNumber(trimToNull(dto.getClaimNumber()));
        claim.setPolicy(policy);
        claim.setIncidentDate(dto.getIncidentDate());
        claim.setClaimDate(dto.getClaimDate());
        claim.setClaimedAmount(dto.getClaimedAmount());
        claim.setApprovedAmount(dto.getApprovedAmount());
        claim.setRemarks(trimToNull(dto.getRemarks()));
    }

    private ClaimDto toDto(Claim claim) {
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

    private static String normalize(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
