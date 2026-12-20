package com.ipacas.controller;

import com.ipacas.dto.InsuranceProductDto;
import com.ipacas.dto.ProductStatusRequest;
import com.ipacas.service.InsuranceProductService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/insurance-products")
public class InsuranceProductController {

    private final InsuranceProductService insuranceProductService;

    public InsuranceProductController(InsuranceProductService insuranceProductService) {
        this.insuranceProductService = insuranceProductService;
    }

    @GetMapping
    public ResponseEntity<List<InsuranceProductDto>> findAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String insuranceType) {
        return ResponseEntity.ok(insuranceProductService.findAll(search, active, insuranceType));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InsuranceProductDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(insuranceProductService.findById(id));
    }

    @PostMapping
    public ResponseEntity<InsuranceProductDto> create(@Valid @RequestBody InsuranceProductDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(insuranceProductService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<InsuranceProductDto> update(@PathVariable Long id,
                                                      @Valid @RequestBody InsuranceProductDto dto) {
        return ResponseEntity.ok(insuranceProductService.update(id, dto));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<InsuranceProductDto> updateStatus(@PathVariable Long id,
                                                            @Valid @RequestBody ProductStatusRequest request) {
        return ResponseEntity.ok(insuranceProductService.updateStatus(id, Boolean.TRUE.equals(request.getActive())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        insuranceProductService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
