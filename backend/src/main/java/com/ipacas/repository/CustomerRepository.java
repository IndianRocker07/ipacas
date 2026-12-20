package com.ipacas.repository;

import com.ipacas.entity.Customer;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {

    boolean existsByCustomerCodeIgnoreCase(String customerCode);

    boolean existsByCustomerCodeIgnoreCaseAndCustomerIdNot(String customerCode, Long customerId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndCustomerIdNot(String email, Long customerId);

    @Query("SELECT c FROM Customer c WHERE (:term IS NULL OR LOWER(c.customerCode) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(c.fullName) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(c.email) LIKE LOWER(CONCAT('%', :term, '%')) OR LOWER(c.phone) LIKE LOWER(CONCAT('%', :term, '%'))) ORDER BY c.customerId DESC")
    List<Customer> search(@Param("term") String term);
}
