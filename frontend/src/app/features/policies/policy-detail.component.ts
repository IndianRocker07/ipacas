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
        <a class="btn btn-outline-secondary me-2" [routerLink]="['/policies', policy.policyId, 'edit']">
          <i class="bi bi-pencil me-1"></i>Edit
        </a>
        <button class="btn btn-outline-danger me-2" type="button" (click)="confirmDelete()">
          <i class="bi bi-trash me-1"></i>Delete
        </button>
        <button class="btn btn-outline-primary me-2" type="button" (click)="toggleRenew()">
          <i class="bi bi-arrow-repeat me-1"></i>Renew
        </button>
        <a class="btn btn-primary" [routerLink]="['/claims/new']" [queryParams]="{ policyId: policy.policyId }">
          <i class="bi bi-plus-lg me-1"></i>Register Claim
        </a>
      </ng-container>
    </app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>
    <app-alert-banner type="success" [message]="successMessage" (dismissed)="successMessage = null"></app-alert-banner>

    <app-loading-spinner *ngIf="loading" message="Loading policy..."></app-loading-spinner>

    <div class="row g-3" *ngIf="!loading && policy">
      <div class="col-lg-8">
        <div class="card border-0 shadow-sm mb-3">
          <div class="card-header bg-white d-flex justify-content-between align-items-center">
            <span class="fw-semibold"><i class="bi bi-file-earmark-text me-2 text-primary"></i>Policy summary</span>
            <app-status-badge [status]="policy.policyStatus"></app-status-badge>
          </div>
          <div class="card-body">
            <div class="row g-3">
              <div class="col-md-6">
                <dl class="row mb-0 small">
                  <dt class="col-5 text-muted fw-normal">Policy number</dt>
                  <dd class="col-7 fw-semibold">{{ policy.policyNumber }}</dd>
                  <dt class="col-5 text-muted fw-normal">Customer</dt>
                  <dd class="col-7">
                    {{ policy.customerName || '—' }}
                    <span class="text-muted" *ngIf="policy.customerCode">({{ policy.customerCode }})</span>
                  </dd>
                  <dt class="col-5 text-muted fw-normal">Product</dt>
                  <dd class="col-7">
                    {{ policy.productName || '—' }}
                    <span class="text-muted" *ngIf="policy.productCode">({{ policy.productCode }})</span>
                  </dd>
                  <dt class="col-5 text-muted fw-normal">Insurance type</dt>
                  <dd class="col-7">{{ policy.insuranceType || '—' }}</dd>
                </dl>
              </div>
              <div class="col-md-6">
                <dl class="row mb-0 small">
                  <dt class="col-5 text-muted fw-normal">Validity</dt>
                  <dd class="col-7">
                    {{ policy.startDate | date: 'dd MMM yyyy' }}
                    <span class="text-muted">→</span>
                    {{ policy.endDate | date: 'dd MMM yyyy' }}
                  </dd>
                  <dt class="col-5 text-muted fw-normal">Premium amount</dt>
                  <dd class="col-7 money">{{ policy.premiumAmount | currency: 'INR' : 'symbol' : '1.2-2' }}</dd>
                  <dt class="col-5 text-muted fw-normal">Sum insured</dt>
                  <dd class="col-7 money">{{ policy.sumInsured | currency: 'INR' : 'symbol' : '1.2-2' }}</dd>
                  <dt class="col-5 text-muted fw-normal">Linked claims</dt>
                  <dd class="col-7">{{ claims.length }}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white d-flex justify-content-between align-items-center">
            <span class="fw-semibold"><i class="bi bi-shield-exclamation me-2 text-primary"></i>Linked claims</span>
            <a class="btn btn-sm btn-outline-primary" [routerLink]="['/claims/new']" [queryParams]="{ policyId: policy.policyId }">
              <i class="bi bi-plus-lg me-1"></i>Register Claim
            </a>
          </div>
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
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
                    <a class="fw-semibold text-decoration-none" [routerLink]="['/claims', c.claimId]">{{ c.claimNumber }}</a>
                  </td>
                  <td>{{ c.incidentDate | date: 'dd MMM yyyy' }}</td>
                  <td class="text-end money">{{ c.claimedAmount | currency: 'INR' : 'symbol' : '1.2-2' }}</td>
                  <td class="text-end money">
                    {{ c.approvedAmount != null ? (c.approvedAmount | currency: 'INR' : 'symbol' : '1.2-2') : '—' }}
                  </td>
                  <td><app-status-badge [status]="c.claimStatus"></app-status-badge></td>
                  <td class="text-end">
                    <a class="btn btn-sm btn-outline-secondary" [routerLink]="['/claims', c.claimId]">View</a>
                  </td>
                </tr>
                <tr *ngIf="!claims.length">
                  <td colspan="6" class="text-center text-muted py-4">
                    <i class="bi bi-shield-check fs-4 d-block mb-2"></i>
                    No claims registered against this policy.
                    <a [routerLink]="['/claims/new']" [queryParams]="{ policyId: policy.policyId }">Register one</a>.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <div class="card border-0 shadow-sm mb-3">
          <div class="card-header bg-white fw-semibold">
            <i class="bi bi-lightning-charge me-2 text-warning"></i>Quick actions
          </div>
          <div class="card-body">
            <div class="d-grid gap-2">
              <button
                class="btn btn-outline-success"
                type="button"
                *ngIf="policy.policyStatus === 'DRAFT'"
                [disabled]="statusSaving"
                (click)="updateStatus('ACTIVE')">
                <i class="bi bi-check2-circle me-1"></i>Activate Policy
              </button>
              <button
                class="btn btn-outline-warning"
                type="button"
                *ngIf="canCancel"
                [disabled]="statusSaving"
                (click)="confirmCancel()">
                <i class="bi bi-x-circle me-1"></i>Cancel Policy
              </button>
              <button class="btn btn-outline-primary" type="button" (click)="toggleRenew()">
                <i class="bi bi-arrow-repeat me-1"></i>{{ showRenew ? 'Hide Renewal Form' : 'Renew Policy' }}
              </button>
            </div>
            <p class="small text-muted mt-3 mb-0" *ngIf="canCancel">
              Cancelling preserves the policy and its claim history; use it instead of deleting a policy with claims.
            </p>
            <p class="small text-muted mt-3 mb-0" *ngIf="policy.policyStatus === 'EXPIRED'">
              This policy has expired. Renew it to extend coverage.
            </p>
            <p class="small text-muted mt-3 mb-0" *ngIf="policy.policyStatus === 'CANCELLED'">
              This policy is cancelled. It remains available for audit and claim history.
            </p>
          </div>
        </div>

        <div class="card border-0 shadow-sm" *ngIf="showRenew">
          <div class="card-header bg-white fw-semibold">
            <i class="bi bi-arrow-repeat me-2 text-primary"></i>Renew policy
          </div>
          <div class="card-body">
            <form [formGroup]="renewForm" (ngSubmit)="submitRenew()" novalidate>
              <div class="mb-3">
                <label class="form-label" for="newPolicyNumber">New policy number <span class="text-danger">*</span></label>
                <input
                  id="newPolicyNumber"
                  type="text"
                  class="form-control"
                  formControlName="newPolicyNumber"
                  [class.is-invalid]="isRenewInvalid('newPolicyNumber')" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('newPolicyNumber') as msg">{{ msg }}</div>
              </div>
              <div class="mb-3">
                <label class="form-label" for="renewStartDate">Start date <span class="text-danger">*</span></label>
                <input
                  id="renewStartDate"
                  type="date"
                  class="form-control"
                  formControlName="startDate"
                  [class.is-invalid]="isRenewInvalid('startDate')" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('startDate') as msg">{{ msg }}</div>
              </div>
              <div class="mb-3">
                <label class="form-label" for="renewEndDate">End date <span class="text-danger">*</span></label>
                <input
                  id="renewEndDate"
                  type="date"
                  class="form-control"
                  formControlName="endDate"
                  [class.is-invalid]="isRenewInvalid('endDate') || renewDateError" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('endDate') as msg">{{ msg }}</div>
                <div class="invalid-feedback d-block" *ngIf="renewDateError">End date must be strictly after the start date.</div>
              </div>
              <div class="mb-3">
                <label class="form-label" for="renewPremium">Premium amount <span class="text-danger">*</span></label>
                <input
                  id="renewPremium"
                  type="number"
                  class="form-control"
                  step="0.01"
                  min="0.01"
                  formControlName="premiumAmount"
                  [class.is-invalid]="isRenewInvalid('premiumAmount')" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('premiumAmount') as msg">{{ msg }}</div>
              </div>
              <div class="mb-3">
                <label class="form-label" for="renewSumInsured">Sum insured <span class="text-danger">*</span></label>
                <input
                  id="renewSumInsured"
                  type="number"
                  class="form-control"
                  step="0.01"
                  min="0.01"
                  formControlName="sumInsured"
                  [class.is-invalid]="isRenewInvalid('sumInsured') || renewSumError" />
                <div class="invalid-feedback" *ngIf="renewErrorFor('sumInsured') as msg">{{ msg }}</div>
                <div class="invalid-feedback d-block" *ngIf="renewSumError">
                  Sum insured must be greater than or equal to the premium amount.
                </div>
              </div>
              <div class="alert alert-danger py-2 small" *ngIf="renewError">{{ renewError }}</div>
              <div class="d-grid gap-2">
                <button class="btn btn-primary" type="submit" [disabled]="renewSaving">
                  <span class="spinner-border spinner-border-sm me-2" *ngIf="renewSaving"></span>
                  {{ renewSaving ? 'Renewing...' : 'Renew Policy' }}
                </button>
                <button class="btn btn-outline-secondary" type="button" (click)="showRenew = false">Cancel</button>
              </div>
            </form>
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
      .money {
        font-variant-numeric: tabular-nums;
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
