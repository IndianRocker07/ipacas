package com.ipacas.controller;

import com.ipacas.dto.ClaimDocumentDto;
import com.ipacas.entity.VerificationStatus;
import com.ipacas.service.ClaimDocumentService;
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
@RequestMapping("/api/claim-documents")
public class ClaimDocumentController {

    private final ClaimDocumentService claimDocumentService;

    public ClaimDocumentController(ClaimDocumentService claimDocumentService) {
        this.claimDocumentService = claimDocumentService;
    }

    @GetMapping
    public ResponseEntity<List<ClaimDocumentDto>> findAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long claimId,
            @RequestParam(required = false) VerificationStatus verificationStatus) {
        return ResponseEntity.ok(claimDocumentService.findAll(search, claimId, verificationStatus));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClaimDocumentDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(claimDocumentService.findById(id));
    }

    @PostMapping
    public ResponseEntity<ClaimDocumentDto> create(@Valid @RequestBody ClaimDocumentDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(claimDocumentService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClaimDocumentDto> update(@PathVariable Long id,
                                                   @Valid @RequestBody ClaimDocumentDto dto) {
        return ResponseEntity.ok(claimDocumentService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        claimDocumentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
