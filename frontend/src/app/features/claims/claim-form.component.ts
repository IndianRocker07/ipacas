import { CommonModule } from '@angular/common';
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
import { forkJoin, of } from 'rxjs';
import {
  CLAIM_STATUSES,
  Claim,
  ClaimPayload,
  ClaimStatus,
  Policy
} from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { ClaimService } from '../../services/claim.service';
import { PolicyService } from '../../services/policy.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

const claimDateValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const incident = control.get('incidentDate')?.value as string | null;
  const claimDate = control.get('claimDate')?.value as string | null;
  if (!incident || !claimDate) {
    return null;
  }
  return claimDate >= incident ? null : { claimDateBeforeIncident: true };
};

const approvedAmountValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const claimedRaw = control.get('claimedAmount')?.value;
  const approvedRaw = control.get('approvedAmount')?.value;
  if (approvedRaw === null || approvedRaw === '' || approvedRaw === undefined) {
    return null;
  }
  if (claimedRaw === null || claimedRaw === '' || claimedRaw === undefined) {
    return null;
  }
  const claimed = Number(claimedRaw);
  const approved = Number(approvedRaw);
  if (!Number.isFinite(claimed) || !Number.isFinite(approved)) {
    return null;
  }
  return approved <= claimed ? null : { approvedExceedsClaimed: true };
};

@Component({
  selector: 'app-claim-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterLink,
    StatusBadgeComponent,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    PageHeaderComponent
  ],
  template: `
    <app-page-header
      [title]="isEdit ? 'Edit Claim' : 'Register Claim'"
      [subtitle]="isEdit ? 'Update claim details and status.' : 'Register a claim against a valid policy.'"
      backRoute="/claims"></app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>

    <app-loading-spinner *ngIf="loading" message="Loading claim form..."></app-loading-spinner>

    <form *ngIf="!loading" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="bento-grid">
        <div class="bento-card bento-span-8">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <span class="bento-section-title"><i class="bi bi-shield-exclamation me-2"></i>Claim details</span>
            <span class="bento-pill-tag">{{ isEdit ? 'Editing existing claim' : 'New claim registration' }}</span>
          </div>

          <div class="alert alert-warning d-flex gap-2 align-items-start" *ngIf="incidentOutsidePolicy">
            <i class="bi bi-exclamation-triangle-fill mt-1"></i>
            <div>
              <strong>Incident date is outside the selected policy period.</strong>
              <div class="small">
                Choose a date between {{ selectedPolicy?.startDate | date: 'dd MMM yyyy' }} and
                {{ selectedPolicy?.endDate | date: 'dd MMM yyyy' }}. The server will reject a claim
                outside the policy validity window.
              </div>
            </div>
          </div>

          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label" for="claimNumber">Claim number <span class="text-danger">*</span></label>
              <input
                id="claimNumber"
                type="text"
                class="form-control"
                formControlName="claimNumber"
                placeholder="e.g. CLM-2026-0001"
                [class.is-invalid]="isInvalid('claimNumber')" />
              <div class="invalid-feedback" *ngIf="errorFor('claimNumber') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="policyId">Policy <span class="text-danger">*</span></label>
              <select
                id="policyId"
                class="form-select"
                formControlName="policyId"
                [class.is-invalid]="isInvalid('policyId')">
                <option [ngValue]="null">Select a policy</option>
                <option *ngFor="let p of policies" [ngValue]="p.policyId">
                  {{ p.policyNumber }} — {{ p.customerName || 'Unknown customer' }} ({{ p.policyStatus }})
                </option>
              </select>
              <div class="invalid-feedback" *ngIf="errorFor('policyId') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="incidentDate">Incident date <span class="text-danger">*</span></label>
              <input
                id="incidentDate"
                type="date"
                class="form-control"
                formControlName="incidentDate"
                [class.is-invalid]="isInvalid('incidentDate')"
                [class.border-warning]="incidentOutsidePolicy" />
              <div class="invalid-feedback" *ngIf="errorFor('incidentDate') as msg">{{ msg }}</div>
              <div class="form-text text-warning" *ngIf="incidentOutsidePolicy && !errorFor('incidentDate')">
                Outside the selected policy validity window.
              </div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="claimDate">Claim date <span class="text-danger">*</span></label>
              <input
                id="claimDate"
                type="date"
                class="form-control"
                formControlName="claimDate"
                [class.is-invalid]="isInvalid('claimDate') || claimDateError" />
              <div class="invalid-feedback" *ngIf="errorFor('claimDate') as msg">{{ msg }}</div>
              <div class="invalid-feedback d-block" *ngIf="claimDateError">
                Claim date must be on or after the incident date.
              </div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="claimedAmount">Claimed amount <span class="text-danger">*</span></label>
              <div class="input-group has-validation">
                <span class="input-group-text">₹</span>
                <input
                  id="claimedAmount"
                  type="number"
                  class="form-control"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  formControlName="claimedAmount"
                  [class.is-invalid]="isInvalid('claimedAmount')" />
              </div>
              <div class="invalid-feedback d-block" *ngIf="errorFor('claimedAmount') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="approvedAmount">Approved amount</label>
              <div class="input-group has-validation">
                <span class="input-group-text">₹</span>
                <input
                  id="approvedAmount"
                  type="number"
                  class="form-control"
                  step="0.01"
                  min="0"
                  placeholder="Optional"
                  formControlName="approvedAmount"
                  [class.is-invalid]="isInvalid('approvedAmount') || approvedAmountError" />
              </div>
              <div class="invalid-feedback" *ngIf="errorFor('approvedAmount') as msg">{{ msg }}</div>
              <div class="invalid-feedback d-block" *ngIf="approvedAmountError">
                Approved amount cannot exceed the claimed amount.
              </div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="claimStatus">Claim status <span class="text-danger">*</span></label>
              <select
                id="claimStatus"
                class="form-select"
                formControlName="claimStatus"
                [class.is-invalid]="isInvalid('claimStatus')">
                <option *ngFor="let s of statuses" [ngValue]="s">{{ label(s) }}</option>
              </select>
              <div class="invalid-feedback" *ngIf="errorFor('claimStatus') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="remarks">Remarks</label>
              <textarea
                id="remarks"
                class="form-control"
                rows="3"
                maxlength="500"
                formControlName="remarks"
                placeholder="Optional notes about the claim"
                [class.is-invalid]="isInvalid('remarks')"></textarea>
              <div class="invalid-feedback" *ngIf="errorFor('remarks') as msg">{{ msg }}</div>
              <div class="form-text text-end">{{ form.get('remarks')?.value?.length || 0 }}/500</div>
            </div>
          </div>
        </div>

        <div class="bento-span-4 side-stack">
          <div class="bento-card bento-butter">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <span class="bento-section-title"><i class="bi bi-file-earmark-text me-2"></i>Policy Validity &amp; Claim Rules</span>
            </div>

            <div *ngIf="selectedPolicy as p">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <span class="bento-pill-tag code-identifier">{{ p.policyNumber }}</span>
                <app-status-badge [status]="p.policyStatus"></app-status-badge>
              </div>

              <div class="validity-window mb-3">
                <div class="detail-label">Coverage window</div>
                <div class="detail-value tabular-nums">
                  {{ p.startDate | date: 'dd MMM yyyy' }} – {{ p.endDate | date: 'dd MMM yyyy' }}
                </div>
                <div class="small text-muted mt-1" *ngIf="incidentOutsidePolicy">
                  <i class="bi bi-exclamation-triangle-fill me-1 text-warning"></i>
                  The chosen incident date is outside this window.
                </div>
              </div>

              <div class="row g-2 mb-3">
                <div class="col-6">
                  <div class="detail-label">Sum insured cap</div>
                  <div class="detail-value tabular-nums">{{ p.sumInsured | currency: 'INR' : 'symbol' : '1.2-2' }}</div>
                </div>
                <div class="col-6">
                  <div class="detail-label">Customer</div>
                  <div class="detail-value">{{ p.customerName || '—' }}</div>
                </div>
              </div>

              <a class="btn btn-sm btn-outline-secondary w-100" [routerLink]="['/policies', p.policyId]">
                View policy
              </a>
            </div>

            <div class="empty-state py-3" *ngIf="!selectedPolicy">
              <i class="bi bi-file-earmark-text"></i>
              Select a policy to review its coverage window and sum insured cap.
            </div>

            <div class="rules-box mt-3">
              <div class="detail-label mb-2">Claim guidance</div>
              <ul class="mb-0 ps-3 small text-muted">
                <li class="mb-1">The incident must occur within the selected policy's validity window.</li>
                <li class="mb-1">Claim date cannot be before the incident date.</li>
                <li class="mb-1">Approved amount is optional but cannot exceed the claimed amount.</li>
                <li>Remarks are limited to 500 characters.</li>
              </ul>
            </div>
          </div>

          <div class="d-grid gap-2">
            <button class="btn btn-primary" type="submit" [disabled]="saving">
              <span class="spinner-border spinner-border-sm me-2" *ngIf="saving"></span>
              {{ saving ? 'Saving...' : isEdit ? 'Save changes' : 'Register claim' }}
            </button>
            <a class="btn btn-outline-secondary" routerLink="/claims">Cancel</a>
          </div>
        </div>
      </div>
    </form>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .bento-card .form-control,
      .bento-card .form-select {
        background-color: rgba(255, 255, 255, 0.74);
      }
      .bento-card .input-group-text {
        background-color: rgba(255, 255, 255, 0.62);
      }
      .validity-window {
        background: rgba(255, 255, 255, 0.62);
        border: 1px solid rgba(255, 255, 255, 0.78);
        border-radius: 0.85rem;
        padding: 0.85rem 1rem;
      }
      .rules-box {
        padding-top: 0.85rem;
        border-top: 1px dashed rgba(148, 163, 184, 0.4);
      }
      .side-stack {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
    `
  ]
})
export class ClaimFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly claimService = inject(ClaimService);
  private readonly policyService = inject(PolicyService);

  form: FormGroup;
  policies: Policy[] = [];
  statuses = CLAIM_STATUSES;

  isEdit = false;
  claimId = 0;
  loading = true;
  saving = false;
  submitted = false;

  errorMessage: string | null = null;
  fieldErrors: Record<string, string> = {};

  constructor() {
    this.form = this.fb.group(
      {
        claimNumber: ['', [Validators.required, Validators.maxLength(50)]],
        policyId: [null as number | null, [Validators.required]],
        incidentDate: ['', [Validators.required]],
        claimDate: ['', [Validators.required]],
        claimedAmount: [null as number | null, [Validators.required, Validators.min(0.01)]],
        approvedAmount: [null as number | null, [Validators.min(0)]],
        claimStatus: ['SUBMITTED' as ClaimStatus, [Validators.required]],
        remarks: ['', [Validators.maxLength(500)]]
      },
      { validators: [claimDateValidator, approvedAmountValidator] }
    );
  }

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    this.claimId = rawId ? Number(rawId) : 0;
    this.isEdit = !!rawId && !Number.isNaN(this.claimId);

    this.loading = true;
    forkJoin({
      policies: this.policyService.getAll(),
      claim: this.isEdit ? this.claimService.getById(this.claimId) : of(null)
    }).subscribe({
      next: ({ policies, claim }) => {
        this.policies = policies;
        if (claim) {
          this.patchClaim(claim);
        } else {
          this.applyCreateDefaults();
        }
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      }
    });
  }

  private patchClaim(claim: Claim): void {
    this.form.patchValue({
      claimNumber: claim.claimNumber,
      policyId: claim.policyId,
      incidentDate: this.toDateInput(claim.incidentDate),
      claimDate: this.toDateInput(claim.claimDate),
      claimedAmount: claim.claimedAmount,
      approvedAmount: claim.approvedAmount ?? null,
      claimStatus: claim.claimStatus,
      remarks: claim.remarks ?? ''
    });
  }

  private applyCreateDefaults(): void {
    this.form.patchValue({ claimDate: this.today() });
    const policyId = Number(this.route.snapshot.queryParamMap.get('policyId'));
    if (policyId && !Number.isNaN(policyId)) {
      this.form.patchValue({ policyId });
    }
  }

  get selectedPolicy(): Policy | null {
    const policyId = Number(this.form.get('policyId')?.value);
    if (!policyId) {
      return null;
    }
    return this.policies.find((p) => p.policyId === policyId) ?? null;
  }

  get incidentOutsidePolicy(): boolean {
    const policy = this.selectedPolicy;
    const incident = this.form.get('incidentDate')?.value as string | null;
    if (!policy || !incident) {
      return false;
    }
    const start = this.toDateInput(policy.startDate);
    const end = this.toDateInput(policy.endDate);
    return incident < start || incident > end;
  }

  get claimDateError(): boolean {
    const claimTouched = this.form.get('claimDate')?.touched === true;
    return !!this.form.errors?.['claimDateBeforeIncident'] && (claimTouched || this.submitted);
  }

  get approvedAmountError(): boolean {
    const approvedTouched = this.form.get('approvedAmount')?.touched === true;
    return !!this.form.errors?.['approvedExceedsClaimed'] && (approvedTouched || this.submitted);
  }

  submit(): void {
    this.submitted = true;
    this.errorMessage = null;
    this.fieldErrors = {};
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.errorMessage = 'Please correct the highlighted fields before saving.';
      return;
    }

    const v = this.form.getRawValue();
    const approved =
      v.approvedAmount === null || v.approvedAmount === '' || v.approvedAmount === undefined
        ? null
        : Number(v.approvedAmount);
    const remarks = String(v.remarks ?? '').trim();

    const payload: ClaimPayload = {
      claimNumber: String(v.claimNumber ?? '').trim(),
      policyId: Number(v.policyId),
      incidentDate: String(v.incidentDate),
      claimDate: String(v.claimDate),
      claimedAmount: Number(v.claimedAmount),
      approvedAmount: approved,
      claimStatus: v.claimStatus as ClaimStatus,
      remarks: remarks || null
    };

    this.saving = true;
    const request$ = this.isEdit
      ? this.claimService.update(this.claimId, payload)
      : this.claimService.create(payload);

    request$.subscribe({
      next: (claim: Claim) => {
        this.saving = false;
        this.router.navigate(['/claims', claim.claimId]);
      },
      error: (err: unknown) => {
        this.saving = false;
        const api = extractApiError(err);
        this.errorMessage = api.message;
        this.fieldErrors = api.fieldErrors ?? {};
        this.form.markAllAsTouched();
      }
    });
  }

  isInvalid(name: string): boolean {
    if (this.fieldErrors[name]) {
      return true;
    }
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || this.submitted);
  }

  errorFor(name: string): string | null {
    const backend = this.fieldErrors[name];
    if (backend) {
      return backend;
    }
    const control = this.form.get(name);
    if (!control || !control.errors || !(control.touched || this.submitted)) {
      return null;
    }
    const e = control.errors;
    if (e['required']) {
      return 'This field is required.';
    }
    if (e['min']) {
      return `Value must be at least ${e['min'].min}.`;
    }
    if (e['max']) {
      return `Value must be at most ${e['max'].max}.`;
    }
    if (e['maxlength']) {
      return `Maximum ${e['maxlength'].requiredLength} characters allowed.`;
    }
    return 'Please enter a valid value.';
  }

  label(value: string): string {
    return value.replace(/_/g, ' ');
  }

  private toDateInput(value: string | null | undefined): string {
    return value ? value.substring(0, 10) : '';
  }

  private today(): string {
    return new Date().toISOString().substring(0, 10);
  }
}
