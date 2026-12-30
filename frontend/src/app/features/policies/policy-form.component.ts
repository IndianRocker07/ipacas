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
      <div class="bento-grid">
        <div class="bento-span-8">
          <div class="bento-card form-card">
            <section class="form-section">
              <div class="d-flex align-items-center gap-2 mb-3">
                <span class="bento-icon-chip chip-indigo"><i class="bi bi-file-earmark-text"></i></span>
                <div>
                  <h2 class="bento-section-title mb-0">Identifiers &amp; Parties</h2>
                  <div class="small text-muted">Assign policy number, policyholder, and insurance product.</div>
                </div>
              </div>
              <div class="row g-3">
                <div class="col-md-12">
                  <label class="form-label" for="policyNumber">Policy number <span class="text-danger">*</span></label>
                  <input
                    id="policyNumber"
                    type="text"
                    class="form-control glass-input code-identifier"
                    formControlName="policyNumber"
                    placeholder="e.g. POL-2026-0001"
                    [class.is-invalid]="isInvalid('policyNumber')" />
                  <div class="invalid-feedback" *ngIf="errorFor('policyNumber') as msg">{{ msg }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="customerId">Customer <span class="text-danger">*</span></label>
                  <select
                    id="customerId"
                    class="form-select glass-input"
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
                    class="form-select glass-input"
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
            </section>

            <section class="form-section">
              <div class="d-flex align-items-center gap-2 mb-3">
                <span class="bento-icon-chip chip-lavender"><i class="bi bi-calendar-range"></i></span>
                <div>
                  <h2 class="bento-section-title mb-0">Coverage Period</h2>
                  <div class="small text-muted">Define the active start and expiry window for this policy.</div>
                </div>
              </div>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label" for="startDate">Start date <span class="text-danger">*</span></label>
                  <input
                    id="startDate"
                    type="date"
                    class="form-control glass-input tabular-nums"
                    formControlName="startDate"
                    [class.is-invalid]="isInvalid('startDate')" />
                  <div class="invalid-feedback" *ngIf="errorFor('startDate') as msg">{{ msg }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="endDate">End date <span class="text-danger">*</span></label>
                  <input
                    id="endDate"
                    type="date"
                    class="form-control glass-input tabular-nums"
                    formControlName="endDate"
                    [class.is-invalid]="isInvalid('endDate') || dateRangeError" />
                  <div class="invalid-feedback" *ngIf="errorFor('endDate') as msg">{{ msg }}</div>
                  <div class="invalid-feedback d-block" *ngIf="dateRangeError">End date must be strictly after the start date.</div>
                </div>
              </div>
            </section>

            <section class="form-section">
              <div class="d-flex align-items-center gap-2 mb-3">
                <span class="bento-icon-chip chip-mint"><i class="bi bi-cash-coin"></i></span>
                <div>
                  <h2 class="bento-section-title mb-0">Financials &amp; Status</h2>
                  <div class="small text-muted">Configure premium, coverage limit, and lifecycle status.</div>
                </div>
              </div>
              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label" for="premiumAmount">Premium amount <span class="text-danger">*</span></label>
                  <div class="input-group has-validation glass-input-group">
                    <span class="input-group-text">₹</span>
                    <input
                      id="premiumAmount"
                      type="number"
                      class="form-control tabular-nums"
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
                <div class="col-md-4">
                  <label class="form-label" for="sumInsured">Sum insured <span class="text-danger">*</span></label>
                  <div class="input-group has-validation glass-input-group">
                    <span class="input-group-text">₹</span>
                    <input
                      id="sumInsured"
                      type="number"
                      class="form-control tabular-nums"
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
                <div class="col-md-4">
                  <label class="form-label" for="policyStatus">Policy status <span class="text-danger">*</span></label>
                  <select
                    id="policyStatus"
                    class="form-select glass-input"
                    formControlName="policyStatus"
                    [class.is-invalid]="isInvalid('policyStatus')">
                    <option *ngFor="let s of statuses" [ngValue]="s">{{ label(s) }}</option>
                  </select>
                  <div class="invalid-feedback" *ngIf="errorFor('policyStatus') as msg">{{ msg }}</div>
                </div>
              </div>
            </section>

            <div class="d-flex flex-wrap justify-content-end gap-2 pt-3 border-top border-dark-subtle">
              <a class="btn btn-outline-secondary rounded-pill px-4" routerLink="/policies">Cancel</a>
              <button class="btn btn-primary rounded-pill px-4" type="submit" [disabled]="saving">
                <span class="spinner-border spinner-border-sm" *ngIf="saving"></span>
                <i class="bi bi-check2-circle" *ngIf="!saving"></i>
                {{ saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create policy' }}
              </button>
            </div>
          </div>
        </div>

        <div class="bento-span-4">
          <div class="bento-card bento-coral rules-card h-100">
            <div class="d-flex align-items-center gap-2 mb-3">
              <span class="bento-icon-chip chip-coral"><i class="bi bi-lightbulb"></i></span>
              <h2 class="bento-section-title mb-0">Rules &amp; Live Summary</h2>
            </div>

            <div class="summary-box mb-3">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="detail-label mb-0">Live Summary</span>
                <span class="bento-pill-tag">{{ label(form.get('policyStatus')?.value || 'DRAFT') }}</span>
              </div>
              <div class="code-identifier fw-semibold text-dark mb-2">
                {{ form.get('policyNumber')?.value || 'Policy number pending' }}
              </div>
              <div class="summary-row">
                <span class="text-muted">Customer</span>
                <span class="fw-medium text-end">{{ selectedCustomer ? selectedCustomer.fullName : '—' }}</span>
              </div>
              <div class="summary-row">
                <span class="text-muted">Product</span>
                <span class="fw-medium text-end">{{ selectedProduct ? selectedProduct.productName : '—' }}</span>
              </div>
              <div class="summary-row">
                <span class="text-muted">Window</span>
                <span class="fw-medium tabular-nums text-end">
                  <ng-container *ngIf="coverageDays !== null; else noWindow">
                    {{ form.get('startDate')?.value }} → {{ form.get('endDate')?.value }}
                    <span class="d-block small text-muted">{{ coverageDays }} days</span>
                  </ng-container>
                  <ng-template #noWindow>—</ng-template>
                </span>
              </div>
              <div class="summary-row">
                <span class="text-muted">Premium</span>
                <span class="fw-semibold tabular-nums">
                  {{ form.get('premiumAmount')?.value != null ? (form.get('premiumAmount')?.value | currency: 'INR' : 'symbol' : '1.2-2') : '—' }}
                </span>
              </div>
              <div class="summary-row">
                <span class="text-muted">Sum Insured</span>
                <span class="fw-bold tabular-nums text-dark">
                  {{ form.get('sumInsured')?.value != null ? (form.get('sumInsured')?.value | currency: 'INR' : 'symbol' : '1.2-2') : '—' }}
                </span>
              </div>
            </div>

            <div class="detail-label mb-2">Validation Checklist</div>
            <ul class="rule-list list-unstyled mb-0 small">
              <li>
                <i class="bi" [class.bi-check-circle-fill]="hasValidDates" [class.text-success]="hasValidDates" [class.bi-circle]="!hasValidDates" [class.text-muted]="!hasValidDates"></i>
                <span>End date must be strictly after the start date.</span>
              </li>
              <li>
                <i class="bi" [class.bi-check-circle-fill]="hasValidAmounts" [class.text-success]="hasValidAmounts" [class.bi-circle]="!hasValidAmounts" [class.text-muted]="!hasValidAmounts"></i>
                <span>Premium ≥ 0.01 and sum insured must be greater than or equal to premium.</span>
              </li>
              <li>
                <i class="bi" [class.bi-check-circle-fill]="!!selectedProduct" [class.text-success]="!!selectedProduct" [class.bi-circle]="!selectedProduct" [class.text-muted]="!selectedProduct"></i>
                <span>Active product selection{{ isEdit ? ' (all products shown while editing)' : ' required for new policies' }}.</span>
              </li>
              <li>
                <i class="bi bi-info-circle-fill text-secondary"></i>
                <span>Policies with registered claims cannot be deleted — cancel them instead.</span>
              </li>
            </ul>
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
      .form-card,
      .rules-card {
        padding: 1.5rem;
      }
      .form-section {
        padding-bottom: 1.25rem;
        margin-bottom: 1.25rem;
        border-bottom: 1px solid rgba(15, 23, 42, 0.07);
      }
      .form-section:last-of-type {
        border-bottom: 0;
        margin-bottom: 0.5rem;
      }
      .glass-input,
      .glass-input-group .input-group-text,
      .glass-input-group .form-control {
        background: rgba(255, 255, 255, 0.78);
        border-color: rgba(15, 23, 42, 0.12);
        border-radius: 0.625rem;
      }
      .glass-input-group .input-group-text {
        border-radius: 0.625rem 0 0 0.625rem;
        border-right: 0;
        font-weight: 600;
        color: #475569;
      }
      .glass-input-group .form-control {
        border-radius: 0 0.625rem 0.625rem 0;
      }
      .summary-box {
        background: rgba(255, 255, 255, 0.62);
        border: 1px solid rgba(15, 23, 42, 0.07);
        border-radius: 0.875rem;
        padding: 1rem;
      }
      .summary-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 0.75rem;
        font-size: 0.84rem;
        padding: 0.32rem 0;
        border-top: 1px dashed rgba(15, 23, 42, 0.08);
      }
      .rule-list li {
        display: flex;
        align-items: flex-start;
        gap: 0.5rem;
        margin-bottom: 0.6rem;
        color: #334155;
      }
      .rule-list li:last-child {
        margin-bottom: 0;
      }
      .rule-list i {
        margin-top: 0.15rem;
        flex-shrink: 0;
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

  get selectedCustomer(): Customer | undefined {
    const id = Number(this.form.get('customerId')?.value);
    return id ? this.customers.find((c) => c.customerId === id) : undefined;
  }

  get selectedProduct(): InsuranceProduct | undefined {
    const id = Number(this.form.get('productId')?.value);
    return id ? this.products.find((p) => p.productId === id) : undefined;
  }

  get coverageDays(): number | null {
    const startRaw = this.form.get('startDate')?.value as string | null;
    const endRaw = this.form.get('endDate')?.value as string | null;
    if (!startRaw || !endRaw || endRaw <= startRaw) {
      return null;
    }
    const start = new Date(`${startRaw}T00:00:00`).getTime();
    const end = new Date(`${endRaw}T00:00:00`).getTime();
    return Number.isFinite(start) && Number.isFinite(end) ? Math.round((end - start) / 86400000) : null;
  }

  get hasValidDates(): boolean {
    const startRaw = this.form.get('startDate')?.value as string | null;
    const endRaw = this.form.get('endDate')?.value as string | null;
    return !!startRaw && !!endRaw && !this.form.errors?.['dateRange'];
  }

  get hasValidAmounts(): boolean {
    const premium = Number(this.form.get('premiumAmount')?.value);
    const sum = Number(this.form.get('sumInsured')?.value);
    return (
      Number.isFinite(premium) &&
      premium >= 0.01 &&
      Number.isFinite(sum) &&
      sum >= 0.01 &&
      !this.form.errors?.['sumInsuredTooLow']
    );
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
