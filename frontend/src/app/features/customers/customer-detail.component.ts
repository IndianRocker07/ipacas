import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Customer, Policy } from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { CustomerService } from '../../services/customer.service';
import { PolicyService } from '../../services/policy.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-customer-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    PageHeaderComponent,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    ConfirmDialogComponent,
    StatusBadgeComponent,
  ],
  template: `
    <app-page-header
      [title]="customer ? customer.fullName : 'Customer Details'"
      [subtitle]="
        customer ? 'Customer Code: ' + customer.customerCode : 'Policyholder master record'
      "
      backRoute="/customers"
    >
      <div class="d-flex flex-wrap gap-2" *ngIf="customer">
        <a
          routerLink="/policies/new"
          [queryParams]="{ customerId: customer.customerId }"
          class="btn btn-primary rounded-pill"
        >
          <i class="bi bi-file-earmark-plus me-1"></i> Issue Policy for Customer
        </a>
        <a
          [routerLink]="['/customers', customer.customerId, 'edit']"
          class="btn btn-outline-primary rounded-pill"
        >
          <i class="bi bi-pencil me-1"></i> Edit
        </a>
        <button
          type="button"
          class="btn btn-outline-danger rounded-pill"
          (click)="showDeleteDialog = true"
        >
          <i class="bi bi-trash me-1"></i> Delete
        </button>
      </div>
    </app-page-header>

    <app-alert-banner
      *ngIf="errorMessage"
      type="danger"
      [message]="errorMessage"
      (dismissed)="errorMessage = ''"
    ></app-alert-banner>

    <app-loading-spinner
      *ngIf="loading"
      message="Loading customer profile..."
    ></app-loading-spinner>

    <div class="bento-grid" *ngIf="!loading && customer">
      <section class="bento-card bento-lavender bento-span-5 profile-hero">
        <div class="d-flex align-items-start justify-content-between gap-2 mb-3">
          <span class="avatar-circle avatar-lg" aria-hidden="true">
            {{ getInitials(customer.fullName) }}
          </span>
          <span class="bento-pill-tag count-pill tabular-nums">
            {{ policies.length }} {{ policies.length === 1 ? 'Policy' : 'Policies' }}
          </span>
        </div>
        <h2 class="hero-name">{{ customer.fullName }}</h2>
        <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span class="bento-pill-tag code-identifier">{{ customer.customerCode }}</span>
          <span class="bento-pill-tag code-identifier">ID #{{ customer.customerId }}</span>
        </div>
        <p class="hero-meta">
          <i class="bi bi-cake2 me-1"></i>
          Date of Birth: {{ customer.dateOfBirth | date: 'mediumDate' }}
        </p>
        <div class="d-flex flex-wrap gap-2 mt-3">
          <a
            routerLink="/policies/new"
            [queryParams]="{ customerId: customer.customerId }"
            class="btn btn-sm btn-primary rounded-pill"
          >
            <i class="bi bi-file-earmark-plus me-1"></i> Issue Policy
          </a>
          <a
            [routerLink]="['/customers', customer.customerId, 'edit']"
            class="btn btn-sm btn-outline-secondary rounded-pill"
          >
            <i class="bi bi-pencil me-1"></i> Edit
          </a>
          <button
            type="button"
            class="btn btn-sm btn-outline-danger rounded-pill"
            (click)="showDeleteDialog = true"
          >
            <i class="bi bi-trash me-1"></i> Delete
          </button>
        </div>
      </section>

      <section class="bento-card bento-cream bento-span-7">
        <div class="d-flex align-items-center justify-content-between mb-3">
          <h5 class="bento-section-title mb-0">
            <i class="bi bi-person-vcard me-2"></i>Contact &amp; Personal Details
          </h5>
          <span class="bento-icon-chip chip-butter" aria-hidden="true">
            <i class="bi bi-card-list"></i>
          </span>
        </div>
        <div class="detail-grid">
          <div class="detail-cell">
            <div class="detail-label">Date of Birth</div>
            <div class="detail-value tabular-nums">
              {{ customer.dateOfBirth | date: 'mediumDate' }}
            </div>
          </div>
          <div class="detail-cell">
            <div class="detail-label">Phone</div>
            <div class="detail-value">
              <a [href]="'tel:' + customer.phone" class="detail-link tabular-nums">
                {{ customer.phone }}
              </a>
            </div>
          </div>
          <div class="detail-cell">
            <div class="detail-label">Email</div>
            <div class="detail-value">
              <a [href]="'mailto:' + customer.email" class="detail-link">
                {{ customer.email }}
              </a>
            </div>
          </div>
          <div class="detail-cell">
            <div class="detail-label">Address</div>
            <div class="detail-value">{{ customer.address }}</div>
          </div>
        </div>
      </section>

      <section class="bento-card bento-table-card bento-span-12">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h5 class="bento-section-title mb-0">
            <i class="bi bi-file-earmark-text me-2"></i>Customer Policies
          </h5>
          <a
            routerLink="/policies/new"
            [queryParams]="{ customerId: customer.customerId }"
            class="btn btn-sm btn-primary rounded-pill"
          >
            <i class="bi bi-plus-lg me-1"></i> New Policy
          </a>
        </div>

        <div class="py-3" *ngIf="policiesLoading">
          <app-loading-spinner message="Loading policies..."></app-loading-spinner>
        </div>

        <div class="mb-3" *ngIf="policiesError && !policiesLoading">
          <app-alert-banner
            type="warning"
            [message]="policiesError"
            (dismissed)="policiesError = ''"
          ></app-alert-banner>
        </div>

        <div class="table-responsive" *ngIf="!policiesLoading">
          <table class="table align-middle mb-0">
            <thead>
              <tr>
                <th>Policy Number</th>
                <th>Product</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th class="text-end">Premium</th>
                <th class="text-end">Sum Insured</th>
                <th class="text-center">Status</th>
                <th class="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let policy of policies">
                <td>
                  <a
                    [routerLink]="['/policies', policy.policyId]"
                    class="code-pill code-identifier"
                  >
                    {{ policy.policyNumber }}
                  </a>
                </td>
                <td>{{ policy.productName || ('Product #' + policy.productId) }}</td>
                <td class="tabular-nums">{{ policy.startDate | date: 'mediumDate' }}</td>
                <td class="tabular-nums">{{ policy.endDate | date: 'mediumDate' }}</td>
                <td class="text-end tabular-nums">
                  {{ policy.premiumAmount | currency: 'USD' : 'symbol' : '1.2-2' }}
                </td>
                <td class="text-end tabular-nums">
                  {{ policy.sumInsured | currency: 'USD' : 'symbol' : '1.2-2' }}
                </td>
                <td class="text-center">
                  <app-status-badge [status]="policy.policyStatus"></app-status-badge>
                </td>
                <td class="text-end">
                  <a
                    [routerLink]="['/policies', policy.policyId]"
                    class="action-pill pill-view"
                  >
                    <i class="bi bi-eye"></i> View
                  </a>
                </td>
              </tr>
              <tr *ngIf="policies.length === 0 && !policiesError">
                <td colspan="8">
                  <div class="empty-state">
                    <i class="bi bi-file-earmark-text"></i>
                    <p class="mb-0">No policies have been issued for this customer yet.</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <app-confirm-dialog
      [visible]="showDeleteDialog"
      title="Delete Customer"
      [message]="deleteMessage"
      confirmLabel="Delete"
      confirmVariant="danger"
      [loading]="deleting"
      (confirmed)="confirmDelete()"
      (cancelled)="!deleting && (showDeleteDialog = false)"
    ></app-confirm-dialog>
  `,
  styles: [
    `
      :host { display: block; }
      .profile-hero { display: flex; flex-direction: column; }
      .avatar-circle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        border-radius: 50%;
        font-weight: 700;
        letter-spacing: 0.02em;
        color: #4c3a8a;
        background: linear-gradient(135deg, #e6defc 0%, #f7d9e8 100%);
        border: 1px solid rgba(255, 255, 255, 0.75);
        box-shadow: 0 6px 16px rgba(124, 92, 255, 0.18);
      }
      .avatar-lg { width: 4.25rem; height: 4.25rem; font-size: 1.4rem; }
      .count-pill { background: rgba(255, 255, 255, 0.72); color: #4b3a86; }
      .hero-name {
        font-size: 1.45rem;
        font-weight: 700;
        color: #2b2350;
        margin: 0 0 0.65rem;
      }
      .hero-meta {
        font-size: 0.85rem;
        color: #5d5488;
        margin: 0;
      }
      .detail-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.85rem;
      }
      .detail-cell {
        padding: 0.8rem 0.95rem;
        border-radius: 0.85rem;
        background: rgba(255, 255, 255, 0.62);
        border: 1px solid rgba(255, 255, 255, 0.85);
      }
      .detail-link {
        color: #4b3a86;
        text-decoration: none;
        word-break: break-word;
      }
      .detail-link:hover { text-decoration: underline; }
      .code-pill {
        display: inline-block;
        padding: 0.2rem 0.6rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid rgba(146, 128, 224, 0.3);
        color: #4b3a86;
        text-decoration: none;
        white-space: nowrap;
      }
      .action-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        padding: 0.28rem 0.7rem;
        border-radius: 999px;
        font-size: 0.78rem;
        font-weight: 600;
        line-height: 1.3;
        text-decoration: none;
        background: rgba(255, 255, 255, 0.75);
        border: 1px solid rgba(148, 160, 200, 0.45);
        color: #3f4a7a;
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      .action-pill:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 10px rgba(76, 58, 138, 0.14);
      }
      @media (max-width: 767.98px) {
        .detail-grid { grid-template-columns: 1fr; }
      }
    `,
  ],
})
export class CustomerDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly customerService = inject(CustomerService);
  private readonly policyService = inject(PolicyService);

  customer: Customer | null = null;
  policies: Policy[] = [];

  loading = false;
  policiesLoading = false;
  errorMessage = '';
  policiesError = '';

  showDeleteDialog = false;
  deleting = false;

  get deleteMessage(): string {
    if (!this.customer) {
      return '';
    }
    const extra =
      this.policies.length > 0
        ? ` This customer has ${this.policies.length} associated ${
            this.policies.length === 1 ? 'policy' : 'policies'
          } and deletion may be rejected.`
        : '';
    return `Are you sure you want to delete customer "${this.customer.fullName}" (${this.customer.customerCode})?${extra}`;
  }

  getInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return '?';
    }
    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const customerId = Number(idParam);
    if (!idParam || !Number.isFinite(customerId) || customerId <= 0) {
      this.errorMessage = 'Invalid customer ID.';
      return;
    }
    this.loadCustomer(customerId);
    this.loadPolicies(customerId);
  }

  private loadCustomer(customerId: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.customerService.getById(customerId).subscribe({
      next: (data: Customer) => {
        this.customer = data;
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      },
    });
  }

  private loadPolicies(customerId: number): void {
    this.policiesLoading = true;
    this.policiesError = '';
    this.policyService.getAll({ customerId }).subscribe({
      next: (data: Policy[]) => {
        this.policies = data;
        this.policiesLoading = false;
      },
      error: (err: unknown) => {
        this.policiesError = extractApiError(err).message;
        this.policiesLoading = false;
      },
    });
  }

  confirmDelete(): void {
    if (!this.customer) {
      return;
    }
    const target = this.customer;
    this.deleting = true;
    this.customerService.delete(target.customerId).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteDialog = false;
        void this.router.navigate(['/customers']);
      },
      error: (err: unknown) => {
        this.deleting = false;
        this.showDeleteDialog = false;
        const apiError = extractApiError(err);
        const status = (err as { status?: number } | null)?.status;
        this.errorMessage =
          status === 409
            ? apiError.message ||
              'Cannot delete this customer because existing policies are associated with them.'
            : apiError.message;
      },
    });
  }
}
