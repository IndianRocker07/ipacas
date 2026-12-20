import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CLAIM_STATUSES, Claim } from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { ClaimService } from '../../services/claim.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-claim-list',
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
    <app-page-header title="Claims" subtitle="Register claims, track status and monitor outstanding documentation.">
      <a class="btn btn-primary" routerLink="/claims/new">
        <i class="bi bi-plus-lg me-1"></i>Register Claim
      </a>
    </app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>
    <app-alert-banner type="success" [message]="successMessage" (dismissed)="successMessage = null"></app-alert-banner>

    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-6">
            <label class="form-label small text-uppercase text-muted fw-semibold" for="claimSearch">Search</label>
            <div class="input-group">
              <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
              <input
                id="claimSearch"
                type="text"
                class="form-control"
                placeholder="Claim number, policy or customer..."
                [(ngModel)]="search"
                (keyup.enter)="load()" />
            </div>
          </div>
          <div class="col-md-3">
            <label class="form-label small text-uppercase text-muted fw-semibold" for="claimStatusFilter">Status</label>
            <select id="claimStatusFilter" class="form-select" [(ngModel)]="statusFilter" (change)="load()">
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

    <app-loading-spinner *ngIf="loading" message="Loading claims..."></app-loading-spinner>

    <div class="card border-0 shadow-sm" *ngIf="!loading">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <span class="fw-semibold"><i class="bi bi-shield-exclamation me-2 text-primary"></i>Claims register</span>
        <span class="badge text-bg-light">{{ claims.length }} shown</span>
      </div>
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Claim #</th>
              <th>Policy #</th>
              <th>Customer</th>
              <th>Incident</th>
              <th>Claim date</th>
              <th class="text-end">Claimed</th>
              <th class="text-end">Approved</th>
              <th>Status</th>
              <th>Documents</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of claims">
              <td>
                <a class="fw-semibold text-decoration-none" [routerLink]="['/claims', c.claimId]">{{ c.claimNumber }}</a>
              </td>
              <td>
                <a class="text-decoration-none" [routerLink]="['/policies', c.policyId]">{{ c.policyNumber || '—' }}</a>
              </td>
              <td>{{ c.customerName || '—' }}</td>
              <td class="text-nowrap small">{{ c.incidentDate | date: 'dd MMM yyyy' }}</td>
              <td class="text-nowrap small">{{ c.claimDate | date: 'dd MMM yyyy' }}</td>
              <td class="text-end money">{{ c.claimedAmount | currency: 'INR' : 'symbol' : '1.2-2' }}</td>
              <td class="text-end money">
                {{ c.approvedAmount != null ? (c.approvedAmount | currency: 'INR' : 'symbol' : '1.2-2') : '—' }}
              </td>
              <td><app-status-badge [status]="c.claimStatus"></app-status-badge></td>
              <td>
                <span class="badge text-bg-secondary me-1" *ngIf="(c.documentCount || 0) > 0">{{ c.documentCount }} docs</span>
                <span class="badge text-bg-warning" *ngIf="(c.pendingDocumentCount || 0) > 0">
                  <i class="bi bi-exclamation-circle me-1"></i>{{ c.pendingDocumentCount }} pending
                </span>
                <span class="text-muted small" *ngIf="(c.documentCount || 0) === 0">No docs</span>
              </td>
              <td class="text-end text-nowrap">
                <a class="btn btn-sm btn-outline-secondary me-1" [routerLink]="['/claims', c.claimId]" title="View claim" aria-label="View claim">
                  <i class="bi bi-eye"></i>
                </a>
                <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/claims', c.claimId, 'edit']" title="Edit claim" aria-label="Edit claim">
                  <i class="bi bi-pencil"></i>
                </a>
                <button class="btn btn-sm btn-outline-danger" type="button" (click)="confirmDelete(c)" title="Delete claim" aria-label="Delete claim">
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
            <tr *ngIf="!claims.length">
              <td colspan="10" class="text-center text-muted py-5">
                <i class="bi bi-shield-exclamation fs-3 d-block mb-2"></i>
                No claims found.
                <a routerLink="/claims/new">Register the first claim</a>.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-confirm-dialog
      [visible]="showDeleteDialog"
      title="Delete Claim"
      [message]="deleteMessage"
      confirmLabel="Delete Claim"
      confirmVariant="danger"
      [loading]="deleting"
      (confirmed)="deleteClaim()"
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
export class ClaimListComponent implements OnInit {
  private readonly claimService = inject(ClaimService);
  private readonly route = inject(ActivatedRoute);

  claims: Claim[] = [];
  statuses = CLAIM_STATUSES;
  search = '';
  statusFilter = '';
  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  showDeleteDialog = false;
  deleting = false;
  deleteMessage = '';
  private pendingDelete: Claim | null = null;

  ngOnInit(): void {
    const status = (this.route.snapshot.queryParamMap.get('status') || '').toUpperCase();
    if (status && (CLAIM_STATUSES as string[]).includes(status)) {
      this.statusFilter = status;
    }
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = null;
    this.claimService
      .getAll({
        search: this.search.trim() || undefined,
        status: this.statusFilter || undefined
      })
      .subscribe({
        next: (claims) => {
          this.claims = claims;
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

  confirmDelete(claim: Claim): void {
    this.pendingDelete = claim;
    this.deleteMessage = `Delete claim ${claim.claimNumber}? This action cannot be undone.`;
    this.showDeleteDialog = true;
  }

  cancelDelete(): void {
    this.showDeleteDialog = false;
    this.pendingDelete = null;
  }

  deleteClaim(): void {
    if (!this.pendingDelete) {
      return;
    }
    const claim = this.pendingDelete;
    this.deleting = true;
    this.errorMessage = null;
    this.claimService.delete(claim.claimId).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteDialog = false;
        this.pendingDelete = null;
        this.successMessage = `Claim ${claim.claimNumber} deleted.`;
        this.load();
      },
      error: (err: unknown) => {
        this.deleting = false;
        this.showDeleteDialog = false;
        const api = extractApiError(err);
        let message = api.message;
        if (err instanceof HttpErrorResponse && err.status === 409) {
          message += ' Claims with linked documents cannot be deleted — remove the documents first.';
        }
        this.errorMessage = message;
      }
    });
  }

  label(value: string): string {
    return value.replace(/_/g, ' ');
  }
}
