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

    <div class="bento-grid" *ngIf="!loading && claim">
      <div class="bento-card bento-cream bento-span-7">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="bento-pill-tag code-identifier">
              <i class="bi bi-shield-exclamation me-1"></i>{{ claim.claimNumber }}
            </span>
            <app-status-badge [status]="claim.claimStatus"></app-status-badge>
          </div>
          <span class="bento-pill-tag" *ngIf="(claim.pendingDocumentCount || 0) > 0">
            <i class="bi bi-exclamation-circle me-1"></i>{{ claim.pendingDocumentCount }} pending docs
          </span>
        </div>

        <div class="detail-grid">
          <div class="detail-item">
            <div class="detail-label">Linked policy</div>
            <div class="detail-value">
              <a class="code-identifier text-decoration-none" [routerLink]="['/policies', claim.policyId]">
                {{ claim.policyNumber || 'View policy' }}
              </a>
            </div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Customer</div>
            <div class="detail-value">{{ claim.customerName || '—' }}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Incident date</div>
            <div class="detail-value tabular-nums">{{ claim.incidentDate | date: 'dd MMM yyyy' }}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Claim date</div>
            <div class="detail-value tabular-nums">{{ claim.claimDate | date: 'dd MMM yyyy' }}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Policy start date</div>
            <div class="detail-value tabular-nums">{{ claim.policyStartDate | date: 'dd MMM yyyy' }}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Policy end date</div>
            <div class="detail-value tabular-nums">{{ claim.policyEndDate | date: 'dd MMM yyyy' }}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Sum insured</div>
            <div class="detail-value tabular-nums">{{ claim.sumInsured | currency: 'INR' : 'symbol' : '1.2-2' }}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Documents</div>
            <div class="detail-value">
              {{ documents.length }} total
              <span class="badge rounded-pill badge-soft-warning ms-1" *ngIf="(claim.pendingDocumentCount || 0) > 0">
                {{ claim.pendingDocumentCount }} pending
              </span>
            </div>
          </div>
        </div>

        <div class="hero-remarks mt-3">
          <div class="detail-label">Remarks</div>
          <div class="detail-value">{{ claim.remarks || '—' }}</div>
        </div>

        <div class="alert alert-warning mt-3 mb-0 py-2 small" *ngIf="incidentOutsidePolicy">
          <i class="bi bi-exclamation-triangle-fill me-1"></i>
          The incident date falls outside this policy's validity window.
        </div>
      </div>

      <div class="bento-card bento-lavender bento-span-5">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <span class="bento-section-title"><i class="bi bi-lightning-charge me-2"></i>Adjudication</span>
          <span class="bento-pill-tag">Status &amp; approved amount</span>
        </div>

        <div class="amount-row mb-3">
          <div class="amount-tile">
            <div class="detail-label">Claimed amount</div>
            <div class="amount-value tabular-nums">{{ claim.claimedAmount | currency: 'INR' : 'symbol' : '1.2-2' }}</div>
          </div>
          <div class="amount-tile">
            <div class="detail-label">Approved amount</div>
            <div class="amount-value tabular-nums">
              {{ claim.approvedAmount != null ? (claim.approvedAmount | currency: 'INR' : 'symbol' : '1.2-2') : '—' }}
            </div>
          </div>
        </div>

        <div class="glass-panel">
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

      <div class="bento-card bento-table-card bento-span-12">
        <div class="table-head">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="bento-section-title"><i class="bi bi-folder-check me-2"></i>Claim Documents Checklist</span>
            <span class="bento-pill-tag">{{ documents.length }} total</span>
          </div>
          <a class="btn btn-sm btn-primary" [routerLink]="['/documents/new']" [queryParams]="{ claimId: claim.claimId }">
            <i class="bi bi-plus-lg me-1"></i>Add Document
          </a>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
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
                <td class="small code-identifier">{{ d.documentReference }}</td>
                <td class="small text-nowrap tabular-nums">{{ d.receivedDate ? (d.receivedDate | date: 'dd MMM yyyy') : '—' }}</td>
                <td><app-status-badge [status]="d.verificationStatus"></app-status-badge></td>
                <td class="small text-muted">{{ d.remarks || '—' }}</td>
                <td class="text-end text-nowrap">
                  <span class="spinner-border spinner-border-sm text-secondary me-2" *ngIf="documentUpdatingId === d.documentId"></span>
                  <button
                    class="btn btn-sm btn-outline-secondary pill-btn me-1"
                    type="button"
                    title="Mark received"
                    aria-label="Mark received"
                    [disabled]="d.verificationStatus === 'RECEIVED' || documentUpdatingId === d.documentId"
                    (click)="setDocumentStatus(d, 'RECEIVED')">
                    <i class="bi bi-inbox"></i>
                  </button>
                  <button
                    class="btn btn-sm btn-outline-success pill-btn me-1"
                    type="button"
                    title="Mark verified"
                    aria-label="Mark verified"
                    [disabled]="d.verificationStatus === 'VERIFIED' || documentUpdatingId === d.documentId"
                    (click)="setDocumentStatus(d, 'VERIFIED')">
                    <i class="bi bi-check2-circle"></i>
                  </button>
                  <button
                    class="btn btn-sm btn-outline-danger pill-btn me-1"
                    type="button"
                    title="Mark rejected"
                    aria-label="Mark rejected"
                    [disabled]="d.verificationStatus === 'REJECTED' || documentUpdatingId === d.documentId"
                    (click)="setDocumentStatus(d, 'REJECTED')">
                    <i class="bi bi-x-circle"></i>
                  </button>
                  <a
                    class="btn btn-sm btn-outline-primary pill-btn"
                    [routerLink]="['/documents', d.documentId, 'edit']"
                    title="Edit document"
                    aria-label="Edit document">
                    <i class="bi bi-pencil"></i>
                  </a>
                </td>
              </tr>
              <tr *ngIf="!documents.length">
                <td colspan="6" class="border-0">
                  <div class="empty-state">
                    <i class="bi bi-folder2-open"></i>
                    No documents recorded for this claim.
                    <a [routerLink]="['/documents/new']" [queryParams]="{ claimId: claim.claimId }">Add document metadata</a>.
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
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
      .detail-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.9rem 1.25rem;
      }
      .hero-remarks {
        padding-top: 0.85rem;
        border-top: 1px dashed rgba(148, 163, 184, 0.35);
      }
      .amount-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.75rem;
      }
      .amount-tile {
        background: rgba(255, 255, 255, 0.62);
        border: 1px solid rgba(255, 255, 255, 0.78);
        border-radius: 0.85rem;
        padding: 0.85rem 1rem;
      }
      .amount-value {
        font-size: 1.1rem;
        font-weight: 700;
        color: #0f172a;
        white-space: nowrap;
      }
      .glass-panel {
        background: rgba(255, 255, 255, 0.6);
        border: 1px solid rgba(255, 255, 255, 0.78);
        border-radius: 1rem;
        padding: 1rem;
        backdrop-filter: blur(10px);
      }
      .glass-panel .form-control,
      .glass-panel .form-select {
        background-color: rgba(255, 255, 255, 0.78);
      }
      .glass-panel .input-group-text {
        background-color: rgba(255, 255, 255, 0.66);
      }
      .table-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 1rem 1.125rem;
        border-bottom: 1px solid rgba(148, 163, 184, 0.18);
      }
      .table > :not(caption) > * > * {
        padding-top: 0.7rem;
        padding-bottom: 0.7rem;
      }
      .pill-btn {
        width: 2rem;
        height: 2rem;
        padding: 0;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      @media (max-width: 575.98px) {
        .detail-grid,
        .amount-row {
          grid-template-columns: 1fr;
        }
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
