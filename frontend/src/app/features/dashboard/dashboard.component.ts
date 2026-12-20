import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CLAIM_STATUSES,
  DashboardSummary,
  POLICY_STATUSES,
  VERIFICATION_STATUSES,
} from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { DashboardService } from '../../services/dashboard.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

interface StatusBarItem {
  status: string;
  label: string;
  count: number;
  percentage: number;
  barClass: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    PageHeaderComponent,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
  ],
  template: `
    <app-page-header
      title="Operations Dashboard"
      subtitle="Live overview of policies, claims, pending document verifications, and portfolio metrics."
    >
      <div class="d-flex flex-wrap gap-2">
        <a routerLink="/policies/new" class="btn btn-primary">
          <i class="bi bi-file-earmark-plus me-1"></i> Issue Policy
        </a>
        <a routerLink="/claims/new" class="btn btn-outline-primary">
          <i class="bi bi-clipboard-plus me-1"></i> Register Claim
        </a>
      </div>
    </app-page-header>

    <div *ngIf="errorMessage" class="mb-4">
      <app-alert-banner
        type="danger"
        [message]="errorMessage"
        (dismissed)="errorMessage = ''"
      ></app-alert-banner>
      <button type="button" class="btn btn-sm btn-outline-danger" (click)="loadSummary()">
        <i class="bi bi-arrow-clockwise me-1"></i> Retry
      </button>
    </div>

    <app-loading-spinner
      *ngIf="loading"
      message="Loading operations dashboard..."
    ></app-loading-spinner>

    <ng-container *ngIf="!loading && summary">
      <!-- KPI Summary Cards -->
      <div class="row g-3 mb-4">
        <div class="col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <span class="text-muted small text-uppercase fw-semibold">Active Policies</span>
                <span class="badge bg-primary-subtle text-primary rounded-2 p-2">
                  <i class="bi bi-shield-check fs-5"></i>
                </span>
              </div>
              <div class="fs-2 fw-bold mb-1">{{ summary.activePolicies }}</div>
              <div class="d-flex flex-wrap align-items-center gap-2 mt-auto pt-2 small">
                <span class="text-muted">Total: {{ summary.totalPolicies }}</span>
                <span
                  *ngIf="summary.expiringSoonPolicies > 0"
                  class="badge bg-warning-subtle text-warning-emphasis rounded-pill"
                >
                  {{ summary.expiringSoonPolicies }} expiring soon
                </span>
              </div>
              <a routerLink="/policies" class="stretched-link" aria-label="View policies"></a>
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <span class="text-muted small text-uppercase fw-semibold">Open Claims</span>
                <span class="badge bg-info-subtle text-info-emphasis rounded-2 p-2">
                  <i class="bi bi-clipboard2-pulse fs-5"></i>
                </span>
              </div>
              <div class="fs-2 fw-bold mb-1">{{ summary.openClaims }}</div>
              <div class="text-muted small mt-auto pt-2">
                <div>Total: {{ summary.totalClaims }} claims</div>
                <div class="mt-1">
                  Claimed:
                  <strong class="text-dark">{{
                    summary.totalClaimedAmount | currency: 'USD' : 'symbol' : '1.0-0'
                  }}</strong>
                  · Approved:
                  <strong class="text-success">{{
                    summary.totalApprovedAmount | currency: 'USD' : 'symbol' : '1.0-0'
                  }}</strong>
                </div>
              </div>
              <a routerLink="/claims" class="stretched-link" aria-label="View claims"></a>
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <span class="text-muted small text-uppercase fw-semibold">Pending Documents</span>
                <span class="badge bg-warning-subtle text-warning-emphasis rounded-2 p-2">
                  <i class="bi bi-file-earmark-medical fs-5"></i>
                </span>
              </div>
              <div class="fs-2 fw-bold mb-1">{{ summary.pendingDocumentsCount }}</div>
              <div class="text-muted small mt-auto pt-2">
                Awaiting verification or resubmission
                <div class="mt-1 fw-medium text-primary">Review document queue &rarr;</div>
              </div>
              <a routerLink="/documents" class="stretched-link" aria-label="Open documents queue"></a>
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <span class="text-muted small text-uppercase fw-semibold">Portfolio Master</span>
                <span class="badge bg-success-subtle text-success rounded-2 p-2">
                  <i class="bi bi-people fs-5"></i>
                </span>
              </div>
              <div class="row g-2 my-1">
                <div class="col-6">
                  <div class="fs-3 fw-bold lh-1">{{ summary.totalCustomers }}</div>
                  <a
                    routerLink="/customers"
                    class="small text-decoration-none text-muted"
                  >
                    Customers
                  </a>
                </div>
                <div class="col-6 border-start ps-3">
                  <div class="fs-3 fw-bold lh-1">{{ summary.activeProducts }}</div>
                  <a
                    routerLink="/products"
                    class="small text-decoration-none text-muted"
                  >
                    Active Products
                  </a>
                </div>
              </div>
              <div class="text-muted small mt-auto pt-2">
                {{ summary.totalProducts }} total configured products
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Status Distribution Cards -->
      <div class="row g-4 mb-4">
        <div class="col-lg-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
              <h5 class="card-title mb-0">
                <i class="bi bi-bar-chart-line text-primary me-2"></i>Claims by Status
              </h5>
              <span class="text-muted small">{{ summary.totalClaims }} total</span>
            </div>
            <div class="card-body">
              <div class="d-flex flex-column gap-3">
                <a
                  *ngFor="let item of claimStatusBars"
                  [routerLink]="['/claims']"
                  [queryParams]="{ status: item.status }"
                  class="text-decoration-none text-reset status-bar-link"
                >
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <div class="d-flex align-items-center gap-2">
                      <app-status-badge [status]="item.status"></app-status-badge>
                    </div>
                    <span class="badge rounded-pill bg-light text-dark border">
                      {{ item.count }} ({{ item.percentage | number: '1.0-0' }}%)
                    </span>
                  </div>
                  <div class="progress" style="height: 8px">
                    <div
                      class="progress-bar"
                      [ngClass]="item.barClass"
                      role="progressbar"
                      [style.width.%]="item.percentage"
                      [attr.aria-valuenow]="item.count"
                      aria-valuemin="0"
                      [attr.aria-valuemax]="summary.totalClaims || 1"
                    ></div>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div class="col-lg-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
              <h5 class="card-title mb-0">
                <i class="bi bi-pie-chart text-primary me-2"></i>Policies by Status
              </h5>
              <span class="text-muted small">{{ summary.totalPolicies }} total</span>
            </div>
            <div class="card-body">
              <div class="d-flex flex-column gap-3">
                <a
                  *ngFor="let item of policyStatusBars"
                  [routerLink]="['/policies']"
                  [queryParams]="{ status: item.status }"
                  class="text-decoration-none text-reset status-bar-link"
                >
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <div class="d-flex align-items-center gap-2">
                      <app-status-badge [status]="item.status"></app-status-badge>
                    </div>
                    <span class="badge rounded-pill bg-light text-dark border">
                      {{ item.count }} ({{ item.percentage | number: '1.0-0' }}%)
                    </span>
                  </div>
                  <div class="progress" style="height: 8px">
                    <div
                      class="progress-bar"
                      [ngClass]="item.barClass"
                      role="progressbar"
                      [style.width.%]="item.percentage"
                      [attr.aria-valuenow]="item.count"
                      aria-valuemin="0"
                      [attr.aria-valuemax]="summary.totalPolicies || 1"
                    ></div>
                  </div>
                </a>
              </div>

              <div class="mt-4 pt-3 border-top" *ngIf="documentStatusPills.length > 0">
                <div class="text-muted small fw-semibold text-uppercase mb-2">
                  Documents by Verification Status
                </div>
                <div class="d-flex flex-wrap gap-2">
                  <a
                    *ngFor="let docStat of documentStatusPills"
                    routerLink="/documents"
                    [queryParams]="{ verificationStatus: docStat.status }"
                    class="text-decoration-none badge bg-light text-dark border px-2 py-2 d-inline-flex align-items-center gap-2"
                  >
                    <app-status-badge [status]="docStat.status"></app-status-badge>
                    <span class="fw-bold">{{ docStat.count }}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Actionable Operations Tables -->
      <div class="row g-4 mb-4">
        <div class="col-xl-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
              <h5 class="card-title mb-0">
                <i class="bi bi-exclamation-circle text-warning me-2"></i>Pending / Rejected Documents Queue
              </h5>
              <a routerLink="/documents" class="btn btn-sm btn-outline-secondary">View All</a>
            </div>
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th>Document</th>
                    <th>Claim</th>
                    <th class="text-center">Status</th>
                    <th class="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let doc of summary.pendingDocuments">
                    <td>
                      <div class="fw-medium">{{ formatLabel(doc.documentType) }}</div>
                      <div class="text-muted small font-monospace">{{ doc.documentReference }}</div>
                    </td>
                    <td>
                      <a
                        [routerLink]="['/claims', doc.claimId]"
                        class="text-decoration-none font-monospace small fw-semibold"
                      >
                        {{ doc.claimNumber || ('Claim #' + doc.claimId) }}
                      </a>
                      <div *ngIf="doc.policyNumber" class="text-muted small">
                        {{ doc.policyNumber }}
                      </div>
                    </td>
                    <td class="text-center">
                      <app-status-badge [status]="doc.verificationStatus"></app-status-badge>
                    </td>
                    <td class="text-end">
                      <div class="btn-group btn-group-sm">
                        <a
                          [routerLink]="['/claims', doc.claimId]"
                          class="btn btn-outline-secondary"
                        >
                          Claim
                        </a>
                        <a
                          [routerLink]="['/documents', doc.documentId, 'edit']"
                          class="btn btn-outline-primary"
                        >
                          Review
                        </a>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="summary.pendingDocuments.length === 0">
                    <td colspan="4" class="text-center py-4 text-muted">
                      <i class="bi bi-check-circle text-success me-1"></i>
                      No pending or rejected documents in the queue.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="col-xl-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
              <h5 class="card-title mb-0">
                <i class="bi bi-calendar-event text-danger me-2"></i>Expiring Policies (Next 30 Days)
              </h5>
              <a
                routerLink="/policies"
                [queryParams]="{ status: 'ACTIVE' }"
                class="btn btn-sm btn-outline-secondary"
              >
                View Policies
              </a>
            </div>
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th>Policy</th>
                    <th>Customer</th>
                    <th>End Date</th>
                    <th class="text-center">Status</th>
                    <th class="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let policy of summary.expiringPolicies">
                    <td>
                      <a
                        [routerLink]="['/policies', policy.policyId]"
                        class="text-decoration-none font-monospace small fw-semibold"
                      >
                        {{ policy.policyNumber }}
                      </a>
                      <div *ngIf="policy.productName" class="text-muted small">
                        {{ policy.productName }}
                      </div>
                    </td>
                    <td>{{ policy.customerName || ('Customer #' + policy.customerId) }}</td>
                    <td class="text-nowrap">
                      <span class="fw-medium">{{ policy.endDate | date: 'mediumDate' }}</span>
                    </td>
                    <td class="text-center">
                      <app-status-badge [status]="policy.policyStatus"></app-status-badge>
                    </td>
                    <td class="text-end">
                      <a
                        [routerLink]="['/policies', policy.policyId]"
                        class="btn btn-sm btn-outline-primary"
                      >
                        View
                      </a>
                    </td>
                  </tr>
                  <tr *ngIf="summary.expiringPolicies.length === 0">
                    <td colspan="5" class="text-center py-4 text-muted">
                      <i class="bi bi-check-circle text-success me-1"></i>
                      No policies expiring in the next 30 days.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Claims -->
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
          <h5 class="card-title mb-0">
            <i class="bi bi-clock-history text-primary me-2"></i>Recent Claims
          </h5>
          <a routerLink="/claims" class="btn btn-sm btn-outline-secondary">View All Claims</a>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Claim #</th>
                <th>Policy</th>
                <th>Customer</th>
                <th>Claim Date</th>
                <th class="text-end">Claimed</th>
                <th class="text-end">Approved</th>
                <th class="text-center">Status</th>
                <th class="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let claim of summary.recentClaims">
                <td class="font-monospace small fw-semibold">
                  <a [routerLink]="['/claims', claim.claimId]" class="text-decoration-none">
                    {{ claim.claimNumber }}
                  </a>
                </td>
                <td class="font-monospace small">
                  <a [routerLink]="['/policies', claim.policyId]" class="text-decoration-none">
                    {{ claim.policyNumber || ('Policy #' + claim.policyId) }}
                  </a>
                </td>
                <td>{{ claim.customerName || '—' }}</td>
                <td class="text-nowrap">{{ claim.claimDate | date: 'mediumDate' }}</td>
                <td class="text-end">
                  {{ claim.claimedAmount | currency: 'USD' : 'symbol' : '1.2-2' }}
                </td>
                <td class="text-end">
                  {{
                    claim.approvedAmount != null
                      ? (claim.approvedAmount | currency: 'USD' : 'symbol' : '1.2-2')
                      : '—'
                  }}
                </td>
                <td class="text-center">
                  <app-status-badge [status]="claim.claimStatus"></app-status-badge>
                </td>
                <td class="text-end">
                  <a
                    [routerLink]="['/claims', claim.claimId]"
                    class="btn btn-sm btn-outline-secondary"
                  >
                    View
                  </a>
                </td>
              </tr>
              <tr *ngIf="summary.recentClaims.length === 0">
                <td colspan="8" class="text-center py-4 text-muted">
                  No recent claims recorded.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
  `,
  styles: [
    `
      .status-bar-link:hover .progress {
        opacity: 0.85;
      }
      .status-bar-link:hover .badge {
        border-color: var(--bs-primary) !important;
      }
    `,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  summary: DashboardSummary | null = null;
  claimStatusBars: StatusBarItem[] = [];
  policyStatusBars: StatusBarItem[] = [];
  documentStatusPills: Array<{ status: string; count: number }> = [];

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading = true;
    this.errorMessage = '';
    this.dashboardService.getSummary().subscribe({
      next: (data: DashboardSummary) => {
        this.summary = data;
        this.buildStatusBars(data);
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      },
    });
  }

  private buildStatusBars(data: DashboardSummary): void {
    const claimsMap = data.claimsByStatus ?? {};
    const totalClaims =
      data.totalClaims || Object.values(claimsMap).reduce((sum, n) => sum + n, 0);

    this.claimStatusBars = CLAIM_STATUSES.map((status) => {
      const count = claimsMap[status] ?? 0;
      return {
        status,
        label: this.formatLabel(status),
        count,
        percentage: totalClaims > 0 ? (count / totalClaims) * 100 : 0,
        barClass: this.getClaimBarClass(status),
      };
    });

    const policiesMap = data.policiesByStatus ?? {};
    const totalPolicies =
      data.totalPolicies || Object.values(policiesMap).reduce((sum, n) => sum + n, 0);

    this.policyStatusBars = POLICY_STATUSES.map((status) => {
      const count = policiesMap[status] ?? 0;
      return {
        status,
        label: this.formatLabel(status),
        count,
        percentage: totalPolicies > 0 ? (count / totalPolicies) * 100 : 0,
        barClass: this.getPolicyBarClass(status),
      };
    });

    const docsMap = data.documentsByStatus ?? {};
    this.documentStatusPills = VERIFICATION_STATUSES.map((status) => ({
      status,
      count: docsMap[status] ?? 0,
    }));
  }

  private getClaimBarClass(status: string): string {
    switch (status) {
      case 'APPROVED':
        return 'bg-success';
      case 'REJECTED':
        return 'bg-danger';
      case 'PENDING_DOCUMENTS':
        return 'bg-warning';
      case 'UNDER_REVIEW':
        return 'bg-info';
      case 'CLOSED':
        return 'bg-secondary';
      default:
        return 'bg-primary';
    }
  }

  private getPolicyBarClass(status: string): string {
    switch (status) {
      case 'ACTIVE':
        return 'bg-success';
      case 'RENEWED':
        return 'bg-info';
      case 'EXPIRED':
        return 'bg-warning';
      case 'CANCELLED':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  }

  formatLabel(value: string): string {
    return value
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
