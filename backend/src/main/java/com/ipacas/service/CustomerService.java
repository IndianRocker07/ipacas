package com.ipacas.service;

import com.ipacas.dto.CustomerDto;
import com.ipacas.entity.Customer;
import com.ipacas.exception.BusinessRuleException;
import com.ipacas.exception.ConflictException;
import com.ipacas.exception.ResourceNotFoundException;
import com.ipacas.repository.CustomerRepository;
import com.ipacas.repository.PolicyRepository;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@Transactional(readOnly = true)
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final PolicyRepository policyRepository;

    public CustomerService(CustomerRepository customerRepository, PolicyRepository policyRepository) {
        this.customerRepository = customerRepository;
        this.policyRepository = policyRepository;
    }

    public List<CustomerDto> findAll(String search) {
        return customerRepository.search(normalize(search)).stream()
                .map(this::toDto)
                .toList();
    }

    public CustomerDto findById(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + id));
        return toDto(customer);
    }

    @Transactional
    public CustomerDto create(CustomerDto dto) {
        validateDateOfBirth(dto.getDateOfBirth());

        if (StringUtils.hasText(dto.getCustomerCode())
                && customerRepository.existsByCustomerCodeIgnoreCase(dto.getCustomerCode().trim())) {
            throw new ConflictException("A customer with code '" + dto.getCustomerCode().trim() + "' already exists.");
        }
        if (StringUtils.hasText(dto.getEmail())
                && customerRepository.existsByEmailIgnoreCase(dto.getEmail().trim())) {
            throw new ConflictException("A customer with email '" + dto.getEmail().trim() + "' already exists.");
        }

        Customer customer = new Customer();
        apply(customer, dto);

        return toDto(customerRepository.save(customer));
    }

    @Transactional
    public CustomerDto update(Long id, CustomerDto dto) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + id));

        validateDateOfBirth(dto.getDateOfBirth());

        if (StringUtils.hasText(dto.getCustomerCode())
                && customerRepository.existsByCustomerCodeIgnoreCaseAndCustomerIdNot(dto.getCustomerCode().trim(), id)) {
            throw new ConflictException("A customer with code '" + dto.getCustomerCode().trim() + "' already exists.");
        }
        if (StringUtils.hasText(dto.getEmail())
                && customerRepository.existsByEmailIgnoreCaseAndCustomerIdNot(dto.getEmail().trim(), id)) {
            throw new ConflictException("A customer with email '" + dto.getEmail().trim() + "' already exists.");
        }

        apply(customer, dto);

        return toDto(customerRepository.save(customer));
    }

    @Transactional
    public void delete(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + id));

        if (policyRepository.existsByCustomerCustomerId(id)) {
            throw new ConflictException(
                    "Cannot delete customer because associated policies exist. Cancel or remove policies first.");
        }

        customerRepository.delete(customer);
    }

    private void validateDateOfBirth(LocalDate dateOfBirth) {
        if (dateOfBirth != null && !dateOfBirth.isBefore(LocalDate.now())) {
            throw new BusinessRuleException("dateOfBirth", "Date of birth must be in the past.");
        }
    }

    private void apply(Customer customer, CustomerDto dto) {
        customer.setCustomerCode(trimToNull(dto.getCustomerCode()));
        customer.setFullName(trimToNull(dto.getFullName()));
        customer.setDateOfBirth(dto.getDateOfBirth());
        customer.setPhone(trimToNull(dto.getPhone()));
        customer.setEmail(trimToNull(dto.getEmail()));
        customer.setAddress(trimToNull(dto.getAddress()));
    }

    private CustomerDto toDto(Customer customer) {
        CustomerDto dto = new CustomerDto();
        dto.setCustomerId(customer.getCustomerId());
        dto.setCustomerCode(customer.getCustomerCode());
        dto.setFullName(customer.getFullName());
        dto.setDateOfBirth(customer.getDateOfBirth());
        dto.setPhone(customer.getPhone());
        dto.setEmail(customer.getEmail());
        dto.setAddress(customer.getAddress());
        dto.setPolicyCount(customer.getCustomerId() == null
                ? 0L
                : policyRepository.countByCustomerCustomerId(customer.getCustomerId()));
        return dto;
    }

    private static String normalize(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
