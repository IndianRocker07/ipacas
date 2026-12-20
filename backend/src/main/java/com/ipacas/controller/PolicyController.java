package com.ipacas.controller;

import com.ipacas.dto.PolicyDto;
import com.ipacas.dto.PolicyRenewalRequest;
import com.ipacas.entity.PolicyStatus;
import com.ipacas.service.PolicyService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/policies")
public class PolicyController {

    private final PolicyService policyService;

    public PolicyController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @GetMapping
    public ResponseEntity<List<PolicyDto>> findAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) PolicyStatus status,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) Long productId) {
        return ResponseEntity.ok(policyService.findAll(search, status, customerId, productId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PolicyDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(policyService.findById(id));
    }

    @PostMapping
    public ResponseEntity<PolicyDto> create(@Valid @RequestBody PolicyDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(policyService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PolicyDto> update(@PathVariable Long id,
                                            @Valid @RequestBody PolicyDto dto) {
        return ResponseEntity.ok(policyService.update(id, dto));
    }

    @PostMapping("/{id}/renew")
    public ResponseEntity<PolicyDto> renew(@PathVariable Long id,
                                           @Valid @RequestBody PolicyRenewalRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(policyService.renew(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        policyService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
