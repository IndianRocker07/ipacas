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
      <a class="btn btn-primary" routerLink="/policies/new">
        <i class="bi bi-plus-lg me-1"></i>New Policy
      </a>
    </app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>
    <app-alert-banner type="success" [message]="successMessage" (dismissed)="successMessage = null"></app-alert-banner>

    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-6">
            <label class="form-label small text-uppercase text-muted fw-semibold" for="policySearch">Search</label>
            <div class="input-group">
              <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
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
            <label class="form-label small text-uppercase text-muted fw-semibold" for="statusFilter">Status</label>
            <select id="statusFilter" class="form-select" [(ngModel)]="statusFilter" (change)="load()">
              <option value="">All statuses</option>
              <option *ngFor="let s of statuses" [value]="s">{{ label(s) }}</option>
            </select>
          </div>
          <div class="col-md-3 d-flex gap-2">
            <button class="btn btn-outline-secondary flex-grow-1" type="button" (click)="load()">
              <i class="bi bi-funnel me-1"></i>Apply
            </button>
            <button class="btn btn-outline-secondary" type="button" (click)="resetFilters()" title="Reset filters">
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <app-loading-spinner *ngIf="loading" message="Loading policies..."></app-loading-spinner>

    <div class="card border-0 shadow-sm" *ngIf="!loading">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <span class="fw-semibold"><i class="bi bi-file-earmark-text me-2 text-primary"></i>Policy register</span>
        <span class="badge text-bg-light">{{ policies.length }} shown</span>
      </div>
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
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
                <a class="fw-semibold text-decoration-none" [routerLink]="['/policies', p.policyId]">{{ p.policyNumber }}</a>
              </td>
              <td>
                <div>{{ p.customerName || '—' }}</div>
                <div class="small text-muted" *ngIf="p.customerCode">{{ p.customerCode }}</div>
              </td>
              <td>
                <div>{{ p.productName || '—' }}</div>
                <div class="small text-muted" *ngIf="p.insuranceType">{{ p.insuranceType }}</div>
              </td>
              <td class="text-nowrap small">
                {{ p.startDate | date: 'dd MMM yyyy' }}
                <span class="text-muted">→</span>
                {{ p.endDate | date: 'dd MMM yyyy' }}
              </td>
              <td class="text-end money">{{ p.premiumAmount | currency: 'INR' : 'symbol' : '1.2-2' }}</td>
              <td class="text-end money">{{ p.sumInsured | currency: 'INR' : 'symbol' : '1.2-2' }}</td>
              <td><app-status-badge [status]="p.policyStatus"></app-status-badge></td>
              <td class="text-center">
                <span
                  class="badge"
                  [class.text-bg-secondary]="(p.claimCount || 0) === 0"
                  [class.text-bg-info]="(p.claimCount || 0) > 0">{{ p.claimCount || 0 }}</span>
              </td>
              <td class="text-end text-nowrap">
                <a class="btn btn-sm btn-outline-secondary me-1" [routerLink]="['/policies', p.policyId]" title="View policy" aria-label="View policy">
                  <i class="bi bi-eye"></i>
                </a>
                <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/policies', p.policyId, 'edit']" title="Edit policy" aria-label="Edit policy">
                  <i class="bi bi-pencil"></i>
                </a>
                <button class="btn btn-sm btn-outline-danger" type="button" (click)="confirmDelete(p)" title="Delete policy" aria-label="Delete policy">
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
            <tr *ngIf="!policies.length">
              <td colspan="9" class="text-center text-muted py-5">
                <i class="bi bi-file-earmark-text fs-3 d-block mb-2"></i>
                No policies found.
                <a routerLink="/policies/new">Create the first policy</a>.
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
      .money {
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .table > :not(caption) > * > * {
        padding-top: 0.7rem;
        padding-bottom: 0.7rem;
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
}
