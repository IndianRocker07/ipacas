import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  INSURANCE_TYPES,
  InsuranceProduct,
  InsuranceProductPayload,
} from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { ProductService } from '../../services/product.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    AlertBannerComponent,
    LoadingSpinnerComponent,
  ],
  template: `
    <app-page-header
      [title]="isEditMode ? 'Edit Product' : 'New Insurance Product'"
      [subtitle]="
        isEditMode
          ? 'Modify product specifications, pricing, and active status.'
          : 'Configure a new insurance product for policy issuance.'
      "
      [backRoute]="isEditMode && productId ? '/products/' + productId : '/products'"
    ></app-page-header>

    <app-alert-banner
      *ngIf="errorMessage"
      type="danger"
      [message]="errorMessage"
      (dismissed)="errorMessage = ''"
    ></app-alert-banner>

    <app-loading-spinner
      *ngIf="loading"
      message="Loading product details..."
    ></app-loading-spinner>

    <div class="bento-grid" *ngIf="!loading">
      <div class="bento-card bento-span-8 form-card">
        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="row g-3">
            <div class="col-md-4">
              <label for="productCode" class="form-label">
                Product Code <span class="req">*</span>
              </label>
              <input
                id="productCode"
                type="text"
                class="form-control glass-input"
                [class.is-invalid]="hasError('productCode')"
                formControlName="productCode"
                placeholder="e.g. PRD-AUTO-01"
                maxlength="30"
              />
              <div class="invalid-feedback" *ngIf="getFieldError('productCode') as err">
                {{ err }}
              </div>
            </div>

            <div class="col-md-8">
              <label for="productName" class="form-label">
                Product Name <span class="req">*</span>
              </label>
              <input
                id="productName"
                type="text"
                class="form-control glass-input"
                [class.is-invalid]="hasError('productName')"
                formControlName="productName"
                placeholder="e.g. Comprehensive Auto Shield"
                maxlength="120"
              />
              <div class="invalid-feedback" *ngIf="getFieldError('productName') as err">
                {{ err }}
              </div>
            </div>

            <div class="col-md-6">
              <label for="insuranceType" class="form-label">
                Insurance Type <span class="req">*</span>
              </label>
              <select
                id="insuranceType"
                class="form-select glass-input"
                [class.is-invalid]="hasError('insuranceType')"
                formControlName="insuranceType"
              >
                <option value="">Select insurance type...</option>
                <option *ngFor="let type of insuranceTypes" [value]="type">
                  {{ formatLabel(type) }}
                </option>
              </select>
              <div class="invalid-feedback" *ngIf="getFieldError('insuranceType') as err">
                {{ err }}
              </div>
            </div>

            <div class="col-md-6">
              <label for="basePremium" class="form-label">
                Base Premium <span class="req">*</span>
              </label>
              <div class="input-group has-validation">
                <span class="input-group-text glass-addon">$</span>
                <input
                  id="basePremium"
                  type="number"
                  step="0.01"
                  min="0.01"
                  class="form-control glass-input"
                  [class.is-invalid]="hasError('basePremium')"
                  formControlName="basePremium"
                  placeholder="0.00"
                />
                <div class="invalid-feedback" *ngIf="getFieldError('basePremium') as err">
                  {{ err }}
                </div>
              </div>
            </div>

            <div class="col-12">
              <label for="description" class="form-label">Description</label>
              <textarea
                id="description"
                rows="3"
                class="form-control glass-input"
                [class.is-invalid]="hasError('description')"
                formControlName="description"
                placeholder="Optional summary of coverage scope, limits, and eligibility."
                maxlength="500"
              ></textarea>
              <div class="d-flex justify-content-between mt-1">
                <div class="text-danger small" *ngIf="getFieldError('description') as err">
                  {{ err }}
                </div>
                <span class="char-count ms-auto">
                  {{ (form.get('description')?.value || '').length }}/500
                </span>
              </div>
            </div>

            <div class="col-12">
              <div class="switch-row">
                <div class="form-check form-switch">
                  <input
                    id="active"
                    type="checkbox"
                    class="form-check-input"
                    role="switch"
                    formControlName="active"
                  />
                  <label class="form-check-label fw-medium" for="active">
                    Active (available for new policy issuance)
                  </label>
                </div>
              </div>
              <div class="text-danger small mt-1" *ngIf="fieldErrors['active']">
                {{ fieldErrors['active'] }}
              </div>
            </div>
          </div>

          <div class="form-actions">
            <a
              [routerLink]="isEditMode && productId ? ['/products', productId] : ['/products']"
              class="pill-btn pill-cancel"
            >
              Cancel
            </a>
            <button type="submit" class="pill-btn pill-save" [disabled]="submitting">
              <span
                *ngIf="submitting"
                class="spinner-border spinner-border-sm"
                role="status"
                aria-hidden="true"
              ></span>
              {{ isEditMode ? 'Save Changes' : 'Create Product' }}
            </button>
          </div>
        </form>
      </div>

      <aside class="bento-card bento-lavender bento-span-4 guide-card">
        <div>
          <h5 class="bento-section-title">
            <i class="bi bi-journal-check"></i> Product Catalog Guide
          </h5>
          <p class="guide-intro">Rules applied when validating a catalog product.</p>
        </div>

        <ul class="guide-list">
          <li>
            <i class="bi bi-upc"></i>
            <span>
              <strong>Unique product code</strong> — required, up to 30 characters, and must not
              duplicate an existing catalog code.
            </span>
          </li>
          <li>
            <i class="bi bi-currency-dollar"></i>
            <span>
              <strong>Positive base premium</strong> — required, minimum $0.01, used as the base
              rate for policy pricing.
            </span>
          </li>
          <li>
            <i class="bi bi-toggle-on"></i>
            <span>
              <strong>Active flag</strong> — active products are open for new policy issuance;
              inactive products stay on file but cannot be issued.
            </span>
          </li>
          <li>
            <i class="bi bi-card-text"></i>
            <span>
              <strong>Description</strong> — optional coverage summary, up to 500 characters.
            </span>
          </li>
        </ul>

        <div class="preview-box">
          <div class="preview-eyebrow">Live Preview</div>
          <div class="preview-code code-identifier">{{ previewCode }}</div>
          <div class="preview-name">{{ previewName }}</div>
          <div class="preview-meta">
            <span class="preview-type">{{ previewType }}</span>
            <span class="preview-price">
              {{ previewBasePremium === null ? '—' : (previewBasePremium | currency: 'USD' : 'symbol' : '1.2-2') }}
            </span>
          </div>
          <div class="preview-footer">
            <span class="preview-avail">Availability</span>
            <span class="preview-state" [ngClass]="previewActive ? 'state-on' : 'state-off'">
              {{ previewActive ? 'ACTIVE' : 'INACTIVE' }}
            </span>
          </div>
        </div>
      </aside>
    </div>
  `,
  styles: [
    `
      :host { display: block; }
      .form-card { display: flex; flex-direction: column; }
      .form-card form { display: flex; flex-direction: column; height: 100%; }
      .req { color: #e11d48; margin-left: 0.1rem; }
      .glass-input { border: 1px solid rgba(148,163,184,0.38); background: rgba(255,255,255,0.72); border-radius: 0.75rem; padding: 0.55rem 0.8rem; color: #0f172a; box-shadow: 0 1px 2px rgba(15,23,42,0.04); transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease; }
      .glass-input:focus { outline: none; border-color: rgba(99,102,241,0.65); background: rgba(255,255,255,0.94); box-shadow: 0 0 0 0.2rem rgba(99,102,241,0.14); }
      .glass-input.is-invalid { border-color: #e11d48; }
      .glass-input.is-invalid:focus { box-shadow: 0 0 0 0.2rem rgba(225,29,72,0.15); }
      .glass-addon { border: 1px solid rgba(148,163,184,0.38); border-right: 0; background: rgba(248,250,252,0.8); border-radius: 0.75rem 0 0 0.75rem; color: #64748b; font-weight: 700; }
      .input-group .glass-input { border-radius: 0 0.75rem 0.75rem 0; }
      textarea.glass-input { resize: vertical; min-height: 104px; }
      .char-count { font-size: 0.74rem; color: #64748b; font-variant-numeric: tabular-nums; }
      .switch-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.8rem 0.95rem; border-radius: 0.9rem; background: rgba(240,253,250,0.7); border: 1px solid rgba(94,234,212,0.4); }
      .switch-row .form-check { display: flex; align-items: center; gap: 0.5rem; margin: 0; }
      .switch-row .form-check-input { width: 2.35rem; height: 1.3rem; margin: 0; cursor: pointer; }
      .form-actions { display: flex; justify-content: flex-end; gap: 0.6rem; flex-wrap: wrap; margin-top: auto; padding-top: 1.35rem; border-top: 1px dashed rgba(15,23,42,0.12); }
      .pill-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; border-radius: 999px; padding: 0.55rem 1.15rem; font-size: 0.85rem; font-weight: 600; border: 1px solid transparent; text-decoration: none; cursor: pointer; transition: transform 0.12s ease, box-shadow 0.12s ease; }
      .pill-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 3px 10px rgba(15,23,42,0.12); }
      .pill-btn:disabled { opacity: 0.55; cursor: not-allowed; }
      .pill-cancel { background: rgba(255,255,255,0.8); border-color: rgba(148,163,184,0.4); color: #475569; }
      .pill-save { background: #4f46e5; color: #fff; }
      .guide-card { display: flex; flex-direction: column; gap: 1rem; }
      .guide-card .bento-section-title { display: inline-flex; align-items: center; gap: 0.45rem; margin-bottom: 0.35rem; }
      .guide-intro { margin: 0; font-size: 0.8rem; color: #5b21b6; }
      .guide-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; }
      .guide-list li { display: flex; gap: 0.55rem; font-size: 0.82rem; color: #4c1d95; line-height: 1.45; }
      .guide-list i { color: #7c3aed; margin-top: 0.1rem; }
      .preview-box { margin-top: auto; padding: 0.95rem; border-radius: 1rem; background: rgba(255,255,255,0.66); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 4px 14px rgba(76,29,149,0.06); }
      .preview-eyebrow { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #7c3aed; margin-bottom: 0.25rem; }
      .preview-code { font-size: 0.74rem; font-weight: 700; color: #6d28d9; letter-spacing: 0.03em; }
      .preview-name { font-size: 1rem; font-weight: 700; color: #1e1b4b; margin: 0.2rem 0 0.5rem; }
      .preview-meta { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; font-size: 0.78rem; color: #5b21b6; }
      .preview-type { font-weight: 600; }
      .preview-price { font-size: 1.05rem; font-weight: 800; color: #4c1d95; font-variant-numeric: tabular-nums; }
      .preview-footer { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-top: 0.7rem; padding-top: 0.65rem; border-top: 1px dashed rgba(91,33,182,0.2); }
      .preview-avail { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #7c3aed; }
      .preview-state { display: inline-flex; align-items: center; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.68rem; font-weight: 700; letter-spacing: 0.04em; }
      .state-on { background: rgba(209,250,229,0.95); color: #065f46; }
      .state-off { background: rgba(241,245,249,0.95); color: #64748b; }
      @media (max-width: 991.98px) { .preview-box { margin-top: 0.5rem; } }
    `,
  ],
})
export class ProductFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productService = inject(ProductService);

  readonly insuranceTypes = INSURANCE_TYPES;

  readonly form = this.fb.group({
    productCode: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(30),
    ]),
    productName: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(120),
    ]),
    insuranceType: this.fb.nonNullable.control('', [Validators.required]),
    description: this.fb.nonNullable.control('', [Validators.maxLength(500)]),
    basePremium: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    active: this.fb.nonNullable.control(true),
  });

  isEditMode = false;
  productId: number | null = null;
  loading = false;
  submitting = false;
  errorMessage = '';
  fieldErrors: Record<string, string> = {};

  get previewCode(): string {
    const code = (this.form.get('productCode')?.value ?? '').trim();
    return code || 'PRD-XXX-01';
  }

  get previewName(): string {
    const name = (this.form.get('productName')?.value ?? '').trim();
    return name || 'Untitled Product';
  }

  get previewType(): string {
    const type = this.form.get('insuranceType')?.value;
    return type ? this.formatLabel(type) : 'Type not set';
  }

  get previewBasePremium(): number | null {
    const value = this.form.get('basePremium')?.value;
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  get previewActive(): boolean {
    return Boolean(this.form.get('active')?.value);
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const parsedId = Number(idParam);
      if (Number.isFinite(parsedId) && parsedId > 0) {
        this.isEditMode = true;
        this.productId = parsedId;
        this.loadProduct(parsedId);
      } else {
        this.errorMessage = 'Invalid product ID.';
      }
    }

    this.form.valueChanges.subscribe(() => {
      if (Object.keys(this.fieldErrors).length > 0) {
        for (const key of Object.keys(this.fieldErrors)) {
          const ctrl = this.form.get(key);
          if (ctrl?.dirty) {
            delete this.fieldErrors[key];
          }
        }
      }
    });
  }

  private loadProduct(id: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.productService.getById(id).subscribe({
      next: (product: InsuranceProduct) => {
        this.form.patchValue({
          productCode: product.productCode ?? '',
          productName: product.productName ?? '',
          insuranceType: product.insuranceType ?? '',
          description: product.description ?? '',
          basePremium: product.basePremium ?? null,
          active: product.active,
        });
        this.form.markAsPristine();
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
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

  hasError(field: string): boolean {
    if (this.fieldErrors[field]) {
      return true;
    }
    const control = this.form.get(field);
    return Boolean(control && control.invalid && (control.touched || control.dirty));
  }

  getFieldError(field: string): string | null {
    if (this.fieldErrors[field]) {
      return this.fieldErrors[field];
    }
    const control = this.form.get(field);
    if (!control || !control.errors || !(control.touched || control.dirty)) {
      return null;
    }
    if (control.errors['required']) {
      return 'This field is required.';
    }
    if (control.errors['maxlength']) {
      return `Must be at most ${control.errors['maxlength'].requiredLength} characters.`;
    }
    if (control.errors['min']) {
      return `Must be at least ${control.errors['min'].min}.`;
    }
    return 'Invalid value.';
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.fieldErrors = {};
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: InsuranceProductPayload = {
      productCode: raw.productCode.trim(),
      productName: raw.productName.trim(),
      insuranceType: raw.insuranceType,
      description: raw.description.trim(),
      basePremium: Number(raw.basePremium),
      active: raw.active,
    };

    this.submitting = true;
    const request$ =
      this.isEditMode && this.productId !== null
        ? this.productService.update(this.productId, payload)
        : this.productService.create(payload);

    request$.subscribe({
      next: (saved: InsuranceProduct) => {
        this.submitting = false;
        void this.router.navigate(['/products', saved.productId]);
      },
      error: (err: unknown) => {
        const apiError = extractApiError(err);
        this.errorMessage = apiError.message;
        if (apiError.fieldErrors) {
          this.fieldErrors = { ...apiError.fieldErrors };
          for (const field of Object.keys(this.fieldErrors)) {
            this.form.get(field)?.markAsTouched();
            this.form.get(field)?.markAsPristine();
          }
        }
        this.submitting = false;
      },
    });
  }
}
