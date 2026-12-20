package com.ipacas.service;

import com.ipacas.dto.PolicyDto;
import com.ipacas.dto.PolicyRenewalRequest;
import com.ipacas.entity.Claim;
import com.ipacas.entity.Customer;
import com.ipacas.entity.InsuranceProduct;
import com.ipacas.entity.Policy;
import com.ipacas.entity.PolicyStatus;
import com.ipacas.exception.BusinessRuleException;
import com.ipacas.exception.ConflictException;
import com.ipacas.exception.ResourceNotFoundException;
import com.ipacas.repository.ClaimRepository;
import com.ipacas.repository.CustomerRepository;
import com.ipacas.repository.InsuranceProductRepository;
import com.ipacas.repository.PolicyRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@Transactional(readOnly = true)
public class PolicyService {

    private final PolicyRepository policyRepository;
    private final CustomerRepository customerRepository;
    private final InsuranceProductRepository insuranceProductRepository;
    private final ClaimRepository claimRepository;

    public PolicyService(PolicyRepository policyRepository,
                         CustomerRepository customerRepository,
                         InsuranceProductRepository insuranceProductRepository,
                         ClaimRepository claimRepository) {
        this.policyRepository = policyRepository;
        this.customerRepository = customerRepository;
        this.insuranceProductRepository = insuranceProductRepository;
        this.claimRepository = claimRepository;
    }

    public List<PolicyDto> findAll(String search, PolicyStatus status, Long customerId, Long productId) {
        return policyRepository.search(normalize(search), status, customerId, productId).stream()
                .map(this::toDto)
                .toList();
    }

    public PolicyDto findById(Long id) {
        return toDto(load(id));
    }

    @Transactional
    public PolicyDto create(PolicyDto dto) {
        Customer customer = loadCustomer(dto.getCustomerId());
        InsuranceProduct product = loadProduct(dto.getProductId());

        validatePolicyNumberUnique(dto.getPolicyNumber(), null);

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new BusinessRuleException("productId",
                    "Cannot issue a policy for an inactive insurance product.");
        }

        validateDatesAndAmounts(dto.getStartDate(), dto.getEndDate(), dto.getSumInsured(), dto.getPremiumAmount());

        Policy policy = new Policy();
        policy.setPolicyNumber(trimToNull(dto.getPolicyNumber()));
        policy.setCustomer(customer);
        policy.setProduct(product);
        policy.setStartDate(dto.getStartDate());
        policy.setEndDate(dto.getEndDate());
        policy.setPremiumAmount(dto.getPremiumAmount());
        policy.setSumInsured(dto.getSumInsured());
        policy.setPolicyStatus(dto.getPolicyStatus() == null ? PolicyStatus.ACTIVE : dto.getPolicyStatus());

        return toDto(policyRepository.save(policy));
    }

    @Transactional
    public PolicyDto update(Long id, PolicyDto dto) {
        Policy policy = load(id);

        Customer customer = dto.getCustomerId() == null ? policy.getCustomer() : loadCustomer(dto.getCustomerId());
        InsuranceProduct product = dto.getProductId() == null ? policy.getProduct() : loadProduct(dto.getProductId());

        validatePolicyNumberUnique(dto.getPolicyNumber(), id);

        LocalDate startDate = dto.getStartDate() == null ? policy.getStartDate() : dto.getStartDate();
        LocalDate endDate = dto.getEndDate() == null ? policy.getEndDate() : dto.getEndDate();
        BigDecimal sumInsured = dto.getSumInsured() == null ? policy.getSumInsured() : dto.getSumInsured();
        BigDecimal premiumAmount = dto.getPremiumAmount() == null ? policy.getPremiumAmount() : dto.getPremiumAmount();

        validateDatesAndAmounts(startDate, endDate, sumInsured, premiumAmount);
        validateClaimIncidentDatesRemainInside(id, startDate, endDate);

        if (StringUtils.hasText(dto.getPolicyNumber())) {
            policy.setPolicyNumber(dto.getPolicyNumber().trim());
        }
        policy.setCustomer(customer);
        policy.setProduct(product);
        policy.setStartDate(startDate);
        policy.setEndDate(endDate);
        policy.setPremiumAmount(premiumAmount);
        policy.setSumInsured(sumInsured);
        if (dto.getPolicyStatus() != null) {
            policy.setPolicyStatus(dto.getPolicyStatus());
        }

        return toDto(policyRepository.save(policy));
    }

    @Transactional
    public PolicyDto renew(Long id, PolicyRenewalRequest request) {
        Policy existing = load(id);

        if (existing.getPolicyStatus() == PolicyStatus.CANCELLED) {
            throw new BusinessRuleException("policyStatus", "A cancelled policy cannot be renewed.");
        }

        String newPolicyNumber = resolveRenewalPolicyNumber(request.getNewPolicyNumber(), existing);
        validatePolicyNumberUnique(newPolicyNumber, null);

        LocalDate startDate = request.getStartDate();
        LocalDate endDate = request.getEndDate();
        if (startDate == null && endDate == null) {
            startDate = existing.getEndDate() == null ? LocalDate.now() : existing.getEndDate().plusDays(1);
            endDate = startDate.plusYears(1).minusDays(1);
        } else if (startDate == null) {
            startDate = existing.getEndDate() == null ? LocalDate.now() : existing.getEndDate().plusDays(1);
        } else if (endDate == null) {
            endDate = startDate.plusYears(1).minusDays(1);
        }

        if (!endDate.isAfter(startDate)) {
            throw new BusinessRuleException("endDate", "Policy end date must be after start date.");
        }
        if (existing.getStartDate() != null && startDate.isBefore(existing.getStartDate())) {
            throw new BusinessRuleException("startDate",
                    "Renewal start date cannot be before the existing policy start date ("
                            + existing.getStartDate() + ").");
        }

        existing.setPolicyStatus(PolicyStatus.RENEWED);
        policyRepository.save(existing);

        Policy renewed = new Policy();
        renewed.setPolicyNumber(newPolicyNumber);
        renewed.setCustomer(existing.getCustomer());
        renewed.setProduct(existing.getProduct());
        renewed.setStartDate(startDate);
        renewed.setEndDate(endDate);
        renewed.setPremiumAmount(request.getPremiumAmount() == null
                ? existing.getPremiumAmount()
                : request.getPremiumAmount());
        renewed.setSumInsured(request.getSumInsured() == null
                ? existing.getSumInsured()
                : request.getSumInsured());
        renewed.setPolicyStatus(PolicyStatus.ACTIVE);

        return toDto(policyRepository.save(renewed));
    }

    @Transactional
    public void delete(Long id) {
        Policy policy = load(id);

        if (claimRepository.existsByPolicyPolicyId(id)) {
            throw new ConflictException(
                    "Cannot delete policy with existing claims. "
                            + "Change policy status to CANCELLED to retain history.");
        }

        policyRepository.delete(policy);
    }

    private Policy load(Long id) {
        return policyRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with id: " + id));
    }

    private Customer loadCustomer(Long customerId) {
        if (customerId == null) {
            throw new ResourceNotFoundException("Customer not found.");
        }
        return customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + customerId));
    }

    private InsuranceProduct loadProduct(Long productId) {
        if (productId == null) {
            throw new ResourceNotFoundException("Insurance product not found.");
        }
        return insuranceProductRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Insurance product not found with id: " + productId));
    }

    private String resolveRenewalPolicyNumber(String requested, Policy existing) {
        if (StringUtils.hasText(requested)) {
            return requested.trim();
        }
        String existingNumber = existing.getPolicyNumber() == null ? "POL" : existing.getPolicyNumber();
        String base = existingNumber.length() > 28 ? existingNumber.substring(0, 28) : existingNumber;
        String candidate;
        do {
            candidate = base + "-R" + java.util.UUID.randomUUID().toString()
                    .replace("-", "").substring(0, 6).toUpperCase();
        } while (policyRepository.existsByPolicyNumberIgnoreCase(candidate));
        return candidate;
    }

    private void validatePolicyNumberUnique(String policyNumber, Long currentPolicyId) {
        if (!StringUtils.hasText(policyNumber)) {
            return;
        }
        String candidate = policyNumber.trim();
        boolean exists = currentPolicyId == null
                ? policyRepository.existsByPolicyNumberIgnoreCase(candidate)
                : policyRepository.existsByPolicyNumberIgnoreCaseAndPolicyIdNot(candidate, currentPolicyId);
        if (exists) {
            throw new ConflictException("A policy with number '" + candidate + "' already exists.");
        }
    }

    private void validateDatesAndAmounts(LocalDate startDate, LocalDate endDate,
                                         BigDecimal sumInsured, BigDecimal premiumAmount) {
        if (startDate == null || endDate == null || !endDate.isAfter(startDate)) {
            throw new BusinessRuleException("endDate", "Policy end date must be after start date.");
        }
        if (sumInsured == null || premiumAmount == null || sumInsured.compareTo(premiumAmount) < 0) {
            throw new BusinessRuleException("sumInsured",
                    "Sum insured must be greater than or equal to premium amount.");
        }
    }

    private void validateClaimIncidentDatesRemainInside(Long policyId, LocalDate startDate, LocalDate endDate) {
        List<Claim> claims = claimRepository.search(null, null, policyId);
        for (Claim claim : claims) {
            LocalDate incidentDate = claim.getIncidentDate();
            if (incidentDate == null) {
                continue;
            }
            boolean outsideStart = startDate != null && incidentDate.isBefore(startDate);
            boolean outsideEnd = endDate != null && incidentDate.isAfter(endDate);
            if (outsideStart || outsideEnd) {
                throw new BusinessRuleException("startDate",
                        "Policy dates cannot exclude existing claim incident dates.");
            }
        }
    }

    private PolicyDto toDto(Policy policy) {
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

    private static String normalize(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
