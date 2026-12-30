import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { POLICY_STATUSES, Policy } from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { PolicyService } from '../../services/policy.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-policy-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
    AlertBannerComponent,
    PageHeaderComponent
  ],
  template: `
    <app-page-header title="Policies" subtitle="Issue, renew and track insurance policies.">
      <a class="btn btn-primary rounded-pill px-3" routerLink="/policies/new">
        <i class="bi bi-plus-lg"></i>New Policy
      </a>
    </app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>
    <app-alert-banner type="success" [message]="successMessage" (dismissed)="successMessage = null"></app-alert-banner>

    <div class="bento-grid mb-3">
      <div class="bento-span-3">
        <div class="bento-card bento-card-hover bento-mint bento-kpi h-100">
          <div class="d-flex justify-content-between align-items-start">
            <span class="bento-kpi-label">Active Policies</span>
            <span class="bento-icon-chip chip-mint"><i class="bi bi-shield-check"></i></span>
          </div>
          <div class="bento-kpi-value tabular-nums">{{ activeCount }}</div>
          <div class="bento-kpi-meta">
            {{ draftCount }} draft · {{ activeShare }}% of loaded
          </div>
        </div>
      </div>

      <div class="bento-span-3">
        <div class="bento-card bento-card-hover bento-lavender bento-kpi h-100">
          <div class="d-flex justify-content-between align-items-start">
            <span class="bento-kpi-label">Total Policies</span>
            <span class="bento-icon-chip chip-lavender"><i class="bi bi-file-earmark-text"></i></span>
          </div>
          <div class="bento-kpi-value tabular-nums">{{ policies.length }}</div>
          <div class="bento-kpi-meta">
            {{ totalClaimsCount }} linked {{ totalClaimsCount === 1 ? 'claim' : 'claims' }}
          </div>
        </div>
      </div>

      <div class="bento-span-3">
        <div class="bento-card bento-card-hover bento-butter bento-kpi h-100">
          <div class="d-flex justify-content-between align-items-start">
            <span class="bento-kpi-label">Total Sum Insured</span>
            <span class="bento-icon-chip chip-butter"><i class="bi bi-cash-stack"></i></span>
          </div>
          <div class="bento-kpi-value tabular-nums">{{ totalSumInsured | currency: 'INR' : 'symbol' : '1.0-0' }}</div>
          <div class="bento-kpi-meta tabular-nums">
            Premium: {{ totalPremium | currency: 'INR' : 'symbol' : '1.0-0' }}
          </div>
        </div>
      </div>

      <div class="bento-span-3">
        <div class="bento-card bento-card-hover bento-coral bento-kpi h-100">
          <div class="d-flex justify-content-between align-items-start">
            <span class="bento-kpi-label">Expired / Cancelled</span>
            <span class="bento-icon-chip chip-coral"><i class="bi bi-clock-history"></i></span>
          </div>
          <div class="bento-kpi-value tabular-nums">{{ expiredCancelledCount }}</div>
          <div class="bento-kpi-meta">
            {{ expiredCount }} exp · {{ cancelledCount }} canc · {{ renewedCount }} ren
          </div>
        </div>
      </div>
    </div>

    <div class="bento-card bento-filter-bar mb-3">
      <div class="row g-2 align-items-end">
        <div class="col-md-6">
          <label class="detail-label d-block" for="policySearch">Search</label>
          <div class="input-group glass-input-group">
            <span class="input-group-text"><i class="bi bi-search text-muted"></i></span>
            <input
              id="policySearch"
              type="text"
              class="form-control"
              placeholder="Policy number, customer or product..."
              [(ngModel)]="search"
              (keyup.enter)="load()" />
          </div>
        </div>
        <div class="col-md-3">
          <label class="detail-label d-block" for="statusFilter">Status</label>
          <select id="statusFilter" class="form-select glass-field" [(ngModel)]="statusFilter" (change)="load()">
            <option value="">All statuses</option>
            <option *ngFor="let s of statuses" [value]="s">{{ label(s) }}</option>
          </select>
        </div>
        <div class="col-md-3 d-flex gap-2">
          <button class="btn btn-primary rounded-pill flex-grow-1" type="button" (click)="load()">
            <i class="bi bi-funnel"></i>Apply
          </button>
          <button class="btn btn-outline-secondary rounded-pill px-3" type="button" (click)="resetFilters()" title="Reset filters" aria-label="Reset filters">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
        </div>
      </div>
    </div>

    <app-loading-spinner *ngIf="loading" message="Loading policies..."></app-loading-spinner>

    <div class="bento-card bento-table-card" *ngIf="!loading">
      <div class="bento-table-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="d-flex align-items-center gap-2">
          <span class="bento-icon-chip chip-indigo"><i class="bi bi-file-earmark-text"></i></span>
          <h2 class="bento-section-title mb-0">Policy Register</h2>
        </div>
        <span class="bento-pill-tag tabular-nums">{{ policies.length }} shown</span>
      </div>
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Policy #</th>
              <th>Customer</th>
              <th>Product</th>
              <th>Validity</th>
              <th class="text-end">Premium</th>
              <th class="text-end">Sum Insured</th>
              <th>Status</th>
              <th class="text-center">Claims</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of policies">
              <td>
                <a class="policy-id-pill code-identifier text-decoration-none" [routerLink]="['/policies', p.policyId]">
                  {{ p.policyNumber }}
                </a>
              </td>
              <td>
                <div class="fw-semibold">{{ p.customerName || '—' }}</div>
                <div class="small text-muted code-identifier" *ngIf="p.customerCode">{{ p.customerCode }}</div>
              </td>
              <td>
                <div class="fw-medium">{{ p.productName || '—' }}</div>
                <span class="bento-pill-tag type-tag mt-1" *ngIf="p.insuranceType">{{ p.insuranceType }}</span>
              </td>
              <td class="text-nowrap">
                <span class="validity-pill tabular-nums">
                  {{ p.startDate | date: 'dd MMM yyyy' }}
                  <span class="text-muted mx-1">→</span>
                  {{ p.endDate | date: 'dd MMM yyyy' }}
                </span>
              </td>
              <td class="text-end tabular-nums text-nowrap fw-medium">{{ p.premiumAmount | currency: 'INR' : 'symbol' : '1.2-2' }}</td>
              <td class="text-end tabular-nums text-nowrap fw-semibold">{{ p.sumInsured | currency: 'INR' : 'symbol' : '1.2-2' }}</td>
              <td><app-status-badge [status]="p.policyStatus"></app-status-badge></td>
              <td class="text-center">
                <span
                  class="badge rounded-pill tabular-nums"
                  [class.badge-soft-secondary]="(p.claimCount || 0) === 0"
                  [class.badge-soft-info]="(p.claimCount || 0) > 0">{{ p.claimCount || 0 }}</span>
              </td>
              <td class="text-end text-nowrap">
                <div class="d-inline-flex gap-1">
                  <a class="btn btn-sm btn-outline-secondary rounded-pill action-pill" [routerLink]="['/policies', p.policyId]" title="View policy" aria-label="View policy">
                    <i class="bi bi-eye"></i><span>View</span>
                  </a>
                  <a class="btn btn-sm btn-outline-primary rounded-pill action-pill" [routerLink]="['/policies', p.policyId, 'edit']" title="Edit policy" aria-label="Edit policy">
                    <i class="bi bi-pencil"></i><span>Edit</span>
                  </a>
                  <button class="btn btn-sm btn-outline-danger rounded-pill action-pill" type="button" (click)="confirmDelete(p)" title="Delete policy" aria-label="Delete policy">
                    <i class="bi bi-trash"></i><span>Delete</span>
                  </button>
                </div>
              </td>
            </tr>
            <tr *ngIf="!policies.length">
              <td colspan="9" class="p-0">
                <div class="empty-state">
                  <i class="bi bi-file-earmark-text"></i>
                  <div class="fw-semibold text-dark mb-1">No policies found</div>
                  <div class="small">
                    Try adjusting your filters or
                    <a routerLink="/policies/new">create the first policy</a>.
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-confirm-dialog
      [visible]="showDeleteDialog"
      title="Delete Policy"
      [message]="deleteMessage"
      confirmLabel="Delete Policy"
      confirmVariant="danger"
      [loading]="deleting"
      (confirmed)="deletePolicy()"
      (cancelled)="cancelDelete()"></app-confirm-dialog>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .bento-table-header {
        padding: 1rem 1.25rem;
        border-bottom: 1px solid rgba(15, 23, 42, 0.06);
      }
      .glass-input-group .input-group-text,
      .glass-input-group .form-control,
      .glass-field {
        background: rgba(255, 255, 255, 0.72);
        border-color: rgba(15, 23, 42, 0.1);
      }
      .glass-input-group .input-group-text {
        border-right: 0;
        border-radius: 999px 0 0 999px;
      }
      .glass-input-group .form-control {
        border-left: 0;
        border-radius: 0 999px 999px 0;
      }
      .glass-field {
        border-radius: 999px;
      }
      .policy-id-pill {
        display: inline-block;
        padding: 0.25rem 0.6rem;
        border-radius: 999px;
        background: rgba(79, 70, 229, 0.09);
        color: #3730a3;
        font-weight: 600;
        transition: background-color 0.15s ease;
      }
      .policy-id-pill:hover {
        background: rgba(79, 70, 229, 0.16);
      }
      .type-tag {
        font-size: 0.68rem;
        padding: 0.15rem 0.5rem;
      }
      .validity-pill {
        display: inline-block;
        font-size: 0.78rem;
        padding: 0.22rem 0.65rem;
        border-radius: 999px;
        background: rgba(241, 245, 249, 0.85);
        border: 1px solid rgba(15, 23, 42, 0.06);
        color: #334155;
      }
      .action-pill {
        padding: 0.25rem 0.625rem;
        font-size: 0.78rem;
      }
      @media (max-width: 1200px) {
        .action-pill span {
          display: none;
        }
      }
    `
  ]
})
export class PolicyListComponent implements OnInit {
  private readonly policyService = inject(PolicyService);
  private readonly route = inject(ActivatedRoute);

  policies: Policy[] = [];
  statuses = POLICY_STATUSES;
  search = '';
  statusFilter = '';
  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  showDeleteDialog = false;
  deleting = false;
  deleteMessage = '';
  private pendingDelete: Policy | null = null;

  ngOnInit(): void {
    const status = (this.route.snapshot.queryParamMap.get('status') || '').toUpperCase();
    if (status && (POLICY_STATUSES as string[]).includes(status)) {
      this.statusFilter = status;
    }
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = null;
    this.policyService
      .getAll({
        search: this.search.trim() || undefined,
        status: this.statusFilter || undefined
      })
      .subscribe({
        next: (policies) => {
          this.policies = policies;
          this.loading = false;
        },
        error: (err: unknown) => {
          this.errorMessage = extractApiError(err).message;
          this.loading = false;
        }
      });
  }

  resetFilters(): void {
    this.search = '';
    this.statusFilter = '';
    this.load();
  }

  confirmDelete(policy: Policy): void {
    this.pendingDelete = policy;
    this.deleteMessage = `Delete policy ${policy.policyNumber}? This action cannot be undone.`;
    this.showDeleteDialog = true;
  }

  cancelDelete(): void {
    this.showDeleteDialog = false;
    this.pendingDelete = null;
  }

  deletePolicy(): void {
    if (!this.pendingDelete) {
      return;
    }
    const policy = this.pendingDelete;
    this.deleting = true;
    this.errorMessage = null;
    this.policyService.delete(policy.policyId).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteDialog = false;
        this.pendingDelete = null;
        this.successMessage = `Policy ${policy.policyNumber} deleted.`;
        this.load();
      },
      error: (err: unknown) => {
        this.deleting = false;
        this.showDeleteDialog = false;
        const api = extractApiError(err);
        let message = api.message;
        if (err instanceof HttpErrorResponse && err.status === 409) {
          message +=
            ' Policies with registered claims cannot be deleted — cancel the policy instead to preserve claim history.';
        }
        this.errorMessage = message;
      }
    });
  }

  label(value: string): string {
    return value.replace(/_/g, ' ');
  }

  get activeCount(): number {
    return this.policies.filter((p) => p.policyStatus === 'ACTIVE').length;
  }

  get draftCount(): number {
    return this.policies.filter((p) => p.policyStatus === 'DRAFT').length;
  }

  get expiredCount(): number {
    return this.policies.filter((p) => p.policyStatus === 'EXPIRED').length;
  }

  get cancelledCount(): number {
    return this.policies.filter((p) => p.policyStatus === 'CANCELLED').length;
  }

  get renewedCount(): number {
    return this.policies.filter((p) => p.policyStatus === 'RENEWED').length;
  }

  get expiredCancelledCount(): number {
    return this.expiredCount + this.cancelledCount;
  }

  get activeShare(): number {
    return this.policies.length ? Math.round((this.activeCount / this.policies.length) * 100) : 0;
  }

  get totalClaimsCount(): number {
    return this.policies.reduce((sum, p) => sum + (p.claimCount || 0), 0);
  }

  get totalSumInsured(): number {
    return this.policies.reduce((sum, p) => sum + (Number(p.sumInsured) || 0), 0);
  }

  get totalPremium(): number {
    return this.policies.reduce((sum, p) => sum + (Number(p.premiumAmount) || 0), 0);
  }
}
