import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import {
  DOCUMENT_TYPES,
  VERIFICATION_STATUSES,
  Claim,
  ClaimDocument,
  ClaimDocumentPayload,
  VerificationStatus
} from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { ClaimDocumentService } from '../../services/claim-document.service';
import { ClaimService } from '../../services/claim.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-document-form',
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
      [title]="isEdit ? 'Edit Document' : 'Add Document Metadata'"
      [subtitle]="isEdit ? 'Update claim document metadata and verification status.' : 'Record metadata for a document required by a claim.'"
      backRoute="/documents"></app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>

    <app-loading-spinner *ngIf="loading" message="Loading document form..."></app-loading-spinner>

    <form *ngIf="!loading" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="bento-grid">
        <div class="bento-card bento-span-8">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <span class="bento-section-title"><i class="bi bi-folder-check me-2"></i>Document metadata</span>
            <span class="bento-pill-tag">{{ isEdit ? 'Editing metadata record' : 'New metadata record' }}</span>
          </div>

          <div class="linked-claim-strip mb-3" *ngIf="selectedClaim as c">
            <div class="d-flex flex-wrap align-items-start justify-content-between gap-2">
              <div>
                <div class="detail-label"><i class="bi bi-link-45deg me-1"></i>Linked claim</div>
                <div class="detail-value code-identifier">{{ c.claimNumber }}</div>
                <div class="small text-muted mt-1">
                  Policy {{ c.policyNumber || '—' }} · Customer {{ c.customerName || '—' }}
                </div>
              </div>
              <app-status-badge [status]="c.claimStatus"></app-status-badge>
            </div>
          </div>

          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label" for="claimId">Claim <span class="text-danger">*</span></label>
              <select
                id="claimId"
                class="form-select"
                formControlName="claimId"
                [class.is-invalid]="isInvalid('claimId')">
                <option [ngValue]="null">Select a claim</option>
                <option *ngFor="let c of claims" [ngValue]="c.claimId">
                  {{ c.claimNumber }} — {{ c.customerName || c.policyNumber || 'Unknown' }}
                </option>
              </select>
              <div class="invalid-feedback" *ngIf="errorFor('claimId') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="documentType">Document type <span class="text-danger">*</span></label>
              <select
                id="documentType"
                class="form-select"
                formControlName="documentType"
                [class.is-invalid]="isInvalid('documentType')">
                <option value="">Select a document type</option>
                <option *ngFor="let t of documentTypes" [value]="t">{{ label(t) }}</option>
              </select>
              <div class="invalid-feedback" *ngIf="errorFor('documentType') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="documentReference">Document reference <span class="text-danger">*</span></label>
              <input
                id="documentReference"
                type="text"
                class="form-control"
                maxlength="100"
                placeholder="e.g. DOC-2026-0042"
                formControlName="documentReference"
                [class.is-invalid]="isInvalid('documentReference')" />
              <div class="invalid-feedback" *ngIf="errorFor('documentReference') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="receivedDate">Received date</label>
              <input
                id="receivedDate"
                type="date"
                class="form-control"
                formControlName="receivedDate"
                [class.is-invalid]="isInvalid('receivedDate')" />
              <div class="invalid-feedback" *ngIf="errorFor('receivedDate') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="verificationStatus">Verification status <span class="text-danger">*</span></label>
              <select
                id="verificationStatus"
                class="form-select"
                formControlName="verificationStatus"
                [class.is-invalid]="isInvalid('verificationStatus')">
                <option *ngFor="let s of verificationStatuses" [ngValue]="s">{{ label(s) }}</option>
              </select>
              <div class="invalid-feedback" *ngIf="errorFor('verificationStatus') as msg">{{ msg }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="documentRemarks">Remarks</label>
              <textarea
                id="documentRemarks"
                class="form-control"
                rows="3"
                maxlength="500"
                placeholder="Optional notes about the document"
                formControlName="remarks"
                [class.is-invalid]="isInvalid('remarks')"></textarea>
              <div class="invalid-feedback" *ngIf="errorFor('remarks') as msg">{{ msg }}</div>
              <div class="form-text text-end">{{ form.get('remarks')?.value?.length || 0 }}/500</div>
            </div>
          </div>
        </div>

        <div class="bento-span-4 side-stack">
          <div class="bento-card bento-mint">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <span class="bento-section-title"><i class="bi bi-lightbulb me-2"></i>Metadata Checklist Guide</span>
            </div>

            <p class="small mb-3">
              IPACAS stores <strong>metadata only</strong> — the document reference, dates and verification state.
              No files are uploaded, so every document must be tracked through its verification status.
            </p>

            <div class="state-list mb-3">
              <div class="state-row" *ngFor="let g of verificationGuides">
                <app-status-badge [status]="g.status"></app-status-badge>
                <span class="small">{{ g.hint }}</span>
              </div>
            </div>

            <div class="rules-box">
              <div class="detail-label mb-2">Checklist rules</div>
              <ul class="mb-0 ps-3 small text-muted">
                <li class="mb-1">Pending and rejected documents appear in the outstanding checklist.</li>
                <li class="mb-1">Received date is optional but helps audit the claim file.</li>
                <li class="mb-1">References are limited to 100 characters.</li>
                <li>Remarks are limited to 500 characters.</li>
              </ul>
            </div>
          </div>

          <div class="d-grid gap-2">
            <button class="btn btn-primary" type="submit" [disabled]="saving">
              <span class="spinner-border spinner-border-sm me-2" *ngIf="saving"></span>
              {{ saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add document' }}
            </button>
            <a class="btn btn-outline-secondary" routerLink="/documents">Cancel</a>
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
      .linked-claim-strip {
        background: rgba(255, 255, 255, 0.62);
        border: 1px solid rgba(255, 255, 255, 0.78);
        border-radius: 0.85rem;
        padding: 0.85rem 1rem;
      }
      .state-list {
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
      }
      .state-row {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        background: rgba(255, 255, 255, 0.58);
        border: 1px solid rgba(255, 255, 255, 0.78);
        border-radius: 0.75rem;
        padding: 0.5rem 0.65rem;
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
export class DocumentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly documentService = inject(ClaimDocumentService);
  private readonly claimService = inject(ClaimService);

  form: FormGroup;
  claims: Claim[] = [];
  documentTypes = DOCUMENT_TYPES;
  verificationStatuses = VERIFICATION_STATUSES;

  readonly verificationGuides: Array<{ status: VerificationStatus; hint: string }> = [
    { status: 'PENDING', hint: 'Requested but not yet received — stays on the outstanding checklist.' },
    { status: 'RECEIVED', hint: 'Received and awaiting verification review.' },
    { status: 'VERIFIED', hint: 'Checked and accepted for claim adjudication.' },
    { status: 'REJECTED', hint: 'Rejected — correction or replacement required.' }
  ];

  isEdit = false;
  documentId = 0;
  loading = true;
  saving = false;
  submitted = false;

  errorMessage: string | null = null;
  fieldErrors: Record<string, string> = {};

  constructor() {
    this.form = this.fb.group({
      claimId: [null as number | null, [Validators.required]],
      documentType: ['', [Validators.required]],
      documentReference: ['', [Validators.required, Validators.maxLength(100)]],
      receivedDate: [null as string | null],
      verificationStatus: ['PENDING' as VerificationStatus, [Validators.required]],
      remarks: ['', [Validators.maxLength(500)]]
    });
  }

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    this.documentId = rawId ? Number(rawId) : 0;
    this.isEdit = !!rawId && !Number.isNaN(this.documentId);

    this.loading = true;
    forkJoin({
      claims: this.claimService.getAll(),
      document: this.isEdit ? this.documentService.getById(this.documentId) : of(null)
    }).subscribe({
      next: ({ claims, document }) => {
        this.claims = claims;
        if (document) {
          this.patchDocument(document);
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

  private patchDocument(document: ClaimDocument): void {
    this.form.patchValue({
      claimId: document.claimId,
      documentType: document.documentType,
      documentReference: document.documentReference,
      receivedDate: document.receivedDate ? this.toDateInput(document.receivedDate) : null,
      verificationStatus: document.verificationStatus,
      remarks: document.remarks ?? ''
    });
  }

  private applyCreateDefaults(): void {
    const claimId = Number(this.route.snapshot.queryParamMap.get('claimId'));
    if (claimId && !Number.isNaN(claimId)) {
      this.form.patchValue({ claimId });
    }
  }

  get selectedClaim(): Claim | null {
    const claimId = Number(this.form.get('claimId')?.value);
    if (!claimId) {
      return null;
    }
    return this.claims.find((c) => c.claimId === claimId) ?? null;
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
    const remarks = String(v.remarks ?? '').trim();
    const payload: ClaimDocumentPayload = {
      claimId: Number(v.claimId),
      documentType: String(v.documentType),
      documentReference: String(v.documentReference ?? '').trim(),
      receivedDate: v.receivedDate ? String(v.receivedDate) : null,
      verificationStatus: v.verificationStatus as VerificationStatus,
      remarks: remarks || null
    };

    this.saving = true;
    const request$ = this.isEdit
      ? this.documentService.update(this.documentId, payload)
      : this.documentService.create(payload);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.router.navigate(['/documents']);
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
}
