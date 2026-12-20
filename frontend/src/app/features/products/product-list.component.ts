import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { INSURANCE_TYPES, InsuranceProduct } from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { ProductService } from '../../services/product.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    ConfirmDialogComponent,
    StatusBadgeComponent,
  ],
  template: `
    <app-page-header
      title="Insurance Products"
      subtitle="Configure coverage plans, base premiums, and availability for policy issuance."
    >
      <a routerLink="/products/new" class="btn btn-primary">
        <i class="bi bi-plus-lg me-1"></i> New Product
      </a>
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

    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body">
        <form class="row g-2 align-items-end" (ngSubmit)="loadProducts()">
          <div class="col-md-4">
            <label for="productSearch" class="form-label small text-muted mb-1">Search</label>
            <div class="input-group">
              <span class="input-group-text bg-white">
                <i class="bi bi-search text-muted"></i>
              </span>
              <input
                id="productSearch"
                type="text"
                class="form-control border-start-0"
                placeholder="Code or product name..."
                [(ngModel)]="searchTerm"
                name="searchTerm"
              />
            </div>
          </div>

          <div class="col-md-3">
            <label for="typeFilter" class="form-label small text-muted mb-1">Insurance Type</label>
            <select
              id="typeFilter"
              class="form-select"
              [(ngModel)]="selectedType"
              name="selectedType"
              (ngModelChange)="loadProducts()"
            >
              <option value="">All Types</option>
              <option *ngFor="let type of insuranceTypes" [value]="type">
                {{ formatLabel(type) }}
              </option>
            </select>
          </div>

          <div class="col-md-2">
            <label for="statusFilter" class="form-label small text-muted mb-1">Status</label>
            <select
              id="statusFilter"
              class="form-select"
              [(ngModel)]="selectedStatus"
              name="selectedStatus"
              (ngModelChange)="loadProducts()"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div class="col-auto">
            <button type="submit" class="btn btn-primary">Filter</button>
          </div>
          <div class="col-auto" *ngIf="hasActiveFilters">
            <button type="button" class="btn btn-outline-secondary" (click)="clearFilters()">
              Reset
            </button>
          </div>
        </form>
      </div>
    </div>

    <app-loading-spinner
      *ngIf="loading"
      message="Loading insurance products..."
    ></app-loading-spinner>

    <div class="card border-0 shadow-sm" *ngIf="!loading">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Code</th>
              <th>Product Name</th>
              <th>Type</th>
              <th class="text-end">Base Premium</th>
              <th class="text-center">Status</th>
              <th class="text-center">Policies</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let product of products">
              <td class="fw-semibold font-monospace small">{{ product.productCode }}</td>
              <td>
                <a
                  [routerLink]="['/products', product.productId]"
                  class="text-decoration-none fw-medium"
                >
                  {{ product.productName }}
                </a>
                <div *ngIf="product.description" class="text-muted small text-truncate" style="max-width: 280px">
                  {{ product.description }}
                </div>
              </td>
              <td>
                <span class="badge bg-light text-dark border">
                  {{ formatLabel(product.insuranceType) }}
                </span>
              </td>
              <td class="text-end fw-medium">
                {{ product.basePremium | currency: 'USD' : 'symbol' : '1.2-2' }}
              </td>
              <td class="text-center">
                <app-status-badge [status]="product.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
              </td>
              <td class="text-center">
                <span
                  class="badge rounded-pill"
                  [ngClass]="
                    (product.policyCount ?? 0) > 0
                      ? 'bg-primary-subtle text-primary-emphasis'
                      : 'bg-secondary-subtle text-secondary-emphasis'
                  "
                >
                  {{ product.policyCount ?? 0 }}
                </span>
              </td>
              <td class="text-end">
                <div class="btn-group btn-group-sm" role="group" aria-label="Product actions">
                  <a
                    [routerLink]="['/products', product.productId]"
                    class="btn btn-outline-secondary"
                    title="View details"
                  >
                    <i class="bi bi-eye"></i> View
                  </a>
                  <a
                    [routerLink]="['/products', product.productId, 'edit']"
                    class="btn btn-outline-primary"
                    title="Edit product"
                  >
                    <i class="bi bi-pencil"></i> Edit
                  </a>
                  <button
                    type="button"
                    class="btn"
                    [ngClass]="product.active ? 'btn-outline-warning' : 'btn-outline-success'"
                    [disabled]="togglingId === product.productId"
                    (click)="toggleStatus(product)"
                    [title]="product.active ? 'Deactivate product' : 'Activate product'"
                  >
                    <span
                      *ngIf="togglingId === product.productId"
                      class="spinner-border spinner-border-sm me-1"
                      role="status"
                      aria-hidden="true"
                    ></span>
                    {{ product.active ? 'Deactivate' : 'Activate' }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline-danger"
                    title="Delete product"
                    (click)="promptDelete(product)"
                  >
                    <i class="bi bi-trash"></i> Delete
                  </button>
                </div>
              </td>
            </tr>
            <tr *ngIf="products.length === 0">
              <td colspan="7" class="text-center py-5 text-muted">
                <i class="bi bi-box-seam fs-1 d-block mb-2 opacity-50"></i>
                <p class="mb-2">
                  {{
                    hasActiveFilters
                      ? 'No products match the selected filters.'
                      : 'No insurance products have been configured yet.'
                  }}
                </p>
                <a
                  *ngIf="!hasActiveFilters"
                  routerLink="/products/new"
                  class="btn btn-sm btn-primary"
                >
                  Create First Product
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-confirm-dialog
      [visible]="!!productToDelete"
      title="Delete Insurance Product"
      [message]="deleteConfirmMessage"
      confirmLabel="Delete"
      confirmVariant="danger"
      [loading]="deleting"
      (confirmed)="confirmDelete()"
      (cancelled)="cancelDelete()"
    ></app-confirm-dialog>
  `,
})
export class ProductListComponent implements OnInit {
  private readonly productService = inject(ProductService);

  readonly insuranceTypes = INSURANCE_TYPES;

  products: InsuranceProduct[] = [];
  searchTerm = '';
  selectedType = '';
  selectedStatus: 'all' | 'active' | 'inactive' = 'all';

  loading = false;
  togglingId: number | null = null;
  errorMessage = '';
  successMessage = '';

  productToDelete: InsuranceProduct | null = null;
  deleting = false;

  get hasActiveFilters(): boolean {
    return Boolean(
      this.searchTerm.trim() || this.selectedType || this.selectedStatus !== 'all'
    );
  }

  get deleteConfirmMessage(): string {
    if (!this.productToDelete) {
      return '';
    }
    const p = this.productToDelete;
    const count = p.policyCount ?? 0;
    const note =
      count > 0
        ? ` Note: this product is used by ${count} ${count === 1 ? 'policy' : 'policies'}. Consider deactivating it instead.`
        : '';
    return `Are you sure you want to delete product "${p.productName}" (${p.productCode})?${note}`;
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading = true;
    this.errorMessage = '';
    const activeFilter =
      this.selectedStatus === 'all' ? null : this.selectedStatus === 'active';

    this.productService
      .getAll({
        search: this.searchTerm.trim() || undefined,
        insuranceType: this.selectedType || undefined,
        active: activeFilter,
      })
      .subscribe({
        next: (data: InsuranceProduct[]) => {
          this.products = data;
          this.loading = false;
        },
        error: (err: unknown) => {
          this.errorMessage = extractApiError(err).message;
          this.loading = false;
        },
      });
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedType = '';
    this.selectedStatus = 'all';
    this.loadProducts();
  }

  formatLabel(value: string): string {
    return value
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  toggleStatus(product: InsuranceProduct): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.togglingId = product.productId;
    const nextActive = !product.active;

    this.productService.updateStatus(product.productId, nextActive).subscribe({
      next: (updated: InsuranceProduct) => {
        this.products = this.products.map((item) =>
          item.productId === updated.productId ? { ...item, ...updated } : item
        );
        this.successMessage = `Product "${updated.productName}" has been ${
          updated.active ? 'activated' : 'deactivated'
        }.`;
        this.togglingId = null;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.togglingId = null;
      },
    });
  }

  promptDelete(product: InsuranceProduct): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.productToDelete = product;
  }

  cancelDelete(): void {
    if (!this.deleting) {
      this.productToDelete = null;
    }
  }

  confirmDelete(): void {
    if (!this.productToDelete) {
      return;
    }
    const target = this.productToDelete;
    this.deleting = true;
    this.productService.delete(target.productId).subscribe({
      next: () => {
        this.deleting = false;
        this.productToDelete = null;
        this.successMessage = `Product "${target.productName}" (${target.productCode}) was deleted.`;
        this.loadProducts();
      },
      error: (err: unknown) => {
        this.deleting = false;
        this.productToDelete = null;
        const apiError = extractApiError(err);
        const status = (err as { status?: number } | null)?.status;
        if (status === 409) {
          this.errorMessage = `${
            apiError.message ||
            `Cannot delete "${target.productName}" because it is referenced by existing policies.`
          } Consider deactivating this product instead so it cannot be used for new policies.`;
        } else {
          this.errorMessage = apiError.message;
        }
      },
    });
  }
}
