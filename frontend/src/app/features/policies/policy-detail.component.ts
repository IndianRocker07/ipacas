import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  Claim,
  Policy,
  PolicyPayload,
  PolicyRenewalPayload,
  PolicyStatus
} from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { ClaimService } from '../../services/claim.service';
import { PolicyService } from '../../services/policy.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

const renewalDateRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const start = control.get('startDate')?.value as string | null;
  const end = control.get('endDate')?.value as string | null;
  if (!start || !end) {
    return null;
  }
  return end > start ? null : { dateRange: true };
};

const renewalSumInsuredValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const premiumRaw = control.get('premiumAmount')?.value;
  const sumRaw = control.get('sumInsured')?.value;
  if (premiumRaw === null || premiumRaw === '' || premiumRaw === undefined) {
    return null;
  }
  if (sumRaw === null || sumRaw === '' || sumRaw === undefined) {
    return null;
  }
  const premium = Number(premiumRaw);
  const sum = Number(sumRaw);
  if (!Number.isFinite(premium) || !Number.isFinite(sum)) {
    return null;
  }
  return sum >= premium ? null : { sumInsuredTooLow: true };
};

@Component({
  selector: 'app-policy-detail',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterLink,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
    AlertBannerComponent,
    PageHeaderComponent
  ],
  template: `
    <app-page-header
      [title]="policy ? policy.policyNumber : 'Policy Details'"
      [subtitle]="policy ? policy.customerName || 'Policy summary' : 'Loading policy...'"
      backRoute="/policies">
      <ng-container *ngIf="policy">
        <a class="btn btn-outline-secondary rounded-pill px-3 me-2" [routerLink]="['/policies', policy.policyId, 'edit']">
          <i class="bi bi-pencil"></i>Edit
        </a>
        <button class="btn btn-outline-danger rounded-pill px-3 me-2" type="button" (click)="confirmDelete()">
          <i class="bi bi-trash"></i>Delete
        </button>
        <button class="btn btn-outline-primary rounded-pill px-3 me-2" type="button" (click)="toggleRenew()">
          <i class="bi bi-arrow-repeat"></i>{{ showRenew ? 'Hide Renew' : 'Renew' }}
        </button>
        <a class="btn btn-primary rounded-pill px-3" [routerLink]="['/claims/new']" [queryParams]="{ policyId: policy.policyId }">
          <i class="bi bi-plus-lg"></i>Register Claim
        </a>
      </ng-container>
    </app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>
    <app-alert-banner type="success" [message]="successMessage" (dismissed)="successMessage = null"></app-alert-banner>

    <app-loading-spinner *ngIf="loading" message="Loading policy..."></app-loading-spinner>

    <div class="bento-grid" *ngIf="!loading && policy">
      <div class="bento-span-7">
        <div class="bento-card bento-cream hero-card h-100">
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
            <div class="d-flex flex-wrap align-items-center gap-2">
              <span class="bento-pill-tag policy-num-pill code-identifier">
                <i class="bi bi-file-earmark-text me-1"></i>{{ policy.policyNumber }}
              </span>
              <span class="bento-pill-tag" *ngIf="policy.insuranceType">{{ policy.insuranceType }}</span>
            </div>
            <app-status-badge [status]="policy.policyStatus"></app-status-badge>
          </div>

          <div class="row g-3 mb-3">
            <div class="col-sm-6">
              <div class="party-tile">
                <div class="detail-label">Customer</div>
                <a class="detail-value text-decoration-none party-link" [routerLink]="['/customers', policy.customerId]">
                  {{ policy.customerName || '—' }}
                  <i class="bi bi-arrow-up-right ms-1 small"></i>
                </a>
                <div class="small text-muted code-identifier" *ngIf="policy.customerCode">{{ policy.customerCode }}</div>
              </div>
            </div>
            <div class="col-sm-6">
              <div class="party-tile">
                <div class="detail-label">Insurance Product</div>
                <a class="detail-value text-decoration-none party-link" [routerLink]="['/products', policy.productId]">
                  {{ policy.productName || '—' }}
                  <i class="bi bi-arrow-up-right ms-1 small"></i>
                </a>
                <div class="small text-muted code-identifier" *ngIf="policy.productCode">{{ policy.productCode }}</div>
              </div>
            </div>
          </div>

          <div class="validity-timeline mb-3">
            <div class="detail-label mb-2">Coverage Period</div>
            <div class="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div>
                <div class="small text-muted">Start Date</div>
                <div class="fw-semibold tabular-nums">{{ policy.startDate | date: 'dd MMM yyyy' }}</div>
              </div>
              <div class="timeline-track flex-grow-1 mx-2">
                <span class="timeline-dot"></span>
                <span class="timeline-line"></span>
                <span class="bento-pill-tag timeline-duration tabular-nums" *ngIf="coverageDays">{{ coverageDays }} days</span>
                <span class="timeline-line"></span>
                <span class="timeline-dot end"></span>
              </div>
              <div class="text-end">
                <div class="small text-muted">End Date</div>
                <div class="fw-semibold tabular-nums">{{ policy.endDate | date: 'dd MMM yyyy' }}</div>
              </div>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-2 pt-2 border-top border-dark-subtle">
            <button
              class="btn btn-sm btn-success rounded-pill px-3"
              type="button"
              *ngIf="policy.policyStatus === 'DRAFT'"
              [disabled]="statusSaving"
              (click)="updateStatus('ACTIVE')">
              <i class="bi bi-check2-circle"></i>Activate Policy
            </button>
            <button class="btn btn-sm btn-outline-primary rounded-pill px-3" type="button" (click)="toggleRenew()">
              <i class="bi bi-arrow-repeat"></i>{{ showRenew ? 'Hide Renewal Form' : 'Renew Policy' }}
            </button>
            <a class="btn btn-sm btn-primary rounded-pill px-3" [routerLink]="['/claims/new']" [queryParams]="{ policyId: policy.policyId }">
              <i class="bi bi-plus-lg"></i>Register Claim
            </a>
            <a class="btn btn-sm btn-outline-secondary rounded-pill px-3" [routerLink]="['/policies', policy.policyId, 'edit']">
              <i class="bi bi-pencil"></i>Edit
            </a>
            <button
              class="btn btn-sm btn-outline-warning rounded-pill px-3"
              type="button"
              *ngIf="canCancel"
              [disabled]="statusSaving"
              (click)="confirmCancel()">
              <i class="bi bi-x-circle"></i>Cancel Policy
            </button>
            <button class="btn btn-sm btn-outline-danger rounded-pill px-3" type="button" (click)="confirmDelete()">
              <i class="bi bi-trash"></i>Delete
            </button>
          </div>

          <p class="small text-muted mt-2 mb-0" *ngIf="canCancel">
            Cancelling preserves the policy and its claim history; use it instead of deleting a policy with claims.
          </p>
          <p class="small text-muted mt-2 mb-0" *ngIf="policy.policyStatus === 'EXPIRED'">
            This policy has expired. Renew it to extend coverage.
          </p>
          <p class="small text-muted mt-2 mb-0" *ngIf="policy.policyStatus === 'CANCELLED'">
            This policy is cancelled. It remains available for audit and claim history.
          </p>
        </div>
      </div>

      <div class="bento-span-5">
        <div class="bento-card bento-mint finance-card h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div class="d-flex align-items-center gap-2">
                <span class="bento-icon-chip chip-mint"><i class="bi bi-wallet2"></i></span>
                <h2 class="bento-section-title mb-0">Financial Summary</h2>
              </div>
              <span class="bento-pill-tag tabular-nums">
                {{ claims.length }} {{ claims.length === 1 ? 'claim' : 'claims' }}
              </span>
            </div>

            <div class="finance-hero mb-3">
              <div class="bento-kpi-label">Sum Insured</div>
              <div class="finance-primary tabular-nums">
                {{ policy.sumInsured | currency: 'INR' : 'symbol' : '1.2-2' }}
              </div>
            </div>

            <div class="finance-secondary-box mb-3">
              <div class="d-flex justify-content-between align-items-baseline">
                <span class="detail-label mb-0">Premium Amount</span>
                <span class="fs-5 fw-bold tabular-nums text-dark">
                  {{ policy.premiumAmount | currency: 'INR' : 'symbol' : '1.2-2' }}
                </span>
              </div>
              <div class="small text-muted mt-1 tabular-nums" *ngIf="coverageMultiple">
                Coverage multiple: {{ coverageMultiple }}× annual premium
              </div>
            </div>
          </div>

          <div class="row g-2 pt-2 border-top border-dark-subtle">
            <div class="col-6">
              <div class="mini-stat">
                <div class="detail-label">Total Claimed</div>
                <div class="fw-semibold tabular-nums">
                  {{ totalClaimedAmount | currency: 'INR' : 'symbol' : '1.2-2' }}
                </div>
              </div>
            </div>
            <div class="col-6">
              <div class="mini-stat">
                <div class="detail-label">Total Approved</div>
                <div class="fw-semibold tabular-nums">
                  {{ totalApprovedAmount | currency: 'INR' : 'symbol' : '1.2-2' }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="bento-span-12" *ngIf="showRenew">
        <div class="bento-card bento-butter renew-panel">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div class="d-flex align-items-center gap-2">
              <span class="bento-icon-chip chip-butter"><i class="bi bi-arrow-repeat"></i></span>
              <div>
                <h2 class="bento-section-title mb-0">Renew Policy</h2>
                <div class="small text-muted">Create a successor policy carrying forward terms from {{ policy.policyNumber }}.</div>
              </div>
            </div>
            <button class="btn btn-sm btn-outline-secondary rounded-pill px-3" type="button" (click)="showRenew = false">
              <i class="bi bi-x-lg"></i>Close
            </button>
          </div>

          <form [formGroup]="renewForm" (ngSubmit)="submitRenew()" novalidate>
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label" for="newPolicyNumber">New policy number <span class="text-danger">*</span></label>
                <input
                  id="newPolicyNumber"
                  type="text"
                  class="form-control glass-input code-identifier"
                  formControlName="newPolicyNumber"
                  [class.is-invalid]="isRenewInvalid('newPolicyNumber')" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('newPolicyNumber') as msg">{{ msg }}</div>
              </div>
              <div class="col-md-4">
                <label class="form-label" for="renewStartDate">Start date <span class="text-danger">*</span></label>
                <input
                  id="renewStartDate"
                  type="date"
                  class="form-control glass-input"
                  formControlName="startDate"
                  [class.is-invalid]="isRenewInvalid('startDate')" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('startDate') as msg">{{ msg }}</div>
              </div>
              <div class="col-md-4">
                <label class="form-label" for="renewEndDate">End date <span class="text-danger">*</span></label>
                <input
                  id="renewEndDate"
                  type="date"
                  class="form-control glass-input"
                  formControlName="endDate"
                  [class.is-invalid]="isRenewInvalid('endDate') || renewDateError" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('endDate') as msg">{{ msg }}</div>
                <div class="invalid-feedback d-block" *ngIf="renewDateError">End date must be strictly after the start date.</div>
              </div>
              <div class="col-md-4">
                <label class="form-label" for="renewPremium">Premium amount <span class="text-danger">*</span></label>
                <input
                  id="renewPremium"
                  type="number"
                  class="form-control glass-input tabular-nums"
                  step="0.01"
                  min="0.01"
                  formControlName="premiumAmount"
                  [class.is-invalid]="isRenewInvalid('premiumAmount')" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('premiumAmount') as msg">{{ msg }}</div>
              </div>
              <div class="col-md-4">
                <label class="form-label" for="renewSumInsured">Sum insured <span class="text-danger">*</span></label>
                <input
                  id="renewSumInsured"
                  type="number"
                  class="form-control glass-input tabular-nums"
                  step="0.01"
                  min="0.01"
                  formControlName="sumInsured"
                  [class.is-invalid]="isRenewInvalid('sumInsured') || renewSumError" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('sumInsured') as msg">{{ msg }}</div>
                <div class="invalid-feedback d-block" *ngIf="renewSumError">
                  Sum insured must be greater than or equal to the premium amount.
                </div>
              </div>
              <div class="col-md-4 d-flex align-items-end gap-2">
                <button class="btn btn-primary rounded-pill flex-grow-1" type="submit" [disabled]="renewSaving">
                  <span class="spinner-border spinner-border-sm" *ngIf="renewSaving"></span>
                  <i class="bi bi-check2-circle" *ngIf="!renewSaving"></i>
                  {{ renewSaving ? 'Renewing...' : 'Confirm Renewal' }}
                </button>
                <button class="btn btn-outline-secondary rounded-pill px-3" type="button" (click)="showRenew = false">Cancel</button>
              </div>
            </div>
            <div class="alert alert-danger py-2 small mt-3 mb-0 rounded-3" *ngIf="renewError">{{ renewError }}</div>
          </form>
        </div>
      </div>

      <div class="bento-span-12">
        <div class="bento-card bento-table-card">
          <div class="bento-table-header d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div class="d-flex align-items-center gap-2">
              <span class="bento-icon-chip chip-lavender"><i class="bi bi-shield-exclamation"></i></span>
              <h2 class="bento-section-title mb-0">Linked Claims</h2>
              <span class="bento-pill-tag tabular-nums">{{ claims.length }}</span>
            </div>
            <a class="btn btn-sm btn-primary rounded-pill px-3" [routerLink]="['/claims/new']" [queryParams]="{ policyId: policy.policyId }">
              <i class="bi bi-plus-lg"></i>Register Claim
            </a>
          </div>
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Claim #</th>
                  <th>Incident date</th>
                  <th class="text-end">Claimed</th>
                  <th class="text-end">Approved</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let c of claims">
                  <td>
                    <a class="claim-id-pill code-identifier text-decoration-none" [routerLink]="['/claims', c.claimId]">
                      {{ c.claimNumber }}
                    </a>
                  </td>
                  <td class="tabular-nums">{{ c.incidentDate | date: 'dd MMM yyyy' }}</td>
                  <td class="text-end tabular-nums fw-medium">{{ c.claimedAmount | currency: 'INR' : 'symbol' : '1.2-2' }}</td>
                  <td class="text-end tabular-nums fw-semibold">
                    {{ c.approvedAmount != null ? (c.approvedAmount | currency: 'INR' : 'symbol' : '1.2-2') : '—' }}
                  </td>
                  <td><app-status-badge [status]="c.claimStatus"></app-status-badge></td>
                  <td class="text-end">
                    <a class="btn btn-sm btn-outline-secondary rounded-pill px-3" [routerLink]="['/claims', c.claimId]">
                      <i class="bi bi-eye"></i>View
                    </a>
                  </td>
                </tr>
                <tr *ngIf="!claims.length">
                  <td colspan="6" class="p-0">
                    <div class="empty-state">
                      <i class="bi bi-shield-check"></i>
                      <div class="fw-semibold text-dark mb-1">No claims registered</div>
                      <div class="small">
                        No claims have been filed against this policy yet.
                        <a [routerLink]="['/claims/new']" [queryParams]="{ policyId: policy.policyId }">Register one</a>.
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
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
      (cancelled)="showDeleteDialog = false"></app-confirm-dialog>

    <app-confirm-dialog
      [visible]="showCancelDialog"
      title="Cancel Policy"
      [message]="cancelMessage"
      confirmLabel="Cancel Policy"
      confirmVariant="warning"
      [loading]="statusSaving"
      (confirmed)="cancelPolicy()"
      (cancelled)="showCancelDialog = false"></app-confirm-dialog>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .hero-card,
      .finance-card,
      .renew-panel {
        padding: 1.375rem;
      }
      .bento-table-header {
        padding: 1rem 1.25rem;
        border-bottom: 1px solid rgba(15, 23, 42, 0.06);
      }
      .policy-num-pill {
        background: rgba(255, 255, 255, 0.72);
        font-weight: 600;
        color: #1e293b;
      }
      .party-tile,
      .validity-timeline,
      .finance-secondary-box,
      .mini-stat {
        background: rgba(255, 255, 255, 0.56);
        border: 1px solid rgba(15, 23, 42, 0.06);
        border-radius: 0.875rem;
        padding: 0.75rem 0.95rem;
      }
      .party-link {
        color: #0f172a;
      }
      .party-link:hover {
        color: #4f46e5;
      }
      .timeline-track {
        display: flex;
        align-items: center;
        min-width: 110px;
      }
      .timeline-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #4f46e5;
        flex-shrink: 0;
      }
      .timeline-dot.end {
        background: #0d9488;
      }
      .timeline-line {
        height: 2px;
        flex-grow: 1;
        background: linear-gradient(90deg, rgba(79, 70, 229, 0.4), rgba(13, 148, 136, 0.4));
      }
      .timeline-duration {
        font-size: 0.72rem;
        padding: 0.15rem 0.55rem;
        margin: 0 0.35rem;
        white-space: nowrap;
      }
      .finance-primary {
        font-size: clamp(1.75rem, 3vw, 2.25rem);
        font-weight: 700;
        line-height: 1.15;
        color: #064e3b;
        letter-spacing: -0.02em;
      }
      .glass-input {
        background: rgba(255, 255, 255, 0.78);
        border-color: rgba(15, 23, 42, 0.12);
        border-radius: 0.625rem;
      }
      .claim-id-pill {
        display: inline-block;
        padding: 0.22rem 0.6rem;
        border-radius: 999px;
        background: rgba(99, 102, 241, 0.09);
        color: #3730a3;
        font-weight: 600;
      }
    `
  ]
})
export class PolicyDetailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly policyService = inject(PolicyService);
  private readonly claimService = inject(ClaimService);

  policy: Policy | null = null;
  claims: Claim[] = [];
  policyId = 0;
  loading = true;

  errorMessage: string | null = null;
  successMessage: string | null = null;

  statusSaving = false;
  showRenew = false;
  renewInitialized = false;
  renewSaving = false;
  renewSubmitted = false;
  renewError: string | null = null;
  renewForm: FormGroup;

  showDeleteDialog = false;
  deleting = false;
  deleteMessage = '';

  showCancelDialog = false;
  cancelMessage = '';

  constructor() {
    this.renewForm = this.fb.group(
      {
        newPolicyNumber: ['', [Validators.required, Validators.maxLength(50)]],
        startDate: ['', [Validators.required]],
        endDate: ['', [Validators.required]],
        premiumAmount: [null as number | null, [Validators.required, Validators.min(0.01)]],
        sumInsured: [null as number | null, [Validators.required, Validators.min(0.01)]]
      },
      { validators: [renewalDateRangeValidator, renewalSumInsuredValidator] }
    );
  }

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    this.policyId = rawId ? Number(rawId) : 0;
    if (!rawId || Number.isNaN(this.policyId)) {
      this.errorMessage = 'Invalid policy id.';
      this.loading = false;
      return;
    }

    forkJoin({
      policy: this.policyService.getById(this.policyId),
      claims: this.claimService.getAll({ policyId: this.policyId })
    }).subscribe({
      next: ({ policy, claims }) => {
        this.policy = policy;
        this.claims = claims;
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      }
    });
  }

  get canCancel(): boolean {
    return (
      !!this.policy &&
      (this.policy.policyStatus === 'ACTIVE' || this.policy.policyStatus === 'DRAFT')
    );
  }

  updateStatus(status: PolicyStatus): void {
    if (!this.policy) {
      return;
    }
    this.statusSaving = true;
    this.errorMessage = null;
    this.policyService.update(this.policy.policyId, this.toPayload(this.policy, status)).subscribe({
      next: (policy) => {
        this.policy = policy;
        this.statusSaving = false;
        this.successMessage = `Policy marked ${this.label(status)}.`;
      },
      error: (err: unknown) => {
        this.statusSaving = false;
        this.errorMessage = extractApiError(err).message;
      }
    });
  }

  confirmCancel(): void {
    if (!this.policy) {
      return;
    }
    this.cancelMessage = `Cancel policy ${this.policy.policyNumber}? Existing claims will remain available for audit.`;
    this.showCancelDialog = true;
  }

  cancelPolicy(): void {
    this.showCancelDialog = false;
    this.updateStatus('CANCELLED');
  }

  confirmDelete(): void {
    if (!this.policy) {
      return;
    }
    this.deleteMessage = `Delete policy ${this.policy.policyNumber}? This action cannot be undone.`;
    this.showDeleteDialog = true;
  }

  deletePolicy(): void {
    if (!this.policy) {
      return;
    }
    const policy = this.policy;
    this.deleting = true;
    this.errorMessage = null;
    this.policyService.delete(policy.policyId).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteDialog = false;
        this.router.navigate(['/policies']);
      },
      error: (err: unknown) => {
        this.deleting = false;
        this.showDeleteDialog = false;
        const api = extractApiError(err);
        let message = api.message;
        if (err instanceof HttpErrorResponse && err.status === 409) {
          message += ' Policies with registered claims cannot be deleted — cancel the policy instead.';
        }
        this.errorMessage = message;
      }
    });
  }

  toggleRenew(): void {
    this.showRenew = !this.showRenew;
    if (this.showRenew && !this.renewInitialized && this.policy) {
      const p = this.policy;
      const start = this.nextDay(p.endDate);
      this.renewForm.patchValue({
        newPolicyNumber: this.suggestRenewalNumber(p.policyNumber),
        startDate: start,
        endDate: this.addYears(start, 1),
        premiumAmount: p.premiumAmount,
        sumInsured: p.sumInsured
      });
      this.renewInitialized = true;
    }
  }

  submitRenew(): void {
    if (!this.policy) {
      return;
    }
    this.renewSubmitted = true;
    this.renewError = null;
    this.renewForm.markAllAsTouched();
    if (this.renewForm.invalid) {
      this.renewError = 'Please correct the highlighted renewal fields.';
      return;
    }
    const v = this.renewForm.getRawValue();
    const payload: PolicyRenewalPayload = {
      newPolicyNumber: String(v.newPolicyNumber ?? '').trim(),
      startDate: String(v.startDate),
      endDate: String(v.endDate),
      premiumAmount: Number(v.premiumAmount),
      sumInsured: Number(v.sumInsured)
    };
    this.renewSaving = true;
    this.policyService.renew(this.policy.policyId, payload).subscribe({
      next: (policy) => {
        this.renewSaving = false;
        this.router.navigate(['/policies', policy.policyId]);
      },
      error: (err: unknown) => {
        this.renewSaving = false;
        this.renewError = extractApiError(err).message;
      }
    });
  }

  isRenewInvalid(name: string): boolean {
    const control = this.renewForm.get(name);
    return !!control && control.invalid && (control.touched || this.renewSubmitted);
  }

  renewErrorFor(name: string): string | null {
    const control = this.renewForm.get(name);
    if (!control || !control.errors || !(control.touched || this.renewSubmitted)) {
      return null;
    }
    const e = control.errors;
    if (e['required']) {
      return 'This field is required.';
    }
    if (e['min']) {
      return `Value must be at least ${e['min'].min}.`;
    }
    if (e['maxlength']) {
      return `Maximum ${e['maxlength'].requiredLength} characters allowed.`;
    }
    return 'Please enter a valid value.';
  }

  get renewDateError(): boolean {
    const endTouched = this.renewForm.get('endDate')?.touched === true;
    return !!this.renewForm.errors?.['dateRange'] && (endTouched || this.renewSubmitted);
  }

  get renewSumError(): boolean {
    const sumTouched = this.renewForm.get('sumInsured')?.touched === true;
    return !!this.renewForm.errors?.['sumInsuredTooLow'] && (sumTouched || this.renewSubmitted);
  }

  label(value: string): string {
    return value.replace(/_/g, ' ');
  }

  get coverageDays(): number | null {
    if (!this.policy?.startDate || !this.policy?.endDate) {
      return null;
    }
    const start = new Date(`${this.toDateInput(this.policy.startDate)}T00:00:00`).getTime();
    const end = new Date(`${this.toDateInput(this.policy.endDate)}T00:00:00`).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      return null;
    }
    return Math.round((end - start) / 86400000);
  }

  get coverageMultiple(): string | null {
    if (!this.policy || !this.policy.premiumAmount || this.policy.premiumAmount <= 0) {
      return null;
    }
    return (this.policy.sumInsured / this.policy.premiumAmount).toFixed(1);
  }

  get totalClaimedAmount(): number {
    return this.claims.reduce((sum, c) => sum + (Number(c.claimedAmount) || 0), 0);
  }

  get totalApprovedAmount(): number {
    return this.claims.reduce((sum, c) => sum + (Number(c.approvedAmount) || 0), 0);
  }

  private toPayload(policy: Policy, status: PolicyStatus): PolicyPayload {
    return {
      policyNumber: policy.policyNumber,
      customerId: policy.customerId,
      productId: policy.productId,
      startDate: this.toDateInput(policy.startDate),
      endDate: this.toDateInput(policy.endDate),
      premiumAmount: policy.premiumAmount,
      sumInsured: policy.sumInsured,
      policyStatus: status
    };
  }

  private toDateInput(value: string | null | undefined): string {
    return value ? value.substring(0, 10) : '';
  }

  private nextDay(value: string): string {
    const d = new Date(`${this.toDateInput(value)}T00:00:00`);
    d.setDate(d.getDate() + 1);
    return d.toISOString().substring(0, 10);
  }

  private addYears(date: string, years: number): string {
    const d = new Date(`${date}T00:00:00`);
    d.setFullYear(d.getFullYear() + years);
    return d.toISOString().substring(0, 10);
  }

  private suggestRenewalNumber(policyNumber: string): string {
    const match = /-R(\d+)$/.exec(policyNumber);
    const base = match ? policyNumber.slice(0, match.index) : policyNumber;
    const next = match ? Number(match[1]) + 1 : 1;
    return `${base}-R${next}`;
  }
}
