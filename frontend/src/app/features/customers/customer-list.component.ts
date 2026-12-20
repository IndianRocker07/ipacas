import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Customer } from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { CustomerService } from '../../services/customer.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    ConfirmDialogComponent,
  ],
  template: `
    <app-page-header
      title="Customers"
      subtitle="Manage policyholder profiles, contact details, and associated policies."
    >
      <a routerLink="/customers/new" class="btn btn-primary">
        <i class="bi bi-person-plus me-1"></i> New Customer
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
        <form class="row g-2 align-items-center" (ngSubmit)="onSearch()">
          <div class="col-md-6 col-lg-5">
            <label for="customerSearch" class="visually-hidden">Search customers</label>
            <div class="input-group">
              <span class="input-group-text bg-white">
                <i class="bi bi-search text-muted"></i>
              </span>
              <input
                id="customerSearch"
                type="text"
                class="form-control border-start-0"
                placeholder="Search by code, name, email, or phone..."
                [(ngModel)]="searchTerm"
                name="searchTerm"
              />
            </div>
          </div>
          <div class="col-auto">
            <button type="submit" class="btn btn-primary">Search</button>
          </div>
          <div class="col-auto" *ngIf="searchTerm || activeSearch">
            <button type="button" class="btn btn-outline-secondary" (click)="clearSearch()">
              Clear
            </button>
          </div>
          <div class="col ms-auto text-md-end text-muted small" *ngIf="!loading">
            Showing {{ customers.length }} customer{{ customers.length === 1 ? '' : 's' }}
          </div>
        </form>
      </div>
    </div>

    <app-loading-spinner
      *ngIf="loading"
      message="Loading customers..."
    ></app-loading-spinner>

    <div class="card border-0 shadow-sm" *ngIf="!loading">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Code</th>
              <th>Full Name</th>
              <th>Date of Birth</th>
              <th>Phone</th>
              <th>Email</th>
              <th class="text-center">Policies</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let customer of customers">
              <td class="fw-semibold font-monospace small">{{ customer.customerCode }}</td>
              <td>
                <a
                  [routerLink]="['/customers', customer.customerId]"
                  class="text-decoration-none fw-medium"
                >
                  {{ customer.fullName }}
                </a>
              </td>
              <td>{{ customer.dateOfBirth | date: 'mediumDate' }}</td>
              <td>{{ customer.phone }}</td>
              <td>{{ customer.email }}</td>
              <td class="text-center">
                <span
                  class="badge rounded-pill"
                  [ngClass]="
                    (customer.policyCount ?? 0) > 0
                      ? 'bg-primary-subtle text-primary-emphasis'
                      : 'bg-secondary-subtle text-secondary-emphasis'
                  "
                >
                  {{ customer.policyCount ?? 0 }}
                </span>
              </td>
              <td class="text-end">
                <div class="btn-group btn-group-sm" role="group" aria-label="Customer actions">
                  <a
                    [routerLink]="['/customers', customer.customerId]"
                    class="btn btn-outline-secondary"
                    title="View details"
                  >
                    <i class="bi bi-eye"></i> View
                  </a>
                  <a
                    [routerLink]="['/customers', customer.customerId, 'edit']"
                    class="btn btn-outline-primary"
                    title="Edit customer"
                  >
                    <i class="bi bi-pencil"></i> Edit
                  </a>
                  <button
                    type="button"
                    class="btn btn-outline-danger"
                    title="Delete customer"
                    (click)="promptDelete(customer)"
                  >
                    <i class="bi bi-trash"></i> Delete
                  </button>
                </div>
              </td>
            </tr>
            <tr *ngIf="customers.length === 0">
              <td colspan="7" class="text-center py-5 text-muted">
                <i class="bi bi-people fs-1 d-block mb-2 opacity-50"></i>
                <p class="mb-2">
                  {{
                    activeSearch
                      ? 'No customers match your search criteria.'
                      : 'No customers have been registered yet.'
                  }}
                </p>
                <a
                  *ngIf="!activeSearch"
                  routerLink="/customers/new"
                  class="btn btn-sm btn-primary"
                >
                  Add First Customer
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-confirm-dialog
      [visible]="!!customerToDelete"
      title="Delete Customer"
      [message]="deleteConfirmMessage"
      confirmLabel="Delete"
      confirmVariant="danger"
      [loading]="deleting"
      (confirmed)="confirmDelete()"
      (cancelled)="cancelDelete()"
    ></app-confirm-dialog>
  `,
})
export class CustomerListComponent implements OnInit {
  private readonly customerService = inject(CustomerService);

  customers: Customer[] = [];
  searchTerm = '';
  activeSearch = '';
  loading = false;
  errorMessage = '';
  successMessage = '';

  customerToDelete: Customer | null = null;
  deleting = false;

  get deleteConfirmMessage(): string {
    if (!this.customerToDelete) {
      return '';
    }
    const c = this.customerToDelete;
    const count = c.policyCount ?? 0;
    const policyNote =
      count > 0
        ? ` Note: this customer currently has ${count} associated ${count === 1 ? 'policy' : 'policies'}, so deletion may be rejected.`
        : '';
    return `Are you sure you want to delete customer "${c.fullName}" (${c.customerCode})?${policyNote}`;
  }

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading = true;
    this.errorMessage = '';
    const query = this.activeSearch.trim() || undefined;
    this.customerService.getAll(query).subscribe({
      next: (data: Customer[]) => {
        this.customers = data;
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      },
    });
  }

  onSearch(): void {
    this.activeSearch = this.searchTerm.trim();
    this.loadCustomers();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.activeSearch = '';
    this.loadCustomers();
  }

  promptDelete(customer: Customer): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.customerToDelete = customer;
  }

  cancelDelete(): void {
    if (!this.deleting) {
      this.customerToDelete = null;
    }
  }

  confirmDelete(): void {
    if (!this.customerToDelete) {
      return;
    }
    const target = this.customerToDelete;
    this.deleting = true;
    this.customerService.delete(target.customerId).subscribe({
      next: () => {
        this.deleting = false;
        this.customerToDelete = null;
        this.successMessage = `Customer "${target.fullName}" (${target.customerCode}) was deleted.`;
        this.loadCustomers();
      },
      error: (err: unknown) => {
        this.deleting = false;
        this.customerToDelete = null;
        const apiError = extractApiError(err);
        const status = (err as { status?: number } | null)?.status;
        if (status === 409) {
          this.errorMessage =
            apiError.message ||
            `Cannot delete "${target.fullName}" because one or more policies are linked to this customer.`;
        } else {
          this.errorMessage = apiError.message;
        }
      },
    });
  }
}
