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
          class="btn btn-primary"
        >
          <i class="bi bi-file-earmark-plus me-1"></i> Issue Policy for Customer
        </a>
        <a
          [routerLink]="['/customers', customer.customerId, 'edit']"
          class="btn btn-outline-primary"
        >
          <i class="bi bi-pencil me-1"></i> Edit
        </a>
        <button
          type="button"
          class="btn btn-outline-danger"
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

    <ng-container *ngIf="!loading && customer">
      <div class="card border-0 shadow-sm mb-4">
        <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
          <h5 class="card-title mb-0">
            <i class="bi bi-person-vcard text-primary me-2"></i>Customer Profile
          </h5>
          <span class="badge bg-primary-subtle text-primary-emphasis rounded-pill">
            {{ policies.length }} {{ policies.length === 1 ? 'Policy' : 'Policies' }}
          </span>
        </div>
        <div class="card-body">
          <div class="row g-4">
            <div class="col-md-4">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Customer Code</div>
              <div class="fw-semibold font-monospace">{{ customer.customerCode }}</div>
            </div>
            <div class="col-md-4">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Full Name</div>
              <div class="fw-semibold">{{ customer.fullName }}</div>
            </div>
            <div class="col-md-4">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Date of Birth</div>
              <div>{{ customer.dateOfBirth | date: 'mediumDate' }}</div>
            </div>
            <div class="col-md-4">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Phone</div>
              <div>
                <a [href]="'tel:' + customer.phone" class="text-decoration-none">
                  {{ customer.phone }}
                </a>
              </div>
            </div>
            <div class="col-md-4">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Email</div>
              <div>
                <a [href]="'mailto:' + customer.email" class="text-decoration-none">
                  {{ customer.email }}
                </a>
              </div>
            </div>
            <div class="col-12">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Address</div>
              <div>{{ customer.address }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
          <h5 class="card-title mb-0">
            <i class="bi bi-file-earmark-text text-primary me-2"></i>Customer Policies
          </h5>
          <a
            routerLink="/policies/new"
            [queryParams]="{ customerId: customer.customerId }"
            class="btn btn-sm btn-outline-primary"
          >
            + Issue Policy
          </a>
        </div>

        <div class="card-body py-4" *ngIf="policiesLoading">
          <app-loading-spinner message="Loading policies..."></app-loading-spinner>
        </div>

        <div class="card-body" *ngIf="policiesError && !policiesLoading">
          <app-alert-banner
            type="warning"
            [message]="policiesError"
            (dismissed)="policiesError = ''"
          ></app-alert-banner>
        </div>

        <div class="table-responsive" *ngIf="!policiesLoading">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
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
                <td class="fw-semibold font-monospace small">
                  <a [routerLink]="['/policies', policy.policyId]" class="text-decoration-none">
                    {{ policy.policyNumber }}
                  </a>
                </td>
                <td>{{ policy.productName || ('Product #' + policy.productId) }}</td>
                <td>{{ policy.startDate | date: 'mediumDate' }}</td>
                <td>{{ policy.endDate | date: 'mediumDate' }}</td>
                <td class="text-end">
                  {{ policy.premiumAmount | currency: 'USD' : 'symbol' : '1.2-2' }}
                </td>
                <td class="text-end">
                  {{ policy.sumInsured | currency: 'USD' : 'symbol' : '1.2-2' }}
                </td>
                <td class="text-center">
                  <app-status-badge [status]="policy.policyStatus"></app-status-badge>
                </td>
                <td class="text-end">
                  <a
                    [routerLink]="['/policies', policy.policyId]"
                    class="btn btn-sm btn-outline-secondary"
                  >
                    View
                  </a>
                </td>
              </tr>
              <tr *ngIf="policies.length === 0 && !policiesError">
                <td colspan="8" class="text-center py-4 text-muted">
                  No policies have been issued for this customer yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>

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
