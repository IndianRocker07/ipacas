package com.ipacas.service;

import com.ipacas.dto.ClaimDocumentDto;
import com.ipacas.entity.Claim;
import com.ipacas.entity.ClaimDocument;
import com.ipacas.entity.VerificationStatus;
import com.ipacas.exception.ResourceNotFoundException;
import com.ipacas.repository.ClaimDocumentRepository;
import com.ipacas.repository.ClaimRepository;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@Transactional(readOnly = true)
public class ClaimDocumentService {

    private final ClaimDocumentRepository claimDocumentRepository;
    private final ClaimRepository claimRepository;

    public ClaimDocumentService(ClaimDocumentRepository claimDocumentRepository,
                                ClaimRepository claimRepository) {
        this.claimDocumentRepository = claimDocumentRepository;
        this.claimRepository = claimRepository;
    }

    public List<ClaimDocumentDto> findAll(String search, Long claimId, VerificationStatus verificationStatus) {
        return claimDocumentRepository.search(normalize(search), claimId, verificationStatus).stream()
                .map(this::toDto)
                .toList();
    }

    public ClaimDocumentDto findById(Long id) {
        return toDto(load(id));
    }

    @Transactional
    public ClaimDocumentDto create(ClaimDocumentDto dto) {
        Claim claim = loadClaim(dto.getClaimId());

        ClaimDocument document = new ClaimDocument();
        document.setClaim(claim);
        document.setDocumentType(trimToNull(dto.getDocumentType()));
        document.setDocumentReference(trimToNull(dto.getDocumentReference()));
        document.setRemarks(trimToNull(dto.getRemarks()));
        document.setVerificationStatus(
                dto.getVerificationStatus() == null ? VerificationStatus.PENDING : dto.getVerificationStatus());
        document.setReceivedDate(dto.getReceivedDate());

        if (document.getVerificationStatus() == VerificationStatus.VERIFIED
                && document.getReceivedDate() == null) {
            document.setReceivedDate(LocalDate.now());
        }

        return toDto(claimDocumentRepository.save(document));
    }

    @Transactional
    public ClaimDocumentDto update(Long id, ClaimDocumentDto dto) {
        ClaimDocument document = load(id);

        if (dto.getClaimId() != null) {
            document.setClaim(loadClaim(dto.getClaimId()));
        }
        if (dto.getDocumentType() != null) {
            document.setDocumentType(trimToNull(dto.getDocumentType()));
        }
        if (dto.getDocumentReference() != null) {
            document.setDocumentReference(trimToNull(dto.getDocumentReference()));
        }
        if (dto.getRemarks() != null) {
            document.setRemarks(trimToNull(dto.getRemarks()));
        }
        if (dto.getReceivedDate() != null) {
            document.setReceivedDate(dto.getReceivedDate());
        }
        if (dto.getVerificationStatus() != null) {
            document.setVerificationStatus(dto.getVerificationStatus());
        }

        if (document.getVerificationStatus() == VerificationStatus.VERIFIED
                && document.getReceivedDate() == null) {
            document.setReceivedDate(LocalDate.now());
        }

        return toDto(claimDocumentRepository.save(document));
    }

    @Transactional
    public void delete(Long id) {
        ClaimDocument document = load(id);
        claimDocumentRepository.delete(document);
    }

    private ClaimDocument load(Long id) {
        return claimDocumentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Claim document not found with id: " + id));
    }

    private Claim loadClaim(Long claimId) {
        if (claimId == null) {
            throw new ResourceNotFoundException("Claim not found.");
        }
        return claimRepository.findByIdWithDetails(claimId)
                .orElseThrow(() -> new ResourceNotFoundException("Claim not found with id: " + claimId));
    }

    private ClaimDocumentDto toDto(ClaimDocument document) {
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

    private static String normalize(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
