import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  CLAIM_STATUSES,
  Claim,
  ClaimDocument,
  ClaimDocumentPayload,
  ClaimPayload,
  ClaimStatus,
  VerificationStatus
} from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { ClaimDocumentService } from '../../services/claim-document.service';
import { ClaimService } from '../../services/claim.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-claim-detail',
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
      [title]="claim ? claim.claimNumber : 'Claim Details'"
      [subtitle]="claim ? claim.customerName || claim.policyNumber || 'Claim summary' : 'Loading claim...'"
      backRoute="/claims">
      <ng-container *ngIf="claim">
        <a class="btn btn-outline-secondary me-2" [routerLink]="['/claims', claim.claimId, 'edit']">
          <i class="bi bi-pencil me-1"></i>Edit
        </a>
        <button class="btn btn-outline-danger me-2" type="button" (click)="confirmDelete()">
          <i class="bi bi-trash me-1"></i>Delete
        </button>
        <a class="btn btn-primary" [routerLink]="['/documents/new']" [queryParams]="{ claimId: claim.claimId }">
          <i class="bi bi-plus-lg me-1"></i>Add Document Metadata
        </a>
      </ng-container>
    </app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>
    <app-alert-banner type="success" [message]="successMessage" (dismissed)="successMessage = null"></app-alert-banner>

    <app-loading-spinner *ngIf="loading" message="Loading claim..."></app-loading-spinner>

    <div class="row g-3" *ngIf="!loading && claim">
      <div class="col-lg-8">
        <div class="card border-0 shadow-sm mb-3">
          <div class="card-header bg-white d-flex justify-content-between align-items-center">
            <span class="fw-semibold"><i class="bi bi-shield-exclamation me-2 text-primary"></i>Claim summary</span>
            <app-status-badge [status]="claim.claimStatus"></app-status-badge>
          </div>
          <div class="card-body">
            <div class="row g-3">
              <div class="col-md-6">
                <dl class="row mb-0 small">
                  <dt class="col-5 text-muted fw-normal">Claim number</dt>
                  <dd class="col-7 fw-semibold">{{ claim.claimNumber }}</dd>
                  <dt class="col-5 text-muted fw-normal">Policy</dt>
                  <dd class="col-7">
                    <a [routerLink]="['/policies', claim.policyId]">{{ claim.policyNumber || 'View policy' }}</a>
                  </dd>
                  <dt class="col-5 text-muted fw-normal">Customer</dt>
                  <dd class="col-7">{{ claim.customerName || '—' }}</dd>
                  <dt class="col-5 text-muted fw-normal">Incident date</dt>
                  <dd class="col-7">{{ claim.incidentDate | date: 'dd MMM yyyy' }}</dd>
                  <dt class="col-5 text-muted fw-normal">Claim date</dt>
                  <dd class="col-7">{{ claim.claimDate | date: 'dd MMM yyyy' }}</dd>
                </dl>
              </div>
              <div class="col-md-6">
                <dl class="row mb-0 small">
                  <dt class="col-5 text-muted fw-normal">Claimed amount</dt>
                  <dd class="col-7 money">{{ claim.claimedAmount | currency: 'INR' : 'symbol' : '1.2-2' }}</dd>
                  <dt class="col-5 text-muted fw-normal">Approved amount</dt>
                  <dd class="col-7 money">
                    {{ claim.approvedAmount != null ? (claim.approvedAmount | currency: 'INR' : 'symbol' : '1.2-2') : '—' }}
                  </dd>
                  <dt class="col-5 text-muted fw-normal">Documents</dt>
                  <dd class="col-7">
                    {{ documents.length }} total
                    <span class="badge text-bg-warning ms-1" *ngIf="(claim.pendingDocumentCount || 0) > 0">
                      {{ claim.pendingDocumentCount }} pending
                    </span>
                  </dd>
                  <dt class="col-5 text-muted fw-normal">Remarks</dt>
                  <dd class="col-7">{{ claim.remarks || '—' }}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div class="card border-0 shadow-sm mb-3">
          <div class="card-header bg-white fw-semibold">
            <i class="bi bi-file-earmark-text me-2 text-primary"></i>Linked policy period
          </div>
          <div class="card-body">
            <div class="row g-3 small">
              <div class="col-md-3">
                <div class="text-muted">Policy</div>
                <div class="fw-semibold">
                  <a [routerLink]="['/policies', claim.policyId]">{{ claim.policyNumber || '—' }}</a>
                </div>
              </div>
              <div class="col-md-3">
                <div class="text-muted">Start date</div>
                <div class="fw-semibold">{{ claim.policyStartDate | date: 'dd MMM yyyy' }}</div>
              </div>
              <div class="col-md-3">
                <div class="text-muted">End date</div>
                <div class="fw-semibold">{{ claim.policyEndDate | date: 'dd MMM yyyy' }}</div>
              </div>
              <div class="col-md-3">
                <div class="text-muted">Sum insured</div>
                <div class="fw-semibold money">{{ claim.sumInsured | currency: 'INR' : 'symbol' : '1.2-2' }}</div>
              </div>
            </div>
            <div class="alert alert-warning mt-3 mb-0 py-2 small" *ngIf="incidentOutsidePolicy">
              <i class="bi bi-exclamation-triangle-fill me-1"></i>
              The incident date falls outside this policy's validity window.
            </div>
          </div>
        </div>

        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white d-flex justify-content-between align-items-center">
            <span class="fw-semibold"><i class="bi bi-folder-check me-2 text-primary"></i>Document checklist</span>
            <a class="btn btn-sm btn-outline-primary" [routerLink]="['/documents/new']" [queryParams]="{ claimId: claim.claimId }">
              <i class="bi bi-plus-lg me-1"></i>Add Document Metadata
            </a>
          </div>
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th>Type</th>
                  <th>Reference</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let d of documents">
                  <td class="small fw-semibold">{{ label(d.documentType) }}</td>
                  <td class="small">{{ d.documentReference }}</td>
                  <td class="small text-nowrap">{{ d.receivedDate ? (d.receivedDate | date: 'dd MMM yyyy') : '—' }}</td>
                  <td><app-status-badge [status]="d.verificationStatus"></app-status-badge></td>
                  <td class="small text-muted">{{ d.remarks || '—' }}</td>
                  <td class="text-end text-nowrap">
                    <span class="spinner-border spinner-border-sm text-secondary me-2" *ngIf="documentUpdatingId === d.documentId"></span>
                    <button
                      class="btn btn-sm btn-outline-secondary me-1"
                      type="button"
                      title="Mark received"
                      aria-label="Mark received"
                      [disabled]="d.verificationStatus === 'RECEIVED' || documentUpdatingId === d.documentId"
                      (click)="setDocumentStatus(d, 'RECEIVED')">
                      <i class="bi bi-inbox"></i>
                    </button>
                    <button
                      class="btn btn-sm btn-outline-success me-1"
                      type="button"
                      title="Mark verified"
                      aria-label="Mark verified"
                      [disabled]="d.verificationStatus === 'VERIFIED' || documentUpdatingId === d.documentId"
                      (click)="setDocumentStatus(d, 'VERIFIED')">
                      <i class="bi bi-check2-circle"></i>
                    </button>
                    <button
                      class="btn btn-sm btn-outline-danger me-1"
                      type="button"
                      title="Mark rejected"
                      aria-label="Mark rejected"
                      [disabled]="d.verificationStatus === 'REJECTED' || documentUpdatingId === d.documentId"
                      (click)="setDocumentStatus(d, 'REJECTED')">
                      <i class="bi bi-x-circle"></i>
                    </button>
                    <a
                      class="btn btn-sm btn-outline-primary"
                      [routerLink]="['/documents', d.documentId, 'edit']"
                      title="Edit document"
                      aria-label="Edit document">
                      <i class="bi bi-pencil"></i>
                    </a>
                  </td>
                </tr>
                <tr *ngIf="!documents.length">
                  <td colspan="6" class="text-center text-muted py-4">
                    <i class="bi bi-folder2-open fs-4 d-block mb-2"></i>
                    No documents recorded for this claim.
                    <a [routerLink]="['/documents/new']" [queryParams]="{ claimId: claim.claimId }">Add document metadata</a>.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white fw-semibold">
            <i class="bi bi-lightning-charge me-2 text-warning"></i>Status &amp; approved amount
          </div>
          <div class="card-body">
            <form [formGroup]="updateForm" (ngSubmit)="submitUpdate()" novalidate>
              <div class="mb-3">
                <label class="form-label" for="quickClaimStatus">Claim status <span class="text-danger">*</span></label>
                <select
                  id="quickClaimStatus"
                  class="form-select"
                  formControlName="claimStatus"
                  [class.is-invalid]="isUpdateInvalid('claimStatus')">
                  <option *ngFor="let s of statuses" [ngValue]="s">{{ label(s) }}</option>
                </select>
                <div class="invalid-feedback" *ngIf="updateErrorFor('claimStatus') as msg">{{ msg }}</div>
              </div>
              <div class="mb-3">
                <label class="form-label" for="quickApprovedAmount">Approved amount</label>
                <div class="input-group has-validation">
                  <span class="input-group-text">₹</span>
                  <input
                    id="quickApprovedAmount"
                    type="number"
                    class="form-control"
                    step="0.01"
                    min="0"
                    placeholder="Not approved yet"
                    formControlName="approvedAmount"
                    [class.is-invalid]="isUpdateInvalid('approvedAmount')" />
                </div>
                <div class="invalid-feedback d-block" *ngIf="updateErrorFor('approvedAmount') as msg">{{ msg }}</div>
                <div class="form-text">
                  Claimed amount: {{ claim.claimedAmount | currency: 'INR' : 'symbol' : '1.2-2' }}
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label" for="quickRemarks">Remarks</label>
                <textarea
                  id="quickRemarks"
                  class="form-control"
                  rows="3"
                  maxlength="500"
                  formControlName="remarks"
                  placeholder="Assessment notes"
                  [class.is-invalid]="isUpdateInvalid('remarks')"></textarea>
                <div class="invalid-feedback" *ngIf="updateErrorFor('remarks') as msg">{{ msg }}</div>
                <div class="form-text text-end">{{ updateForm.get('remarks')?.value?.length || 0 }}/500</div>
              </div>
              <div class="alert alert-danger py-2 small" *ngIf="updateError">{{ updateError }}</div>
              <button class="btn btn-primary w-100" type="submit" [disabled]="updateSaving">
                <span class="spinner-border spinner-border-sm me-2" *ngIf="updateSaving"></span>
                {{ updateSaving ? 'Updating...' : 'Update Claim' }}
              </button>
            </form>
          </div>
        </div>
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
      (cancelled)="showDeleteDialog = false"></app-confirm-dialog>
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
export class ClaimDetailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly claimService = inject(ClaimService);
  private readonly documentService = inject(ClaimDocumentService);

  claim: Claim | null = null;
  documents: ClaimDocument[] = [];
  claimId = 0;
  loading = true;
  statuses = CLAIM_STATUSES;

  errorMessage: string | null = null;
  successMessage: string | null = null;

  updateForm: FormGroup;
  updateSaving = false;
  updateError: string | null = null;
  updateFieldErrors: Record<string, string> = {};

  documentUpdatingId: number | null = null;

  showDeleteDialog = false;
  deleting = false;
  deleteMessage = '';

  constructor() {
    this.updateForm = this.fb.group({
      claimStatus: ['SUBMITTED' as ClaimStatus, [Validators.required]],
      approvedAmount: [null as number | null, [Validators.min(0)]],
      remarks: ['', [Validators.maxLength(500)]]
    });
  }

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    this.claimId = rawId ? Number(rawId) : 0;
    if (!rawId || Number.isNaN(this.claimId)) {
      this.errorMessage = 'Invalid claim id.';
      this.loading = false;
      return;
    }

    forkJoin({
      claim: this.claimService.getById(this.claimId),
      documents: this.documentService.getAll({ claimId: this.claimId })
    }).subscribe({
      next: ({ claim, documents }) => {
        this.claim = claim;
        this.documents = documents;
        this.patchUpdateForm(claim);
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      }
    });
  }

  private patchUpdateForm(claim: Claim): void {
    this.updateForm.patchValue({
      claimStatus: claim.claimStatus,
      approvedAmount: claim.approvedAmount ?? null,
      remarks: claim.remarks ?? ''
    });
  }

  get incidentOutsidePolicy(): boolean {
    const claim = this.claim;
    if (!claim || !claim.policyStartDate || !claim.policyEndDate) {
      return false;
    }
    const incident = this.toDateInput(claim.incidentDate);
    return incident < this.toDateInput(claim.policyStartDate) || incident > this.toDateInput(claim.policyEndDate);
  }

  submitUpdate(): void {
    if (!this.claim) {
      return;
    }
    this.updateError = null;
    this.updateFieldErrors = {};
    this.updateForm.markAllAsTouched();

    const v = this.updateForm.getRawValue();
    if (this.updateForm.invalid) {
      this.updateError = 'Please correct the highlighted fields.';
      return;
    }
    const approved =
      v.approvedAmount === null || v.approvedAmount === '' || v.approvedAmount === undefined
        ? null
        : Number(v.approvedAmount);
    if (approved !== null && approved > this.claim.claimedAmount) {
      this.updateError = 'Approved amount cannot exceed the claimed amount.';
      return;
    }

    const remarks = String(v.remarks ?? '').trim();
    const payload: ClaimPayload = {
      claimNumber: this.claim.claimNumber,
      policyId: this.claim.policyId,
      incidentDate: this.toDateInput(this.claim.incidentDate),
      claimDate: this.toDateInput(this.claim.claimDate),
      claimedAmount: this.claim.claimedAmount,
      approvedAmount: approved,
      claimStatus: v.claimStatus as ClaimStatus,
      remarks: remarks || null
    };

    this.updateSaving = true;
    this.claimService.update(this.claim.claimId, payload).subscribe({
      next: (claim) => {
        this.claim = claim;
        this.patchUpdateForm(claim);
        this.updateSaving = false;
        this.successMessage = `Claim ${claim.claimNumber} updated.`;
      },
      error: (err: unknown) => {
        this.updateSaving = false;
        const api = extractApiError(err);
        this.updateError = api.message;
        this.updateFieldErrors = api.fieldErrors ?? {};
      }
    });
  }

  setDocumentStatus(document: ClaimDocument, status: VerificationStatus): void {
    const payload: ClaimDocumentPayload = {
      claimId: document.claimId,
      documentType: document.documentType,
      documentReference: document.documentReference,
      receivedDate:
        status === 'RECEIVED' && !document.receivedDate
          ? this.today()
          : document.receivedDate ?? null,
      verificationStatus: status,
      remarks: document.remarks ?? null
    };
    this.documentUpdatingId = document.documentId;
    this.errorMessage = null;
    this.documentService.update(document.documentId, payload).subscribe({
      next: (updated) => {
        this.documents = this.documents.map((d) =>
          d.documentId === updated.documentId ? updated : d
        );
        this.documentUpdatingId = null;
        this.successMessage = `Document ${updated.documentReference} marked ${this.label(status).toLowerCase()}.`;
        if (this.claim) {
          const pending = this.documents.filter(
            (d) => d.verificationStatus === 'PENDING' || d.verificationStatus === 'REJECTED'
          ).length;
          this.claim = { ...this.claim, pendingDocumentCount: pending, documentCount: this.documents.length };
        }
      },
      error: (err: unknown) => {
        this.documentUpdatingId = null;
        this.errorMessage = extractApiError(err).message;
      }
    });
  }

  confirmDelete(): void {
    if (!this.claim) {
      return;
    }
    this.deleteMessage = `Delete claim ${this.claim.claimNumber}? This action cannot be undone.`;
    this.showDeleteDialog = true;
  }

  deleteClaim(): void {
    if (!this.claim) {
      return;
    }
    const claim = this.claim;
    this.deleting = true;
    this.errorMessage = null;
    this.claimService.delete(claim.claimId).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteDialog = false;
        this.router.navigate(['/claims']);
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

  isUpdateInvalid(name: string): boolean {
    if (this.updateFieldErrors[name]) {
      return true;
    }
    const control = this.updateForm.get(name);
    return !!control && control.invalid && control.touched;
  }

  updateErrorFor(name: string): string | null {
    const backend = this.updateFieldErrors[name];
    if (backend) {
      return backend;
    }
    const control = this.updateForm.get(name);
    if (!control || !control.errors || !control.touched) {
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
