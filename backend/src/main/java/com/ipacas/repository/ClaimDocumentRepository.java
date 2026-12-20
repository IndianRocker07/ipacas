package com.ipacas.repository;

import com.ipacas.entity.ClaimDocument;
import com.ipacas.entity.VerificationStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ClaimDocumentRepository extends JpaRepository<ClaimDocument, Long> {

    boolean existsByClaimClaimId(Long claimId);

    long countByClaimClaimId(Long claimId);

    long countByClaimClaimIdAndVerificationStatusIn(
            Long claimId, Collection<VerificationStatus> statuses);

    long countByVerificationStatus(VerificationStatus status);

    @Query("SELECT d FROM ClaimDocument d JOIN FETCH d.claim cl JOIN FETCH cl.policy WHERE d.documentId = :id")
    Optional<ClaimDocument> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT d FROM ClaimDocument d JOIN FETCH d.claim cl JOIN FETCH cl.policy WHERE d.verificationStatus IN :statuses ORDER BY d.documentId DESC")
    List<ClaimDocument> findByVerificationStatusInWithDetails(
            @Param("statuses") Collection<VerificationStatus> statuses);

    @Query("SELECT d FROM ClaimDocument d JOIN FETCH d.claim cl JOIN FETCH cl.policy p WHERE (:term IS NULL OR LOWER(d.documentType) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(d.documentReference) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(cl.claimNumber) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(p.policyNumber) LIKE LOWER(CONCAT('%', :term, '%'))) AND (:claimId IS NULL OR cl.claimId = :claimId) AND (:verificationStatus IS NULL OR d.verificationStatus = :verificationStatus) ORDER BY d.documentId DESC")
    List<ClaimDocument> search(
            @Param("term") String term,
            @Param("claimId") Long claimId,
            @Param("verificationStatus") VerificationStatus verificationStatus);
}
