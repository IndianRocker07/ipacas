import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InsuranceProduct, Policy } from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { PolicyService } from '../../services/policy.service';
import { ProductService } from '../../services/product.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-product-detail',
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
      [title]="product ? product.productName : 'Product Details'"
      [subtitle]="
        product ? 'Product Code: ' + product.productCode : 'Insurance product specification'
      "
      backRoute="/products"
    >
      <div class="d-flex flex-wrap gap-2" *ngIf="product">
        <button
          type="button"
          class="btn"
          [ngClass]="product.active ? 'btn-outline-warning' : 'btn-outline-success'"
          [disabled]="togglingStatus"
          (click)="toggleStatus()"
        >
          <span
            *ngIf="togglingStatus"
            class="spinner-border spinner-border-sm me-1"
            role="status"
            aria-hidden="true"
          ></span>
          {{ product.active ? 'Deactivate Product' : 'Activate Product' }}
        </button>
        <a
          [routerLink]="['/products', product.productId, 'edit']"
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

    <app-alert-banner
      *ngIf="successMessage"
      type="success"
      [message]="successMessage"
      (dismissed)="successMessage = ''"
    ></app-alert-banner>

    <app-loading-spinner
      *ngIf="loading"
      message="Loading product details..."
    ></app-loading-spinner>

    <ng-container *ngIf="!loading && product">
      <div class="card border-0 shadow-sm mb-4">
        <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
          <h5 class="card-title mb-0">
            <i class="bi bi-box-seam text-primary me-2"></i>Product Overview
          </h5>
          <app-status-badge [status]="product.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
        </div>
        <div class="card-body">
          <div class="row g-4">
            <div class="col-md-3">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Product Code</div>
              <div class="fw-semibold font-monospace">{{ product.productCode }}</div>
            </div>
            <div class="col-md-5">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Product Name</div>
              <div class="fw-semibold">{{ product.productName }}</div>
            </div>
            <div class="col-md-2">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Insurance Type</div>
              <span class="badge bg-light text-dark border">
                {{ formatLabel(product.insuranceType) }}
              </span>
            </div>
            <div class="col-md-2">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Base Premium</div>
              <div class="fw-semibold text-primary fs-5">
                {{ product.basePremium | currency: 'USD' : 'symbol' : '1.2-2' }}
              </div>
            </div>
            <div class="col-12">
              <div class="text-muted small text-uppercase fw-semibold mb-1">Description</div>
              <div [class.text-muted]="!product.description">
                {{ product.description || 'No description provided.' }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white py-3 d-flex align-items-center justify-content-between">
          <h5 class="card-title mb-0">
            <i class="bi bi-file-earmark-text text-primary me-2"></i>Associated Policies
          </h5>
          <span class="badge bg-primary-subtle text-primary-emphasis rounded-pill">
            {{ policies.length }} {{ policies.length === 1 ? 'Policy' : 'Policies' }}
          </span>
        </div>

        <div class="card-body py-4" *ngIf="policiesLoading">
          <app-loading-spinner message="Loading associated policies..."></app-loading-spinner>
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
                <th>Customer</th>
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
                <td>
                  <a
                    [routerLink]="['/customers', policy.customerId]"
                    class="text-decoration-none"
                  >
                    {{ policy.customerName || ('Customer #' + policy.customerId) }}
                  </a>
                </td>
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
                  No policies are currently associated with this product.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>

    <app-confirm-dialog
      [visible]="showDeleteDialog"
      title="Delete Insurance Product"
      [message]="deleteMessage"
      confirmLabel="Delete"
      confirmVariant="danger"
      [loading]="deleting"
      (confirmed)="confirmDelete()"
      (cancelled)="!deleting && (showDeleteDialog = false)"
    ></app-confirm-dialog>
  `,
})
export class ProductDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productService = inject(ProductService);
  private readonly policyService = inject(PolicyService);

  product: InsuranceProduct | null = null;
  policies: Policy[] = [];

  loading = false;
  policiesLoading = false;
  togglingStatus = false;
  errorMessage = '';
  policiesError = '';
  successMessage = '';

  showDeleteDialog = false;
  deleting = false;

  get deleteMessage(): string {
    if (!this.product) {
      return '';
    }
    const extra =
      this.policies.length > 0
        ? ` This product is referenced by ${this.policies.length} ${
            this.policies.length === 1 ? 'policy' : 'policies'
          }. Consider deactivating it instead.`
        : '';
    return `Are you sure you want to delete product "${this.product.productName}" (${this.product.productCode})?${extra}`;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const productId = Number(idParam);
    if (!idParam || !Number.isFinite(productId) || productId <= 0) {
      this.errorMessage = 'Invalid product ID.';
      return;
    }
    this.loadProduct(productId);
    this.loadPolicies(productId);
  }

  private loadProduct(productId: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.productService.getById(productId).subscribe({
      next: (data: InsuranceProduct) => {
        this.product = data;
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      },
    });
  }

  private loadPolicies(productId: number): void {
    this.policiesLoading = true;
    this.policiesError = '';
    this.policyService.getAll({ productId }).subscribe({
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

  formatLabel(value: string): string {
    return value
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  toggleStatus(): void {
    if (!this.product) {
      return;
    }
    const current = this.product;
    this.errorMessage = '';
    this.successMessage = '';
    this.togglingStatus = true;
    const nextActive = !current.active;

    this.productService.updateStatus(current.productId, nextActive).subscribe({
      next: (updated: InsuranceProduct) => {
        this.product = { ...current, ...updated };
        this.successMessage = `Product "${updated.productName}" is now ${
          updated.active ? 'active' : 'inactive'
        }.`;
        this.togglingStatus = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.togglingStatus = false;
      },
    });
  }

  confirmDelete(): void {
    if (!this.product) {
      return;
    }
    const target = this.product;
    this.deleting = true;
    this.productService.delete(target.productId).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteDialog = false;
        void this.router.navigate(['/products']);
      },
      error: (err: unknown) => {
        this.deleting = false;
        this.showDeleteDialog = false;
        const apiError = extractApiError(err);
        const status = (err as { status?: number } | null)?.status;
        this.errorMessage =
          status === 409
            ? `${
                apiError.message ||
                'Cannot delete this product because it is used by existing policies.'
              } Consider deactivating this product instead.`
            : apiError.message;
      },
    });
  }
}
