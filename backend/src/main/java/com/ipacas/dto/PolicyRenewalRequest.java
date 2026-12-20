package com.ipacas.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public class PolicyRenewalRequest {

    @NotBlank(message = "New policy number is required")
    @Size(max = 40, message = "New policy number must not exceed 40 characters")
    private String newPolicyNumber;

    @NotNull(message = "Start date is required")
    private LocalDate startDate;

    @NotNull(message = "End date is required")
    private LocalDate endDate;

    @NotNull(message = "Premium amount is required")
    @DecimalMin(value = "0.01", message = "Premium amount must be greater than zero")
    private BigDecimal premiumAmount;

    @NotNull(message = "Sum insured is required")
    @DecimalMin(value = "0.01", message = "Sum insured must be greater than zero")
    private BigDecimal sumInsured;

    public PolicyRenewalRequest() {
    }

    public String getNewPolicyNumber() {
        return newPolicyNumber;
    }

    public void setNewPolicyNumber(String newPolicyNumber) {
        this.newPolicyNumber = newPolicyNumber;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public BigDecimal getPremiumAmount() {
        return premiumAmount;
    }

    public void setPremiumAmount(BigDecimal premiumAmount) {
        this.premiumAmount = premiumAmount;
    }

    public BigDecimal getSumInsured() {
        return sumInsured;
    }

    public void setSumInsured(BigDecimal sumInsured) {
        this.sumInsured = sumInsured;
    }
}
