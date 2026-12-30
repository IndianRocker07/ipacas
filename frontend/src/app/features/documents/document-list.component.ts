import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  Claim,
  ClaimDocument,
  ClaimDocumentPayload,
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

type DocumentTab = 'ALL' | 'PENDING_REJECTED' | 'VERIFIED' | 'RECEIVED';

@Component({
  selector: 'app-document-list',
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
    <app-page-header
      title="Claim Documents"
      subtitle="Checklist of required claim documentation and pending verification.">
      <a class="btn btn-primary" routerLink="/documents/new">
        <i class="bi bi-plus-lg me-1"></i>Add Document Metadata
      </a>
    </app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>
    <app-alert-banner type="success" [message]="successMessage" (dismissed)="successMessage = null"></app-alert-banner>

    <div class="bento-grid mb-3">
      <div class="bento-card bento-card-hover bento-butter bento-span-4">
        <div class="bento-kpi">
          <div class="d-flex align-items-start justify-content-between gap-2">
            <div>
              <div class="bento-kpi-label">Attention Queue</div>
              <div class="bento-kpi-value tabular-nums">{{ countFor('PENDING_REJECTED') }}</div>
              <div class="bento-kpi-meta">Pending &amp; rejected documents</div>
            </div>
            <span class="bento-icon-chip chip-butter"><i class="bi bi-exclamation-triangle"></i></span>
          </div>
        </div>
      </div>

      <div class="bento-card bento-card-hover bento-mint bento-span-4">
        <div class="bento-kpi">
          <div class="d-flex align-items-start justify-content-between gap-2">
            <div>
              <div class="bento-kpi-label">Verified Documents</div>
              <div class="bento-kpi-value tabular-nums">{{ countFor('VERIFIED') }}</div>
              <div class="bento-kpi-meta">Cleared for claim adjudication</div>
            </div>
            <span class="bento-icon-chip chip-mint"><i class="bi bi-check2-circle"></i></span>
          </div>
        </div>
      </div>

      <div class="bento-card bento-card-hover bento-lavender bento-span-4">
        <div class="bento-kpi">
          <div class="d-flex align-items-start justify-content-between gap-2">
            <div>
              <div class="bento-kpi-label">Document Metadata Records</div>
              <div class="bento-kpi-value tabular-nums">{{ documents.length }}</div>
              <div class="bento-kpi-meta">{{ countFor('RECEIVED') }} received · {{ claims.length }} claims</div>
            </div>
            <span class="bento-icon-chip chip-lavender"><i class="bi bi-folder-check"></i></span>
          </div>
        </div>
      </div>
    </div>

    <div class="bento-card bento-filter-bar mb-3">
      <div class="d-flex flex-wrap gap-2 mb-3">
        <button
          class="filter-pill"
          type="button"
          *ngFor="let tab of tabs"
          [class.active]="activeTab === tab.key"
          [attr.aria-pressed]="activeTab === tab.key"
          (click)="activeTab = tab.key">
          {{ tab.label }}
          <span class="pill-count">{{ countFor(tab.key) }}</span>
        </button>
      </div>
      <div class="row g-2 align-items-end">
        <div class="col-md-5">
          <label class="form-label small text-uppercase text-muted fw-semibold" for="documentSearch">Search</label>
          <div class="input-group">
            <span class="input-group-text"><i class="bi bi-search"></i></span>
            <input
              id="documentSearch"
              type="text"
              class="form-control"
              placeholder="Reference, claim or document type..."
              [(ngModel)]="search"
              (keyup.enter)="loadDocuments()" />
          </div>
        </div>
        <div class="col-md-4">
          <label class="form-label small text-uppercase text-muted fw-semibold" for="claimFilter">Claim</label>
          <select id="claimFilter" class="form-select" [(ngModel)]="claimFilter" (change)="loadDocuments()">
            <option [ngValue]="null">All claims</option>
            <option *ngFor="let c of claims" [ngValue]="c.claimId">
              {{ c.claimNumber }} — {{ c.customerName || 'Unknown customer' }}
            </option>
          </select>
        </div>
        <div class="col-md-3 d-flex gap-2">
          <button class="btn btn-primary flex-grow-1" type="button" (click)="loadDocuments()">
            <i class="bi bi-funnel me-1"></i>Apply
          </button>
          <button class="btn btn-outline-secondary" type="button" (click)="resetFilters()" title="Reset filters">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
        </div>
      </div>
    </div>

    <app-loading-spinner *ngIf="loading" message="Loading claim documents..."></app-loading-spinner>

    <div class="bento-card bento-table-card" *ngIf="!loading">
      <div class="table-head">
        <span class="bento-section-title"><i class="bi bi-folder-check me-2"></i>Document checklist</span>
        <span class="bento-pill-tag">{{ filteredDocuments.length }} shown</span>
      </div>
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Document type</th>
              <th>Reference</th>
              <th>Claim #</th>
              <th>Policy #</th>
              <th>Received</th>
              <th>Status</th>
              <th>Remarks</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let d of filteredDocuments">
              <td class="small fw-semibold">{{ label(d.documentType) }}</td>
              <td class="small code-identifier">{{ d.documentReference }}</td>
              <td>
                <a class="code-identifier fw-semibold text-decoration-none" [routerLink]="['/claims', d.claimId]">
                  {{ d.claimNumber || ('#' + d.claimId) }}
                </a>
              </td>
              <td class="small code-identifier">{{ d.policyNumber || '—' }}</td>
              <td class="small text-nowrap tabular-nums">{{ d.receivedDate ? (d.receivedDate | date: 'dd MMM yyyy') : '—' }}</td>
              <td><app-status-badge [status]="d.verificationStatus"></app-status-badge></td>
              <td class="small text-muted">{{ d.remarks || '—' }}</td>
              <td class="text-end text-nowrap">
                <button
                  class="btn btn-sm btn-outline-success pill-btn me-1"
                  type="button"
                  title="Verify document"
                  aria-label="Verify document"
                  [disabled]="d.verificationStatus === 'VERIFIED'"
                  (click)="setStatus(d, 'VERIFIED')">
                  <i class="bi bi-check2-circle"></i>
                </button>
                <button
                  class="btn btn-sm btn-outline-danger pill-btn me-1"
                  type="button"
                  title="Reject document"
                  aria-label="Reject document"
                  [disabled]="d.verificationStatus === 'REJECTED'"
                  (click)="setStatus(d, 'REJECTED')">
                  <i class="bi bi-x-circle"></i>
                </button>
                <a
                  class="btn btn-sm btn-outline-primary pill-btn me-1"
                  [routerLink]="['/documents', d.documentId, 'edit']"
                  title="Edit document"
                  aria-label="Edit document">
                  <i class="bi bi-pencil"></i>
                </a>
                <button
                  class="btn btn-sm btn-outline-danger pill-btn"
                  type="button"
                  title="Delete document"
                  aria-label="Delete document"
                  (click)="confirmDelete(d)">
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
            <tr *ngIf="!filteredDocuments.length">
              <td colspan="8" class="border-0">
                <div class="empty-state">
                  <i class="bi bi-folder2-open"></i>
                  No documents match this view.
                  <a routerLink="/documents/new">Add document metadata</a>.
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-confirm-dialog
      [visible]="showDeleteDialog"
      title="Delete Document"
      [message]="deleteMessage"
      confirmLabel="Delete Document"
      confirmVariant="danger"
      [loading]="deleting"
      (confirmed)="deleteDocument()"
      (cancelled)="cancelDelete()"></app-confirm-dialog>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .bento-filter-bar .form-control,
      .bento-filter-bar .form-select,
      .bento-filter-bar .input-group-text {
        background-color: rgba(255, 255, 255, 0.72);
      }
      .filter-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        border: 1px solid rgba(148, 163, 184, 0.28);
        background: rgba(255, 255, 255, 0.55);
        color: #475569;
        font-size: 0.8125rem;
        font-weight: 600;
        padding: 0.4rem 0.85rem;
        border-radius: 999px;
        transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
      }
      .filter-pill:hover {
        background: rgba(255, 255, 255, 0.85);
        color: #0f172a;
      }
      .filter-pill.active {
        background: linear-gradient(135deg, #ede9fe, #ddd6fe);
        border-color: #c4b5fd;
        color: #5b21b6;
        box-shadow: 0 4px 12px rgba(139, 92, 246, 0.18);
      }
      .pill-count {
        background: rgba(255, 255, 255, 0.78);
        border-radius: 999px;
        padding: 0 0.45rem;
        font-size: 0.72rem;
        line-height: 1.35rem;
        font-variant-numeric: tabular-nums;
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
    `
  ]
})
export class DocumentListComponent implements OnInit {
  private readonly documentService = inject(ClaimDocumentService);
  private readonly claimService = inject(ClaimService);
  private readonly route = inject(ActivatedRoute);

  documents: ClaimDocument[] = [];
  claims: Claim[] = [];
  search = '';
  claimFilter: number | null = null;
  activeTab: DocumentTab = 'ALL';
  loading = false;

  errorMessage: string | null = null;
  successMessage: string | null = null;

  tabs: Array<{ key: DocumentTab; label: string }> = [
    { key: 'ALL', label: 'All Documents' },
    { key: 'PENDING_REJECTED', label: 'Pending & Rejected' },
    { key: 'VERIFIED', label: 'Verified' },
    { key: 'RECEIVED', label: 'Received' }
  ];

  showDeleteDialog = false;
  deleting = false;
  deleteMessage = '';
  private pendingDelete: ClaimDocument | null = null;

  ngOnInit(): void {
    const query = this.route.snapshot.queryParamMap;
    const verification = (query.get('verificationStatus') || '').toUpperCase();
    if (verification === 'VERIFIED' || verification === 'RECEIVED') {
      this.activeTab = verification;
    } else if (verification === 'PENDING' || verification === 'REJECTED') {
      this.activeTab = 'PENDING_REJECTED';
    }
    const claimId = Number(query.get('claimId'));
    if (claimId && !Number.isNaN(claimId)) {
      this.claimFilter = claimId;
    }
    this.loadClaims();
    this.loadDocuments();
  }

  loadClaims(): void {
    this.claimService.getAll().subscribe({
      next: (claims) => {
        this.claims = claims;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
      }
    });
  }

  loadDocuments(): void {
    this.loading = true;
    this.errorMessage = null;
    this.documentService
      .getAll({
        search: this.search.trim() || undefined,
        claimId: this.claimFilter ?? undefined
      })
      .subscribe({
        next: (documents) => {
          this.documents = documents;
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
    this.claimFilter = null;
    this.activeTab = 'ALL';
    this.loadDocuments();
  }

  get filteredDocuments(): ClaimDocument[] {
    switch (this.activeTab) {
      case 'PENDING_REJECTED':
        return this.documents.filter(
          (d) => d.verificationStatus === 'PENDING' || d.verificationStatus === 'REJECTED'
        );
      case 'VERIFIED':
        return this.documents.filter((d) => d.verificationStatus === 'VERIFIED');
      case 'RECEIVED':
        return this.documents.filter((d) => d.verificationStatus === 'RECEIVED');
      default:
        return this.documents;
    }
  }

  countFor(tab: DocumentTab): number {
    switch (tab) {
      case 'PENDING_REJECTED':
        return this.documents.filter(
          (d) => d.verificationStatus === 'PENDING' || d.verificationStatus === 'REJECTED'
        ).length;
      case 'VERIFIED':
        return this.documents.filter((d) => d.verificationStatus === 'VERIFIED').length;
      case 'RECEIVED':
        return this.documents.filter((d) => d.verificationStatus === 'RECEIVED').length;
      default:
        return this.documents.length;
    }
  }

  setStatus(document: ClaimDocument, status: VerificationStatus): void {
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
    this.errorMessage = null;
    this.documentService.update(document.documentId, payload).subscribe({
      next: (updated) => {
        this.documents = this.documents.map((d) =>
          d.documentId === updated.documentId ? updated : d
        );
        this.successMessage = `Document ${updated.documentReference} marked ${this.label(status).toLowerCase()}.`;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
      }
    });
  }

  confirmDelete(document: ClaimDocument): void {
    this.pendingDelete = document;
    this.deleteMessage = `Delete document ${document.documentReference}? This action cannot be undone.`;
    this.showDeleteDialog = true;
  }

  cancelDelete(): void {
    this.showDeleteDialog = false;
    this.pendingDelete = null;
  }

  deleteDocument(): void {
    if (!this.pendingDelete) {
      return;
    }
    const document = this.pendingDelete;
    this.deleting = true;
    this.errorMessage = null;
    this.documentService.delete(document.documentId).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteDialog = false;
        this.pendingDelete = null;
        this.successMessage = `Document ${document.documentReference} deleted.`;
        this.loadDocuments();
      },
      error: (err: unknown) => {
        this.deleting = false;
        this.showDeleteDialog = false;
        const api = extractApiError(err);
        let message = api.message;
        if (err instanceof HttpErrorResponse && err.status === 409) {
          message += ' This document is still referenced and cannot be deleted.';
        }
        this.errorMessage = message;
      }
    });
  }

  label(value: string): string {
    return value.replace(/_/g, ' ');
  }

  private today(): string {
    return new Date().toISOString().substring(0, 10);
  }
}
