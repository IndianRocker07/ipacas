package com.ipacas.repository;

import com.ipacas.entity.InsuranceProduct;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface InsuranceProductRepository extends JpaRepository<InsuranceProduct, Long> {

    boolean existsByProductCodeIgnoreCase(String productCode);

    boolean existsByProductCodeIgnoreCaseAndProductIdNot(String productCode, Long productId);

    long countByActiveTrue();

    @Query("SELECT p FROM InsuranceProduct p WHERE (:term IS NULL OR LOWER(p.productCode) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(p.productName) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(p.insuranceType) LIKE LOWER(CONCAT('%', :term, '%'))) AND (:active IS NULL OR p.active = :active) AND (:insuranceType IS NULL OR LOWER(p.insuranceType) = LOWER(:insuranceType)) ORDER BY p.productId DESC")
    List<InsuranceProduct> search(
            @Param("term") String term,
            @Param("active") Boolean active,
            @Param("insuranceType") String insuranceType);
}
