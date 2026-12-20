package com.ipacas.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class DashboardSummaryDto {

    private long totalCustomers;
    private long totalProducts;
    private long activeProducts;
    private long totalPolicies;
    private long activePolicies;
    private long expiringSoonPolicies;
    private long totalClaims;
    private long openClaims;
    private BigDecimal totalClaimedAmount;
    private BigDecimal totalApprovedAmount;
    private long pendingDocumentsCount;
    private Map<String, Long> policiesByStatus;
    private Map<String, Long> claimsByStatus;
    private Map<String, Long> documentsByStatus;
    private List<ClaimDto> recentClaims;
    private List<ClaimDocumentDto> pendingDocuments;
    private List<PolicyDto> expiringPolicies;

    public DashboardSummaryDto() {
    }

    public long getTotalCustomers() {
        return totalCustomers;
    }

    public void setTotalCustomers(long totalCustomers) {
        this.totalCustomers = totalCustomers;
    }

    public long getTotalProducts() {
        return totalProducts;
    }

    public void setTotalProducts(long totalProducts) {
        this.totalProducts = totalProducts;
    }

    public long getActiveProducts() {
        return activeProducts;
    }

    public void setActiveProducts(long activeProducts) {
        this.activeProducts = activeProducts;
    }

    public long getTotalPolicies() {
        return totalPolicies;
    }

    public void setTotalPolicies(long totalPolicies) {
        this.totalPolicies = totalPolicies;
    }

    public long getActivePolicies() {
        return activePolicies;
    }

    public void setActivePolicies(long activePolicies) {
        this.activePolicies = activePolicies;
    }

    public long getExpiringSoonPolicies() {
        return expiringSoonPolicies;
    }

    public void setExpiringSoonPolicies(long expiringSoonPolicies) {
        this.expiringSoonPolicies = expiringSoonPolicies;
    }

    public long getTotalClaims() {
        return totalClaims;
    }

    public void setTotalClaims(long totalClaims) {
        this.totalClaims = totalClaims;
    }

    public long getOpenClaims() {
        return openClaims;
    }

    public void setOpenClaims(long openClaims) {
        this.openClaims = openClaims;
    }

    public BigDecimal getTotalClaimedAmount() {
        return totalClaimedAmount;
    }

    public void setTotalClaimedAmount(BigDecimal totalClaimedAmount) {
        this.totalClaimedAmount = totalClaimedAmount;
    }

    public BigDecimal getTotalApprovedAmount() {
        return totalApprovedAmount;
    }

    public void setTotalApprovedAmount(BigDecimal totalApprovedAmount) {
        this.totalApprovedAmount = totalApprovedAmount;
    }

    public long getPendingDocumentsCount() {
        return pendingDocumentsCount;
    }

    public void setPendingDocumentsCount(long pendingDocumentsCount) {
        this.pendingDocumentsCount = pendingDocumentsCount;
    }

    public Map<String, Long> getPoliciesByStatus() {
        return policiesByStatus;
    }

    public void setPoliciesByStatus(Map<String, Long> policiesByStatus) {
        this.policiesByStatus = policiesByStatus;
    }

    public Map<String, Long> getClaimsByStatus() {
        return claimsByStatus;
    }

    public void setClaimsByStatus(Map<String, Long> claimsByStatus) {
        this.claimsByStatus = claimsByStatus;
    }

    public Map<String, Long> getDocumentsByStatus() {
        return documentsByStatus;
    }

    public void setDocumentsByStatus(Map<String, Long> documentsByStatus) {
        this.documentsByStatus = documentsByStatus;
    }

    public List<ClaimDto> getRecentClaims() {
        return recentClaims;
    }

    public void setRecentClaims(List<ClaimDto> recentClaims) {
        this.recentClaims = recentClaims;
    }

    public List<ClaimDocumentDto> getPendingDocuments() {
        return pendingDocuments;
    }

    public void setPendingDocuments(List<ClaimDocumentDto> pendingDocuments) {
        this.pendingDocuments = pendingDocuments;
    }

    public List<PolicyDto> getExpiringPolicies() {
        return expiringPolicies;
    }

    public void setExpiringPolicies(List<PolicyDto> expiringPolicies) {
        this.expiringPolicies = expiringPolicies;
    }
}
