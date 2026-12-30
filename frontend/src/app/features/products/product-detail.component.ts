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
    ></app-page-header>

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
      <div class="bento-grid">
        <section class="bento-card bento-mint bento-span-7 hero-card">
          <div class="hero-top">
            <div class="hero-pills">
              <span class="code-pill code-identifier">
                <i class="bi bi-upc-scan"></i> {{ product.productCode }}
              </span>
              <span class="type-pill">
                {{ formatLabel(product.insuranceType) }}
              </span>
            </div>
            <app-status-badge [status]="product.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
          </div>

          <div>
            <div class="hero-eyebrow">Product Overview</div>
            <h2 class="hero-title">{{ product.productName }}</h2>
          </div>

          <p class="hero-desc" [class.muted]="!product.description">
            {{ product.description || 'No description provided.' }}
          </p>

          <hr class="hero-divider" />

          <div class="hero-meta">
            <div>
              <div class="detail-label">Product Code</div>
              <div class="detail-value code-identifier">{{ product.productCode }}</div>
            </div>
            <div>
              <div class="detail-label">Insurance Type</div>
              <div class="detail-value">{{ formatLabel(product.insuranceType) }}</div>
            </div>
            <div>
              <div class="detail-label">Linked Policies</div>
              <div class="detail-value tabular-nums">{{ policies.length }}</div>
            </div>
          </div>
        </section>

        <section class="bento-card bento-butter bento-span-5 pricing-card">
          <div>
            <div class="price-label">Base Premium</div>
            <div class="price-value">
              {{ product.basePremium | currency: 'USD' : 'symbol' : '1.2-2' }}
            </div>
            <div class="price-unit">Standard base rate used when issuing policies</div>
          </div>

          <div class="availability">
            <div>
              <div class="avail-label">Availability</div>
              <div class="avail-state">
                {{ product.active ? 'Open for new policy issuance' : 'Closed to new policy issuance' }}
              </div>
            </div>
            <app-status-badge [status]="product.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
          </div>

          <div class="action-stack">
            <a
              [routerLink]="['/products', product.productId, 'edit']"
              class="pill-btn pill-edit"
            >
              <i class="bi bi-pencil"></i> Edit Product
            </a>
            <button
              type="button"
              class="pill-btn"
              [ngClass]="product.active ? 'pill-warn' : 'pill-ok'"
              [disabled]="togglingStatus"
              (click)="toggleStatus()"
            >
              <span
                *ngIf="togglingStatus"
                class="spinner-border spinner-border-sm"
                role="status"
                aria-hidden="true"
              ></span>
              <i *ngIf="!togglingStatus" class="bi bi-arrow-repeat"></i>
              {{ product.active ? 'Deactivate Product' : 'Activate Product' }}
            </button>
            <button
              type="button"
              class="pill-btn pill-del"
              (click)="showDeleteDialog = true"
            >
              <i class="bi bi-trash"></i> Delete Product
            </button>
          </div>
        </section>

        <section class="bento-card bento-table-card bento-span-12 policies-card">
          <div class="policies-head">
            <h5 class="bento-section-title mb-0">
              <i class="bi bi-file-earmark-text"></i> Associated Policies
            </h5>
            <span class="count-pill tabular-nums">
              {{ policies.length }} {{ policies.length === 1 ? 'Policy' : 'Policies' }}
            </span>
          </div>

          <div class="policies-body" *ngIf="policiesLoading">
            <app-loading-spinner message="Loading associated policies..."></app-loading-spinner>
          </div>

          <div class="policies-body" *ngIf="policiesError && !policiesLoading">
            <app-alert-banner
              type="warning"
              [message]="policiesError"
              (dismissed)="policiesError = ''"
            ></app-alert-banner>
          </div>

          <div class="table-responsive" *ngIf="!policiesLoading">
            <table class="table table-hover align-middle mb-0">
              <thead>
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
                  <td>
                    <a
                      [routerLink]="['/policies', policy.policyId]"
                      class="policy-link code-identifier"
                    >
                      {{ policy.policyNumber }}
                    </a>
                  </td>
                  <td>
                    <a
                      [routerLink]="['/customers', policy.customerId]"
                      class="policy-link"
                    >
                      {{ policy.customerName || ('Customer #' + policy.customerId) }}
                    </a>
                  </td>
                  <td>{{ policy.startDate | date: 'mediumDate' }}</td>
                  <td>{{ policy.endDate | date: 'mediumDate' }}</td>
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
                      class="pill-btn pill-view"
                    >
                      View
                    </a>
                  </td>
                </tr>
                <tr *ngIf="policies.length === 0 && !policiesError">
                  <td colspan="8" class="text-center">
                    <div class="empty-state">
                      <i class="bi bi-file-earmark-x"></i>
                      <p class="mb-0">No policies are currently associated with this product.</p>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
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
  styles: [
    `
      :host { display: block; }
      .hero-card { display: flex; flex-direction: column; gap: 0.9rem; }
      .hero-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
      .hero-pills { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
      .code-pill { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.28rem 0.7rem; border-radius: 999px; background: rgba(255,255,255,0.72); border: 1px solid rgba(255,255,255,0.85); font-size: 0.76rem; font-weight: 700; color: #0f766e; }
      .type-pill { display: inline-flex; align-items: center; padding: 0.28rem 0.7rem; border-radius: 999px; background: rgba(255,255,255,0.6); border: 1px solid rgba(255,255,255,0.8); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; color: #134e4a; text-transform: uppercase; }
      .hero-eyebrow { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #0f766e; margin-bottom: 0.25rem; }
      .hero-title { font-size: 1.55rem; font-weight: 700; color: #0f172a; margin: 0; line-height: 1.25; }
      .hero-desc { color: #334155; line-height: 1.65; margin: 0; white-space: pre-line; }
      .hero-desc.muted { color: #64748b; font-style: italic; }
      .hero-divider { border: 0; border-top: 1px dashed rgba(15,23,42,0.12); margin: 0.15rem 0 0; }
      .hero-meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem 1rem; }
      .pricing-card { display: flex; flex-direction: column; gap: 0.9rem; }
      .price-label { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #92400e; margin-bottom: 0.2rem; }
      .price-value { font-size: 2.2rem; font-weight: 800; letter-spacing: -0.02em; color: #78350f; font-variant-numeric: tabular-nums; line-height: 1.1; }
      .price-unit { font-size: 0.76rem; color: #a16207; margin-top: 0.2rem; }
      .availability { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.7rem 0.85rem; border-radius: 0.85rem; background: rgba(255,255,255,0.55); border: 1px solid rgba(255,255,255,0.75); }
      .avail-label { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #a16207; }
      .avail-state { font-size: 0.82rem; font-weight: 600; color: #78350f; }
      .action-stack { display: grid; gap: 0.5rem; margin-top: auto; }
      .pill-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; width: 100%; border-radius: 999px; padding: 0.5rem 0.85rem; font-size: 0.82rem; font-weight: 600; border: 1px solid transparent; text-decoration: none; cursor: pointer; transition: transform 0.12s ease, box-shadow 0.12s ease, background-color 0.12s ease; }
      .pill-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 3px 10px rgba(15,23,42,0.12); }
      .pill-btn:disabled { opacity: 0.55; cursor: not-allowed; }
      .pill-edit { background: #4f46e5; color: #fff; }
      .pill-warn { background: rgba(254,243,199,0.95); border-color: rgba(245,158,11,0.4); color: #92400e; }
      .pill-ok { background: rgba(209,250,229,0.95); border-color: rgba(16,185,129,0.4); color: #065f46; }
      .pill-del { background: rgba(254,226,226,0.9); border-color: rgba(248,113,113,0.4); color: #991b1b; }
      .pill-view { background: rgba(255,255,255,0.8); border-color: rgba(148,163,184,0.4); color: #334155; }
      .policies-card { overflow: hidden; }
      .policies-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 1rem 1.25rem; border-bottom: 1px solid rgba(148,163,184,0.18); }
      .policies-head .bento-section-title { display: inline-flex; align-items: center; gap: 0.45rem; }
      .policies-body { padding: 1rem 1.25rem; }
      .count-pill { display: inline-flex; align-items: center; padding: 0.22rem 0.65rem; border-radius: 999px; background: rgba(224,231,255,0.85); color: #3730a3; font-size: 0.74rem; font-weight: 700; }
      .policies-card .table thead th { background: rgba(248,250,252,0.55); }
      .policies-card .table tbody tr:hover { background: rgba(224,231,255,0.22); }
      .policy-link { color: #4f46e5; font-weight: 600; text-decoration: none; }
      .policy-link:hover { text-decoration: underline; }
      .policies-card .pill-btn { width: auto; padding: 0.28rem 0.7rem; font-size: 0.78rem; }
    `,
  ],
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
