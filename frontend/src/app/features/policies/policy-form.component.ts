import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import {
  POLICY_STATUSES,
  Customer,
  InsuranceProduct,
  Policy,
  PolicyPayload,
  PolicyStatus
} from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { CustomerService } from '../../services/customer.service';
import { PolicyService } from '../../services/policy.service';
import { ProductService } from '../../services/product.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';

const policyDateRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const start = control.get('startDate')?.value as string | null;
  const end = control.get('endDate')?.value as string | null;
  if (!start || !end) {
    return null;
  }
  return end > start ? null : { dateRange: true };
};

const policySumInsuredValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const premiumRaw = control.get('premiumAmount')?.value;
  const sumRaw = control.get('sumInsured')?.value;
  if (premiumRaw === null || premiumRaw === '' || premiumRaw === undefined) {
    return null;
  }
  if (sumRaw === null || sumRaw === '' || sumRaw === undefined) {
    return null;
  }
  const premium = Number(premiumRaw);
  const sum = Number(sumRaw);
  if (!Number.isFinite(premium) || !Number.isFinite(sum)) {
    return null;
  }
  return sum >= premium ? null : { sumInsuredTooLow: true };
};

@Component({
  selector: 'app-policy-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterLink,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    PageHeaderComponent
  ],
  template: `
    <app-page-header
      [title]="isEdit ? 'Edit Policy' : 'New Policy'"
      [subtitle]="isEdit ? 'Update policy terms and status.' : 'Issue a new policy against a customer and product.'"
      backRoute="/policies"></app-page-header>

    <app-alert-banner type="danger" [message]="errorMessage" (dismissed)="errorMessage = null"></app-alert-banner>

    <app-loading-spinner *ngIf="loading" message="Loading policy form..."></app-loading-spinner>

    <form *ngIf="!loading" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="row g-3">
        <div class="col-lg-8">
          <div class="card border-0 shadow-sm mb-3">
            <div class="card-header bg-white fw-semibold">
              <i class="bi bi-file-earmark-text me-2 text-primary"></i>Policy details
            </div>
            <div class="card-body">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label" for="policyNumber">Policy number <span class="text-danger">*</span></label>
                  <input
                    id="policyNumber"
                    type="text"
                    class="form-control"
                    formControlName="policyNumber"
                    placeholder="e.g. POL-2026-0001"
                    [class.is-invalid]="isInvalid('policyNumber')" />
                  <div class="invalid-feedback" *ngIf="errorFor('policyNumber') as msg">{{ msg }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="policyStatus">Policy status <span class="text-danger">*</span></label>
                  <select
                    id="policyStatus"
                    class="form-select"
                    formControlName="policyStatus"
                    [class.is-invalid]="isInvalid('policyStatus')">
                    <option *ngFor="let s of statuses" [ngValue]="s">{{ label(s) }}</option>
                  </select>
                  <div class="invalid-feedback" *ngIf="errorFor('policyStatus') as msg">{{ msg }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="customerId">Customer <span class="text-danger">*</span></label>
                  <select
                    id="customerId"
                    class="form-select"
                    formControlName="customerId"
                    [class.is-invalid]="isInvalid('customerId')">
                    <option [ngValue]="null">Select a customer</option>
                    <option *ngFor="let c of customers" [ngValue]="c.customerId">
                      {{ c.fullName }} ({{ c.customerCode }})
                    </option>
                  </select>
                  <div class="invalid-feedback" *ngIf="errorFor('customerId') as msg">{{ msg }}</div>
                  <div class="form-text" *ngIf="!customers.length">No customers available. Create a customer first.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="productId">Insurance product <span class="text-danger">*</span></label>
                  <select
                    id="productId"
                    class="form-select"
                    formControlName="productId"
                    (change)="onProductChange()"
                    [class.is-invalid]="isInvalid('productId')">
                    <option [ngValue]="null">Select a product</option>
                    <option *ngFor="let p of products" [ngValue]="p.productId">
                      {{ p.productName }} — {{ p.basePremium | currency: 'INR' : 'symbol' : '1.2-2' }}{{ p.active ? '' : ' (inactive)' }}
                    </option>
                  </select>
                  <div class="invalid-feedback" *ngIf="errorFor('productId') as msg">{{ msg }}</div>
                  <div class="form-text" *ngIf="!products.length">No products available for this mode.</div>
                </div>
              </div>
            </div>
          </div>

          <div class="card border-0 shadow-sm">
            <div class="card-header bg-white fw-semibold">
              <i class="bi bi-calendar-range me-2 text-primary"></i>Coverage period and amounts
            </div>
            <div class="card-body">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label" for="startDate">Start date <span class="text-danger">*</span></label>
                  <input
                    id="startDate"
                    type="date"
                    class="form-control"
                    formControlName="startDate"
                    [class.is-invalid]="isInvalid('startDate')" />
                  <div class="invalid-feedback" *ngIf="errorFor('startDate') as msg">{{ msg }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="endDate">End date <span class="text-danger">*</span></label>
                  <input
                    id="endDate"
                    type="date"
                    class="form-control"
                    formControlName="endDate"
                    [class.is-invalid]="isInvalid('endDate') || dateRangeError" />
                  <div class="invalid-feedback" *ngIf="errorFor('endDate') as msg">{{ msg }}</div>
                  <div class="invalid-feedback d-block" *ngIf="dateRangeError">End date must be strictly after the start date.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="premiumAmount">Premium amount <span class="text-danger">*</span></label>
                  <div class="input-group has-validation">
                    <span class="input-group-text">₹</span>
                    <input
                      id="premiumAmount"
                      type="number"
                      class="form-control"
                      step="0.01"
                      min="0.01"
                      placeholder="0.00"
                      formControlName="premiumAmount"
                      (input)="premiumTouched = true"
                      [class.is-invalid]="isInvalid('premiumAmount')" />
                  </div>
                  <div class="invalid-feedback d-block" *ngIf="errorFor('premiumAmount') as msg">{{ msg }}</div>
                  <div class="form-text" *ngIf="!isEdit">Selecting a product suggests its base premium.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="sumInsured">Sum insured <span class="text-danger">*</span></label>
                  <div class="input-group has-validation">
                    <span class="input-group-text">₹</span>
                    <input
                      id="sumInsured"
                      type="number"
                      class="form-control"
                      step="0.01"
                      min="0.01"
                      placeholder="0.00"
                      formControlName="sumInsured"
                      [class.is-invalid]="isInvalid('sumInsured') || sumInsuredError" />
                  </div>
                  <div class="invalid-feedback" *ngIf="errorFor('sumInsured') as msg">{{ msg }}</div>
                  <div class="invalid-feedback d-block" *ngIf="sumInsuredError">
                    Sum insured must be greater than or equal to the premium amount.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="card border-0 shadow-sm mb-3">
            <div class="card-header bg-white fw-semibold">
              <i class="bi bi-lightbulb me-2 text-warning"></i>Policy guidance
            </div>
            <div class="card-body small text-muted">
              <p class="mb-2">A policy links a customer to an insurance product for a covered validity window.</p>
              <ul class="mb-0 ps-3">
                <li class="mb-1">End date must be strictly after the start date.</li>
                <li class="mb-1">Premium must be at least 0.01.</li>
                <li class="mb-1">Sum insured must cover at least the premium amount.</li>
                <li>Policies with registered claims cannot be deleted — cancel them instead.</li>
              </ul>
            </div>
          </div>

          <div class="d-grid gap-2">
            <button class="btn btn-primary" type="submit" [disabled]="saving">
              <span class="spinner-border spinner-border-sm me-2" *ngIf="saving"></span>
              {{ saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create policy' }}
            </button>
            <a class="btn btn-outline-secondary" routerLink="/policies">Cancel</a>
          </div>
        </div>
      </div>
    </form>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `
  ]
})
export class PolicyFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly policyService = inject(PolicyService);
  private readonly customerService = inject(CustomerService);
  private readonly productService = inject(ProductService);

  form: FormGroup;
  customers: Customer[] = [];
  products: InsuranceProduct[] = [];
  statuses = POLICY_STATUSES;

  isEdit = false;
  policyId = 0;
  loading = true;
  saving = false;
  submitted = false;
  premiumTouched = false;

  errorMessage: string | null = null;
  fieldErrors: Record<string, string> = {};

  constructor() {
    this.form = this.fb.group(
      {
        policyNumber: ['', [Validators.required, Validators.maxLength(50)]],
        customerId: [null as number | null, [Validators.required]],
        productId: [null as number | null, [Validators.required]],
        startDate: ['', [Validators.required]],
        endDate: ['', [Validators.required]],
        premiumAmount: [null as number | null, [Validators.required, Validators.min(0.01)]],
        sumInsured: [null as number | null, [Validators.required, Validators.min(0.01)]],
        policyStatus: ['DRAFT' as PolicyStatus, [Validators.required]]
      },
      { validators: [policyDateRangeValidator, policySumInsuredValidator] }
    );
  }

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    this.policyId = rawId ? Number(rawId) : 0;
    this.isEdit = !!rawId && !Number.isNaN(this.policyId);

    this.loading = true;
    forkJoin({
      customers: this.customerService.getAll(),
      products: this.productService.getAll(this.isEdit ? {} : { active: true }),
      policy: this.isEdit ? this.policyService.getById(this.policyId) : of(null)
    }).subscribe({
      next: ({ customers, products, policy }) => {
        this.customers = customers;
        this.products = products;
        if (policy) {
          this.patchPolicy(policy);
        } else {
          this.applyCreateDefaults();
        }
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      }
    });
  }

  private patchPolicy(policy: Policy): void {
    this.premiumTouched = true;
    this.form.patchValue({
      policyNumber: policy.policyNumber,
      customerId: policy.customerId,
      productId: policy.productId,
      startDate: this.toDateInput(policy.startDate),
      endDate: this.toDateInput(policy.endDate),
      premiumAmount: policy.premiumAmount,
      sumInsured: policy.sumInsured,
      policyStatus: policy.policyStatus
    });
  }

  private applyCreateDefaults(): void {
    const start = this.today();
    this.form.patchValue({
      startDate: start,
      endDate: this.addYears(start, 1)
    });

    const query = this.route.snapshot.queryParamMap;
    const customerId = Number(query.get('customerId'));
    if (customerId && !Number.isNaN(customerId)) {
      this.form.patchValue({ customerId });
    }
    const productId = Number(query.get('productId'));
    if (productId && !Number.isNaN(productId)) {
      this.form.patchValue({ productId });
      const product = this.products.find((p) => p.productId === productId);
      if (product && !this.premiumTouched) {
        this.form.patchValue({ premiumAmount: product.basePremium });
      }
    }
  }

  onProductChange(): void {
    if (this.isEdit || this.premiumTouched) {
      return;
    }
    const productId = Number(this.form.get('productId')?.value);
    const product = this.products.find((p) => p.productId === productId);
    if (product) {
      this.form.get('premiumAmount')?.setValue(product.basePremium);
    }
  }

  submit(): void {
    this.submitted = true;
    this.errorMessage = null;
    this.fieldErrors = {};
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.errorMessage = 'Please correct the highlighted fields before saving.';
      return;
    }

    const v = this.form.getRawValue();
    const payload: PolicyPayload = {
      policyNumber: String(v.policyNumber ?? '').trim(),
      customerId: Number(v.customerId),
      productId: Number(v.productId),
      startDate: String(v.startDate),
      endDate: String(v.endDate),
      premiumAmount: Number(v.premiumAmount),
      sumInsured: Number(v.sumInsured),
      policyStatus: v.policyStatus as PolicyStatus
    };

    this.saving = true;
    const request$ = this.isEdit
      ? this.policyService.update(this.policyId, payload)
      : this.policyService.create(payload);

    request$.subscribe({
      next: (policy: Policy) => {
        this.saving = false;
        this.router.navigate(['/policies', policy.policyId]);
      },
      error: (err: unknown) => {
        this.saving = false;
        const api = extractApiError(err);
        this.errorMessage = api.message;
        this.fieldErrors = api.fieldErrors ?? {};
        this.form.markAllAsTouched();
      }
    });
  }

  isInvalid(name: string): boolean {
    if (this.fieldErrors[name]) {
      return true;
    }
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || this.submitted);
  }

  errorFor(name: string): string | null {
    const backend = this.fieldErrors[name];
    if (backend) {
      return backend;
    }
    const control = this.form.get(name);
    if (!control || !control.errors) {
      return null;
    }
    if (!(control.touched || this.submitted)) {
      return null;
    }
    const e = control.errors;
    if (e['required']) {
      return 'This field is required.';
    }
    if (e['min']) {
      return `Value must be at least ${e['min'].min}.`;
    }
    if (e['max']) {
      return `Value must be at most ${e['max'].max}.`;
    }
    if (e['maxlength']) {
      return `Maximum ${e['maxlength'].requiredLength} characters allowed.`;
    }
    if (e['minlength']) {
      return `Minimum ${e['minlength'].requiredLength} characters required.`;
    }
    return 'Please enter a valid value.';
  }

  get dateRangeError(): boolean {
    const endTouched = this.form.get('endDate')?.touched === true;
    return !!this.form.errors?.['dateRange'] && (endTouched || this.submitted);
  }

  get sumInsuredError(): boolean {
    const sumTouched = this.form.get('sumInsured')?.touched === true;
    return !!this.form.errors?.['sumInsuredTooLow'] && (sumTouched || this.submitted);
  }

  label(value: string): string {
    return value.replace(/_/g, ' ');
  }

  private toDateInput(value: string | null | undefined): string {
    return value ? value.substring(0, 10) : '';
  }

  private today(): string {
    return new Date().toISOString().substring(0, 10);
  }

  private addYears(date: string, years: number): string {
    const d = new Date(`${date}T00:00:00`);
    d.setFullYear(d.getFullYear() + years);
    return d.toISOString().substring(0, 10);
  }
}
