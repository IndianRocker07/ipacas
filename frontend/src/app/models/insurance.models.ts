export type PolicyStatus = 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'RENEWED';

export type ClaimStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'PENDING_DOCUMENTS'
  | 'APPROVED'
  | 'REJECTED'
  | 'CLOSED';

export type VerificationStatus = 'PENDING' | 'RECEIVED' | 'VERIFIED' | 'REJECTED';

export const POLICY_STATUSES: PolicyStatus[] = [
  'DRAFT',
  'ACTIVE',
  'EXPIRED',
  'CANCELLED',
  'RENEWED'
];

export const CLAIM_STATUSES: ClaimStatus[] = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'PENDING_DOCUMENTS',
  'APPROVED',
  'REJECTED',
  'CLOSED'
];

export const VERIFICATION_STATUSES: VerificationStatus[] = [
  'PENDING',
  'RECEIVED',
  'VERIFIED',
  'REJECTED'
];

export const INSURANCE_TYPES: string[] = [
  'AUTO',
  'HEALTH',
  'HOME',
  'LIFE',
  'PROPERTY',
  'TRAVEL',
  'COMMERCIAL'
];

export const DOCUMENT_TYPES: string[] = [
  'POLICY_COPY',
  'CLAIM_FORM',
  'ID_PROOF',
  'INCIDENT_REPORT',
  'MEDICAL_BILL',
  'REPAIR_ESTIMATE',
  'PHOTOGRAPH',
  'OTHER'
];

export interface Customer {
  customerId: number;
  customerCode: string;
  fullName: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  address: string;
  policyCount?: number;
}

export type CustomerPayload = Omit<Customer, 'customerId' | 'policyCount'>;

export interface InsuranceProduct {
  productId: number;
  productCode: string;
  productName: string;
  insuranceType: string;
  description?: string | null;
  basePremium: number;
  active: boolean;
  policyCount?: number;
}

export type InsuranceProductPayload = Omit<InsuranceProduct, 'productId' | 'policyCount'>;

export interface Policy {
  policyId: number;
  policyNumber: string;
  customerId: number;
  customerName?: string;
  customerCode?: string;
  productId: number;
  productName?: string;
  productCode?: string;
  insuranceType?: string;
  startDate: string;
  endDate: string;
  premiumAmount: number;
  sumInsured: number;
  policyStatus: PolicyStatus;
  claimCount?: number;
}

export interface PolicyPayload {
  policyNumber: string;
  customerId: number;
  productId: number;
  startDate: string;
  endDate: string;
  premiumAmount: number;
  sumInsured: number;
  policyStatus: PolicyStatus;
}

export interface PolicyRenewalPayload {
  newPolicyNumber: string;
  startDate: string;
  endDate: string;
  premiumAmount: number;
  sumInsured: number;
}

export interface Claim {
  claimId: number;
  claimNumber: string;
  policyId: number;
  policyNumber?: string;
  customerName?: string;
  policyStartDate?: string;
  policyEndDate?: string;
  sumInsured?: number;
  incidentDate: string;
  claimDate: string;
  claimedAmount: number;
  approvedAmount?: number | null;
  claimStatus: ClaimStatus;
  remarks?: string | null;
  documentCount?: number;
  pendingDocumentCount?: number;
}

export interface ClaimPayload {
  claimNumber: string;
  policyId: number;
  incidentDate: string;
  claimDate: string;
  claimedAmount: number;
  approvedAmount?: number | null;
  claimStatus: ClaimStatus;
  remarks?: string | null;
}

export interface ClaimDocument {
  documentId: number;
  claimId: number;
  claimNumber?: string;
  policyNumber?: string;
  documentType: string;
  documentReference: string;
  receivedDate?: string | null;
  verificationStatus: VerificationStatus;
  remarks?: string | null;
}

export interface ClaimDocumentPayload {
  claimId: number;
  documentType: string;
  documentReference: string;
  receivedDate?: string | null;
  verificationStatus: VerificationStatus;
  remarks?: string | null;
}

export interface DashboardSummary {
  totalCustomers: number;
  totalProducts: number;
  activeProducts: number;
  totalPolicies: number;
  activePolicies: number;
  expiringSoonPolicies: number;
  totalClaims: number;
  openClaims: number;
  totalClaimedAmount: number;
  totalApprovedAmount: number;
  pendingDocumentsCount: number;
  policiesByStatus: Record<string, number>;
  claimsByStatus: Record<string, number>;
  documentsByStatus: Record<string, number>;
  recentClaims: Claim[];
  pendingDocuments: ClaimDocument[];
  expiringPolicies: Policy[];
}

export interface ApiError {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}
