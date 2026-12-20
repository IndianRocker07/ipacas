package com.ipacas.repository;

import com.ipacas.entity.Policy;
import com.ipacas.entity.PolicyStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface PolicyRepository extends JpaRepository<Policy, Long> {

    boolean existsByPolicyNumberIgnoreCase(String policyNumber);

    boolean existsByPolicyNumberIgnoreCaseAndPolicyIdNot(String policyNumber, Long policyId);

    boolean existsByCustomerCustomerId(Long customerId);

    boolean existsByProductProductId(Long productId);

    long countByCustomerCustomerId(Long customerId);

    long countByProductProductId(Long productId);

    long countByPolicyStatus(PolicyStatus status);

    @Query("SELECT p FROM Policy p JOIN FETCH p.customer JOIN FETCH p.product WHERE p.policyId = :id")
    Optional<Policy> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT p FROM Policy p JOIN FETCH p.customer JOIN FETCH p.product WHERE p.policyStatus = :status AND p.endDate BETWEEN :fromDate AND :toDate ORDER BY p.endDate ASC")
    List<Policy> findExpiringPolicies(
            @Param("status") PolicyStatus status,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    @Query("SELECT p FROM Policy p JOIN FETCH p.customer c JOIN FETCH p.product pr WHERE (:term IS NULL OR LOWER(p.policyNumber) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(c.fullName) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(pr.productName) LIKE LOWER(CONCAT('%', :term, '%'))) AND (:status IS NULL OR p.policyStatus = :status) AND (:customerId IS NULL OR c.customerId = :customerId) AND (:productId IS NULL OR pr.productId = :productId) ORDER BY p.policyId DESC")
    List<Policy> search(
            @Param("term") String term,
            @Param("status") PolicyStatus status,
            @Param("customerId") Long customerId,
            @Param("productId") Long productId);
}
