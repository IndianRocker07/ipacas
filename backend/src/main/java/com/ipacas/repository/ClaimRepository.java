package com.ipacas.repository;

import com.ipacas.entity.Claim;
import com.ipacas.entity.ClaimStatus;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ClaimRepository extends JpaRepository<Claim, Long> {

    boolean existsByClaimNumberIgnoreCase(String claimNumber);

    boolean existsByClaimNumberIgnoreCaseAndClaimIdNot(String claimNumber, Long claimId);

    boolean existsByPolicyPolicyId(Long policyId);

    long countByPolicyPolicyId(Long policyId);

    long countByClaimStatus(ClaimStatus status);

    @Query("SELECT cl FROM Claim cl JOIN FETCH cl.policy p JOIN FETCH p.customer WHERE cl.claimId = :id")
    Optional<Claim> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT cl FROM Claim cl JOIN FETCH cl.policy p JOIN FETCH p.customer ORDER BY cl.claimDate DESC, cl.claimId DESC")
    List<Claim> findAllRecentWithDetails();

    @Query("SELECT COALESCE(SUM(c.claimedAmount), 0) FROM Claim c")
    BigDecimal sumClaimedAmount();

    @Query("SELECT COALESCE(SUM(c.approvedAmount), 0) FROM Claim c")
    BigDecimal sumApprovedAmount();

    @Query("SELECT cl FROM Claim cl JOIN FETCH cl.policy p JOIN FETCH p.customer c WHERE (:term IS NULL OR LOWER(cl.claimNumber) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(p.policyNumber) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(c.fullName) LIKE LOWER(CONCAT('%', :term, '%'))) AND (:status IS NULL OR cl.claimStatus = :status) AND (:policyId IS NULL OR p.policyId = :policyId) ORDER BY cl.claimId DESC")
    List<Claim> search(
            @Param("term") String term,
            @Param("status") ClaimStatus status,
            @Param("policyId") Long policyId);
}
