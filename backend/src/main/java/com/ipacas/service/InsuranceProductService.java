package com.ipacas.service;

import com.ipacas.dto.InsuranceProductDto;
import com.ipacas.entity.InsuranceProduct;
import com.ipacas.exception.ConflictException;
import com.ipacas.exception.ResourceNotFoundException;
import com.ipacas.repository.InsuranceProductRepository;
import com.ipacas.repository.PolicyRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@Transactional(readOnly = true)
public class InsuranceProductService {

    private final InsuranceProductRepository insuranceProductRepository;
    private final PolicyRepository policyRepository;

    public InsuranceProductService(InsuranceProductRepository insuranceProductRepository,
                                   PolicyRepository policyRepository) {
        this.insuranceProductRepository = insuranceProductRepository;
        this.policyRepository = policyRepository;
    }

    public List<InsuranceProductDto> findAll(String search, Boolean active, String insuranceType) {
        return insuranceProductRepository.search(normalize(search), active, normalize(insuranceType)).stream()
                .map(this::toDto)
                .toList();
    }

    public InsuranceProductDto findById(Long id) {
        InsuranceProduct product = insuranceProductRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insurance product not found with id: " + id));
        return toDto(product);
    }

    @Transactional
    public InsuranceProductDto create(InsuranceProductDto dto) {
        if (StringUtils.hasText(dto.getProductCode())
                && insuranceProductRepository.existsByProductCodeIgnoreCase(dto.getProductCode().trim())) {
            throw new ConflictException(
                    "An insurance product with code '" + dto.getProductCode().trim() + "' already exists.");
        }

        InsuranceProduct product = new InsuranceProduct();
        apply(product, dto);
        if (product.getActive() == null) {
            product.setActive(Boolean.TRUE);
        }

        return toDto(insuranceProductRepository.save(product));
    }

    @Transactional
    public InsuranceProductDto update(Long id, InsuranceProductDto dto) {
        InsuranceProduct product = insuranceProductRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insurance product not found with id: " + id));

        if (StringUtils.hasText(dto.getProductCode())
                && insuranceProductRepository.existsByProductCodeIgnoreCaseAndProductIdNot(
                        dto.getProductCode().trim(), id)) {
            throw new ConflictException(
                    "An insurance product with code '" + dto.getProductCode().trim() + "' already exists.");
        }

        apply(product, dto);
        if (dto.getActive() != null) {
            product.setActive(dto.getActive());
        }

        return toDto(insuranceProductRepository.save(product));
    }

    @Transactional
    public InsuranceProductDto updateStatus(Long id, boolean active) {
        InsuranceProduct product = insuranceProductRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insurance product not found with id: " + id));

        product.setActive(active);

        return toDto(insuranceProductRepository.save(product));
    }

    @Transactional
    public void delete(Long id) {
        InsuranceProduct product = insuranceProductRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insurance product not found with id: " + id));

        if (policyRepository.existsByProductProductId(id)) {
            throw new ConflictException(
                    "Cannot delete insurance product because it is referenced by existing policies. "
                            + "Deactivate the product instead.");
        }

        insuranceProductRepository.delete(product);
    }

    private void apply(InsuranceProduct product, InsuranceProductDto dto) {
        product.setProductCode(trimToNull(dto.getProductCode()));
        product.setProductName(trimToNull(dto.getProductName()));
        product.setInsuranceType(trimToNull(dto.getInsuranceType()));
        product.setDescription(trimToNull(dto.getDescription()));
        product.setBasePremium(dto.getBasePremium());
        if (dto.getActive() != null) {
            product.setActive(dto.getActive());
        }
    }

    private InsuranceProductDto toDto(InsuranceProduct product) {
        InsuranceProductDto dto = new InsuranceProductDto();
        dto.setProductId(product.getProductId());
        dto.setProductCode(product.getProductCode());
        dto.setProductName(product.getProductName());
        dto.setInsuranceType(product.getInsuranceType());
        dto.setDescription(product.getDescription());
        dto.setBasePremium(product.getBasePremium());
        dto.setActive(product.getActive());
        dto.setPolicyCount(product.getProductId() == null
                ? 0L
                : policyRepository.countByProductProductId(product.getProductId()));
        return dto;
    }

    private static String normalize(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
