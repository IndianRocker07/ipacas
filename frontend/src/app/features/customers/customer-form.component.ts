import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Customer, CustomerPayload } from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { CustomerService } from '../../services/customer.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';

function pastDateValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value as string | null;
  if (!value) {
    return null;
  }
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { invalidDate: true };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (parsed >= today) {
    return { pastDate: true };
  }
  return null;
}

@Component({
  selector: 'app-customer-form',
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
      [title]="isEditMode ? 'Edit Customer' : 'New Customer'"
      [subtitle]="
        isEditMode
          ? 'Update customer master record and contact details.'
          : 'Register a new policyholder in the customer master.'
      "
      [backRoute]="isEditMode && customerId ? '/customers/' + customerId : '/customers'"
    ></app-page-header>

    <app-alert-banner
      *ngIf="errorMessage"
      type="danger"
      [message]="errorMessage"
      (dismissed)="errorMessage = ''"
    ></app-alert-banner>

    <app-loading-spinner
      *ngIf="loading"
      message="Loading customer details..."
    ></app-loading-spinner>

    <div class="card border-0 shadow-sm" *ngIf="!loading">
      <div class="card-body p-4">
        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="row g-3">
            <div class="col-md-4">
              <label for="customerCode" class="form-label fw-medium">
                Customer Code <span class="text-danger">*</span>
              </label>
              <input
                id="customerCode"
                type="text"
                class="form-control"
                [class.is-invalid]="hasError('customerCode')"
                formControlName="customerCode"
                placeholder="e.g. CUST-1001"
                maxlength="30"
              />
              <div class="invalid-feedback" *ngIf="getFieldError('customerCode') as err">
                {{ err }}
              </div>
            </div>

            <div class="col-md-8">
              <label for="fullName" class="form-label fw-medium">
                Full Name <span class="text-danger">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                class="form-control"
                [class.is-invalid]="hasError('fullName')"
                formControlName="fullName"
                placeholder="e.g. Priya Sharma"
                maxlength="120"
              />
              <div class="invalid-feedback" *ngIf="getFieldError('fullName') as err">
                {{ err }}
              </div>
            </div>

            <div class="col-md-4">
              <label for="dateOfBirth" class="form-label fw-medium">
                Date of Birth <span class="text-danger">*</span>
              </label>
              <input
                id="dateOfBirth"
                type="date"
                class="form-control"
                [class.is-invalid]="hasError('dateOfBirth')"
                formControlName="dateOfBirth"
                [max]="maxDob"
              />
              <div class="invalid-feedback" *ngIf="getFieldError('dateOfBirth') as err">
                {{ err }}
              </div>
            </div>

            <div class="col-md-4">
              <label for="phone" class="form-label fw-medium">
                Phone <span class="text-danger">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                class="form-control"
                [class.is-invalid]="hasError('phone')"
                formControlName="phone"
                placeholder="+1 (555) 234-5678"
                maxlength="25"
              />
              <div class="invalid-feedback" *ngIf="getFieldError('phone') as err">
                {{ err }}
              </div>
            </div>

            <div class="col-md-4">
              <label for="email" class="form-label fw-medium">
                Email <span class="text-danger">*</span>
              </label>
              <input
                id="email"
                type="email"
                class="form-control"
                [class.is-invalid]="hasError('email')"
                formControlName="email"
                placeholder="priya.sharma@example.com"
              />
              <div class="invalid-feedback" *ngIf="getFieldError('email') as err">
                {{ err }}
              </div>
            </div>

            <div class="col-12">
              <label for="address" class="form-label fw-medium">
                Address <span class="text-danger">*</span>
              </label>
              <textarea
                id="address"
                rows="3"
                class="form-control"
                [class.is-invalid]="hasError('address')"
                formControlName="address"
                placeholder="Street address, city, state, postal code"
                maxlength="300"
              ></textarea>
              <div class="d-flex justify-content-between mt-1">
                <div class="text-danger small" *ngIf="getFieldError('address') as err">
                  {{ err }}
                </div>
                <span class="text-muted small ms-auto">
                  {{ (form.get('address')?.value || '').length }}/300
                </span>
              </div>
            </div>
          </div>

          <hr class="my-4" />

          <div class="d-flex justify-content-end gap-2">
            <a
              [routerLink]="isEditMode && customerId ? ['/customers', customerId] : ['/customers']"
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
              {{ isEditMode ? 'Save Changes' : 'Create Customer' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class CustomerFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly customerService = inject(CustomerService);

  readonly form = this.fb.nonNullable.group({
    customerCode: ['', [Validators.required, Validators.maxLength(30)]],
    fullName: [
      '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    ],
    dateOfBirth: ['', [Validators.required, pastDateValidator]],
    phone: [
      '',
      [Validators.required, Validators.pattern(/^[+0-9\-() ]{7,25}$/)],
    ],
    email: ['', [Validators.required, Validators.email]],
    address: ['', [Validators.required, Validators.maxLength(300)]],
  });

  isEditMode = false;
  customerId: number | null = null;
  loading = false;
  submitting = false;
  errorMessage = '';
  fieldErrors: Record<string, string> = {};
  readonly maxDob = this.computeYesterdayIso();

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const parsedId = Number(idParam);
      if (Number.isFinite(parsedId) && parsedId > 0) {
        this.isEditMode = true;
        this.customerId = parsedId;
        this.loadCustomer(parsedId);
      } else {
        this.errorMessage = 'Invalid customer ID.';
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

  private computeYesterdayIso(): string {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }

  private loadCustomer(id: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.customerService.getById(id).subscribe({
      next: (customer: Customer) => {
        this.form.patchValue({
          customerCode: customer.customerCode ?? '',
          fullName: customer.fullName ?? '',
          dateOfBirth: customer.dateOfBirth ? customer.dateOfBirth.slice(0, 10) : '',
          phone: customer.phone ?? '',
          email: customer.email ?? '',
          address: customer.address ?? '',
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
    if (control.errors['minlength']) {
      return `Must be at least ${control.errors['minlength'].requiredLength} characters.`;
    }
    if (control.errors['maxlength']) {
      return `Must be at most ${control.errors['maxlength'].requiredLength} characters.`;
    }
    if (control.errors['email']) {
      return 'Please enter a valid email address.';
    }
    if (control.errors['pattern']) {
      return 'Enter a valid phone number (7–25 chars: digits, +, -, (), spaces).';
    }
    if (control.errors['pastDate']) {
      return 'Date of birth must be in the past.';
    }
    if (control.errors['invalidDate']) {
      return 'Please enter a valid date.';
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
    const payload: CustomerPayload = {
      customerCode: raw.customerCode.trim(),
      fullName: raw.fullName.trim(),
      dateOfBirth: raw.dateOfBirth,
      phone: raw.phone.trim(),
      email: raw.email.trim(),
      address: raw.address.trim(),
    };

    this.submitting = true;
    const request$ =
      this.isEditMode && this.customerId !== null
        ? this.customerService.update(this.customerId, payload)
        : this.customerService.create(payload);

    request$.subscribe({
      next: (saved: Customer) => {
        this.submitting = false;
        void this.router.navigate(['/customers', saved.customerId]);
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
