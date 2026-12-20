package com.ipacas.controller;

import com.ipacas.dto.ClaimDto;
import com.ipacas.entity.ClaimStatus;
import com.ipacas.service.ClaimService;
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
@RequestMapping("/api/claims")
public class ClaimController {

    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @GetMapping
    public ResponseEntity<List<ClaimDto>> findAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) ClaimStatus status,
            @RequestParam(required = false) Long policyId) {
        return ResponseEntity.ok(claimService.findAll(search, status, policyId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClaimDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(claimService.findById(id));
    }

    @PostMapping
    public ResponseEntity<ClaimDto> create(@Valid @RequestBody ClaimDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(claimService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClaimDto> update(@PathVariable Long id,
                                           @Valid @RequestBody ClaimDto dto) {
        return ResponseEntity.ok(claimService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        claimService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
