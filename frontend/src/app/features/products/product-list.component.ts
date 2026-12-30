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
      <a routerLink="/products/new" class="btn btn-primary pill-cta">
        <i class="bi bi-plus-lg"></i> New Product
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

    <div class="bento-grid kpi-strip">
      <div class="bento-card bento-kpi bento-mint bento-span-4 kpi-card">
        <div class="kpi-head">
          <span class="bento-icon-chip chip-mint"><i class="bi bi-check2-circle"></i></span>
        </div>
        <div class="bento-kpi-label">Active Products</div>
        <div class="bento-kpi-value tabular-nums">{{ activeCount }}</div>
        <div class="bento-kpi-meta">
          Available for new policy issuance
        </div>
      </div>

      <div class="bento-card bento-kpi bento-butter bento-span-4 kpi-card">
        <div class="kpi-head">
          <span class="bento-icon-chip chip-butter"><i class="bi bi-box-seam"></i></span>
        </div>
        <div class="bento-kpi-label">Total Catalog Products</div>
        <div class="bento-kpi-value tabular-nums">{{ products.length }}</div>
        <div class="bento-kpi-meta">
          {{ hasActiveFilters ? 'Matching current filters' : 'All configured products' }}
        </div>
      </div>

      <div class="bento-card bento-kpi bento-lavender bento-span-4 kpi-card">
        <div class="kpi-head">
          <span class="bento-icon-chip chip-lavender"><i class="bi bi-grid-3x3-gap"></i></span>
        </div>
        <div class="bento-kpi-label">Insurance Categories</div>
        <div class="bento-kpi-value tabular-nums">{{ categoryCount }}</div>
        <div class="bento-kpi-meta">
          Avg. base premium
          <span class="tabular-nums">{{ averageBasePremium | currency: 'USD' : 'symbol' : '1.2-2' }}</span>
        </div>
      </div>
    </div>

    <div class="bento-grid">
      <form class="bento-card bento-filter-bar bento-span-12 filter-panel" (ngSubmit)="loadProducts()">
        <div class="row g-3 align-items-end">
          <div class="col-md-4">
            <label for="productSearch" class="control-label">Search</label>
            <div class="search-wrap">
              <i class="bi bi-search"></i>
              <input
                id="productSearch"
                type="text"
                class="glass-input"
                placeholder="Code or product name..."
                [(ngModel)]="searchTerm"
                name="searchTerm"
              />
            </div>
          </div>

          <div class="col-md-3">
            <label for="typeFilter" class="control-label">Insurance Type</label>
            <select
              id="typeFilter"
              class="glass-input"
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
            <label for="statusFilter" class="control-label">Status</label>
            <select
              id="statusFilter"
              class="glass-input"
              [(ngModel)]="selectedStatus"
              name="selectedStatus"
              (ngModelChange)="loadProducts()"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div class="col-md-3">
            <div class="filter-actions justify-content-md-end">
              <button type="submit" class="btn btn-primary pill-cta">
                <i class="bi bi-funnel"></i> Filter
              </button>
              <button
                type="button"
                *ngIf="hasActiveFilters"
                class="btn btn-outline-secondary pill-cta"
                (click)="clearFilters()"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </form>

      <app-loading-spinner
        *ngIf="loading"
        class="bento-span-12"
        message="Loading insurance products..."
      ></app-loading-spinner>

      <div class="bento-card bento-table-card bento-span-12 products-table-card" *ngIf="!loading">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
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
                <td>
                  <span class="code-identifier fw-semibold">{{ product.productCode }}</span>
                </td>
                <td>
                  <a
                    [routerLink]="['/products', product.productId]"
                    class="product-name"
                  >
                    {{ product.productName }}
                  </a>
                  <div *ngIf="product.description" class="product-desc">
                    {{ product.description }}
                  </div>
                </td>
                <td>
                  <span class="type-chip" [ngClass]="typeChipClass(product.insuranceType)">
                    {{ formatLabel(product.insuranceType) }}
                  </span>
                </td>
                <td class="text-end premium-cell">
                  {{ product.basePremium | currency: 'USD' : 'symbol' : '1.2-2' }}
                </td>
                <td class="text-center">
                  <app-status-badge [status]="product.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
                </td>
                <td class="text-center">
                  <span
                    class="policy-pill tabular-nums"
                    [ngClass]="(product.policyCount ?? 0) > 0 ? 'has' : 'none'"
                  >
                    {{ product.policyCount ?? 0 }}
                  </span>
                </td>
                <td class="text-end">
                  <div class="action-cluster">
                    <a
                      [routerLink]="['/products', product.productId]"
                      class="pill-btn pill-view"
                      title="View details"
                    >
                      <i class="bi bi-eye"></i> View
                    </a>
                    <a
                      [routerLink]="['/products', product.productId, 'edit']"
                      class="pill-btn pill-edit"
                      title="Edit product"
                    >
                      <i class="bi bi-pencil"></i> Edit
                    </a>
                    <button
                      type="button"
                      class="pill-btn"
                      [ngClass]="product.active ? 'pill-warn' : 'pill-ok'"
                      [disabled]="togglingId === product.productId"
                      (click)="toggleStatus(product)"
                      [title]="product.active ? 'Deactivate product' : 'Activate product'"
                    >
                      <span
                        *ngIf="togglingId === product.productId"
                        class="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      {{ product.active ? 'Deactivate' : 'Activate' }}
                    </button>
                    <button
                      type="button"
                      class="pill-btn pill-del"
                      title="Delete product"
                      (click)="promptDelete(product)"
                    >
                      <i class="bi bi-trash"></i> Delete
                    </button>
                  </div>
                </td>
              </tr>
              <tr *ngIf="products.length === 0">
                <td colspan="7" class="text-center">
                  <div class="empty-state">
                    <i class="bi bi-box-seam"></i>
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
                      class="btn btn-primary pill-cta"
                    >
                      Create First Product
                    </a>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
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
  styles: [
    `
      :host { display: block; }
      .kpi-strip, .filter-panel { margin-bottom: 1.125rem; }
      .kpi-card { display: flex; flex-direction: column; gap: 0.3rem; }
      .kpi-head { display: flex; align-items: center; justify-content: space-between; }
      .control-label { display: block; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #64748b; margin-bottom: 0.3rem; }
      .glass-input { width: 100%; border: 1px solid rgba(148,163,184,0.35); background: rgba(255,255,255,0.72); border-radius: 0.75rem; padding: 0.5rem 0.75rem; font-size: 0.875rem; color: #0f172a; box-shadow: 0 1px 2px rgba(15,23,42,0.04); transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease; }
      .glass-input:focus { outline: none; border-color: rgba(99,102,241,0.65); background: rgba(255,255,255,0.94); box-shadow: 0 0 0 0.2rem rgba(99,102,241,0.14); }
      .search-wrap { position: relative; }
      .search-wrap i { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.85rem; pointer-events: none; }
      .search-wrap .glass-input { padding-left: 2rem; }
      .filter-actions { display: flex; align-items: flex-end; gap: 0.5rem; flex-wrap: wrap; }
      .pill-cta { border-radius: 999px; padding: 0.45rem 0.95rem; }
      .products-table-card { overflow: hidden; }
      .products-table-card .table thead th { background: rgba(248,250,252,0.55); }
      .products-table-card .table tbody tr:hover { background: rgba(224,231,255,0.22); }
      .product-name { font-weight: 600; color: #0f172a; text-decoration: none; }
      .product-name:hover { color: #4f46e5; }
      .product-desc { color: #64748b; font-size: 0.78rem; max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .type-chip { display: inline-flex; align-items: center; padding: 0.22rem 0.6rem; border-radius: 999px; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; white-space: nowrap; }
      .tc-indigo { background: rgba(224,231,255,0.9); color: #3730a3; }
      .tc-mint { background: rgba(209,250,229,0.9); color: #065f46; }
      .tc-coral { background: rgba(255,228,225,0.92); color: #9f1239; }
      .tc-butter { background: rgba(254,243,199,0.95); color: #92400e; }
      .tc-lavender { background: rgba(237,233,254,0.92); color: #5b21b6; }
      .tc-slate { background: rgba(241,245,249,0.92); color: #334155; }
      .premium-cell { font-weight: 700; font-variant-numeric: tabular-nums; color: #0f172a; white-space: nowrap; }
      .policy-pill { display: inline-flex; align-items: center; justify-content: center; min-width: 2rem; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.74rem; font-weight: 700; }
      .policy-pill.has { background: rgba(224,231,255,0.9); color: #3730a3; }
      .policy-pill.none { background: rgba(241,245,249,0.92); color: #64748b; }
      .action-cluster { display: flex; flex-wrap: wrap; gap: 0.35rem; justify-content: flex-end; }
      .pill-btn { display: inline-flex; align-items: center; gap: 0.3rem; border-radius: 999px; padding: 0.3rem 0.68rem; font-size: 0.78rem; font-weight: 600; border: 1px solid transparent; text-decoration: none; cursor: pointer; transition: transform 0.12s ease, box-shadow 0.12s ease, background-color 0.12s ease; }
      .pill-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 3px 8px rgba(15,23,42,0.1); }
      .pill-btn:disabled { opacity: 0.55; cursor: not-allowed; }
      .pill-view { background: rgba(255,255,255,0.8); border-color: rgba(148,163,184,0.4); color: #334155; }
      .pill-edit { background: rgba(224,231,255,0.85); border-color: rgba(129,140,248,0.4); color: #3730a3; }
      .pill-warn { background: rgba(254,243,199,0.9); border-color: rgba(245,158,11,0.35); color: #92400e; }
      .pill-ok { background: rgba(209,250,229,0.9); border-color: rgba(16,185,129,0.35); color: #065f46; }
      .pill-del { background: rgba(254,226,226,0.9); border-color: rgba(248,113,113,0.35); color: #991b1b; }
      @media (max-width: 991.98px) { .action-cluster { justify-content: flex-start; } }
    `,
  ],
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

  get activeCount(): number {
    return this.products.filter((product) => product.active).length;
  }

  get categoryCount(): number {
    return new Set(this.products.map((product) => product.insuranceType)).size;
  }

  get averageBasePremium(): number {
    if (this.products.length === 0) {
      return 0;
    }
    const total = this.products.reduce((sum, product) => sum + (product.basePremium || 0), 0);
    return total / this.products.length;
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

  typeChipClass(value: string): string {
    switch (value) {
      case 'AUTO':
        return 'tc-indigo';
      case 'HEALTH':
        return 'tc-mint';
      case 'LIFE':
        return 'tc-coral';
      case 'HOME':
      case 'PROPERTY':
        return 'tc-butter';
      case 'TRAVEL':
        return 'tc-lavender';
      default:
        return 'tc-slate';
    }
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
