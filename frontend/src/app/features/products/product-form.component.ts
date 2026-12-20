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

    <div class="card border-0 shadow-sm" *ngIf="!loading">
      <div class="card-body p-4">
        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="row g-3">
            <div class="col-md-4">
              <label for="productCode" class="form-label fw-medium">
                Product Code <span class="text-danger">*</span>
              </label>
              <input
                id="productCode"
                type="text"
                class="form-control"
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
              <label for="productName" class="form-label fw-medium">
                Product Name <span class="text-danger">*</span>
              </label>
              <input
                id="productName"
                type="text"
                class="form-control"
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
              <label for="insuranceType" class="form-label fw-medium">
                Insurance Type <span class="text-danger">*</span>
              </label>
              <select
                id="insuranceType"
                class="form-select"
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
              <label for="basePremium" class="form-label fw-medium">
                Base Premium <span class="text-danger">*</span>
              </label>
              <div class="input-group has-validation">
                <span class="input-group-text">$</span>
                <input
                  id="basePremium"
                  type="number"
                  step="0.01"
                  min="0.01"
                  class="form-control"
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
              <label for="description" class="form-label fw-medium">
                Description
              </label>
              <textarea
                id="description"
                rows="3"
                class="form-control"
                [class.is-invalid]="hasError('description')"
                formControlName="description"
                placeholder="Optional summary of coverage scope, limits, and eligibility."
                maxlength="500"
              ></textarea>
              <div class="d-flex justify-content-between mt-1">
                <div class="text-danger small" *ngIf="getFieldError('description') as err">
                  {{ err }}
                </div>
                <span class="text-muted small ms-auto">
                  {{ (form.get('description')?.value || '').length }}/500
                </span>
              </div>
            </div>

            <div class="col-12">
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
              <div class="text-danger small mt-1" *ngIf="fieldErrors['active']">
                {{ fieldErrors['active'] }}
              </div>
            </div>
          </div>

          <hr class="my-4" />

          <div class="d-flex justify-content-end gap-2">
            <a
              [routerLink]="isEditMode && productId ? ['/products', productId] : ['/products']"
              class="btn btn-outline-secondary"
            >
              Cancel
            </a>
            <button type="submit" class="btn btn-primary" [disabled]="submitting">
              <span
                *ngIf="submitting"
                class="spinner-border spinner-border-sm me-2"
                role="status"
                aria-hidden="true"
              ></span>
              {{ isEditMode ? 'Save Changes' : 'Create Product' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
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
