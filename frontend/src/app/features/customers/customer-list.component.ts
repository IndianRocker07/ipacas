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
      <a routerLink="/customers/new" class="btn btn-primary rounded-pill">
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

    <div class="bento-grid customers-grid">
      <section class="bento-card bento-lavender bento-span-4 bento-kpi customer-kpi">
        <div class="d-flex align-items-start justify-content-between gap-3">
          <div>
            <div class="bento-kpi-label">Total Customers</div>
            <div class="bento-kpi-value tabular-nums">{{ customers.length }}</div>
            <div class="bento-kpi-meta">Policyholder master records</div>
          </div>
          <span class="bento-icon-chip chip-lavender" aria-hidden="true">
            <i class="bi bi-people"></i>
          </span>
        </div>
      </section>

      <section class="bento-card bento-mint bento-span-4 bento-kpi customer-kpi">
        <div class="d-flex align-items-start justify-content-between gap-3">
          <div>
            <div class="bento-kpi-label">Showing / Filtered</div>
            <div class="bento-kpi-value tabular-nums">{{ customers.length }}</div>
            <div class="bento-kpi-meta">
              {{
                activeSearch
                  ? 'Filtered by "' + activeSearch + '"'
                  : 'No active search filter'
              }}
            </div>
          </div>
          <span class="bento-icon-chip chip-mint" aria-hidden="true">
            <i class="bi bi-funnel"></i>
          </span>
        </div>
      </section>

      <section class="bento-card bento-coral bento-span-4 bento-kpi customer-kpi">
        <div class="d-flex align-items-start justify-content-between gap-3">
          <div>
            <div class="bento-kpi-label">Quick Action</div>
            <div class="bento-kpi-meta mb-2">Register a new policyholder record</div>
            <a routerLink="/customers/new" class="btn btn-sm btn-primary rounded-pill">
              <i class="bi bi-person-plus me-1"></i> New Customer
            </a>
          </div>
          <span class="bento-icon-chip chip-coral" aria-hidden="true">
            <i class="bi bi-person-plus"></i>
          </span>
        </div>
      </section>

      <div class="bento-card bento-filter-bar bento-span-12">
        <form class="row g-2 align-items-center" (ngSubmit)="onSearch()">
          <div class="col-12 col-lg-6">
            <label for="customerSearch" class="visually-hidden">Search customers</label>
            <div class="search-shell">
              <i class="bi bi-search search-icon" aria-hidden="true"></i>
              <input
                id="customerSearch"
                type="text"
                class="search-pill"
                placeholder="Search by code, name, email, or phone..."
                [(ngModel)]="searchTerm"
                name="searchTerm"
              />
            </div>
          </div>
          <div class="col-auto">
            <button type="submit" class="btn btn-primary rounded-pill">
              <i class="bi bi-search me-1"></i> Search
            </button>
          </div>
          <div class="col-auto" *ngIf="searchTerm || activeSearch">
            <button type="button" class="btn btn-outline-secondary rounded-pill" (click)="clearSearch()">
              <i class="bi bi-x-circle me-1"></i> Clear
            </button>
          </div>
          <div class="col ms-lg-auto text-lg-end text-muted small" *ngIf="!loading">
            Showing
            <span class="fw-semibold tabular-nums">{{ customers.length }}</span>
            customer{{ customers.length === 1 ? '' : 's' }}
          </div>
        </form>
      </div>

      <app-loading-spinner
        class="bento-span-12"
        *ngIf="loading"
        message="Loading customers..."
      ></app-loading-spinner>

      <div class="bento-card bento-table-card bento-span-12" *ngIf="!loading">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead>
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
                <td>
                  <span class="code-pill code-identifier">{{ customer.customerCode }}</span>
                </td>
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <span class="avatar-circle avatar-sm" aria-hidden="true">
                      {{ getInitials(customer.fullName) }}
                    </span>
                    <a
                      [routerLink]="['/customers', customer.customerId]"
                      class="customer-name"
                    >
                      {{ customer.fullName }}
                    </a>
                  </div>
                </td>
                <td class="tabular-nums">{{ customer.dateOfBirth | date: 'mediumDate' }}</td>
                <td class="tabular-nums">{{ customer.phone }}</td>
                <td>{{ customer.email }}</td>
                <td class="text-center">
                  <span
                    class="bento-pill-tag tabular-nums"
                    [ngClass]="
                      (customer.policyCount ?? 0) > 0 ? 'pill-active' : 'pill-muted'
                    "
                  >
                    {{ customer.policyCount ?? 0 }}
                  </span>
                </td>
                <td class="text-end">
                  <div class="d-inline-flex flex-wrap justify-content-end gap-1">
                    <a
                      [routerLink]="['/customers', customer.customerId]"
                      class="action-pill pill-view"
                      title="View details"
                    >
                      <i class="bi bi-eye"></i> View
                    </a>
                    <a
                      [routerLink]="['/customers', customer.customerId, 'edit']"
                      class="action-pill pill-edit"
                      title="Edit customer"
                    >
                      <i class="bi bi-pencil"></i> Edit
                    </a>
                    <button
                      type="button"
                      class="action-pill pill-delete"
                      title="Delete customer"
                      (click)="promptDelete(customer)"
                    >
                      <i class="bi bi-trash"></i> Delete
                    </button>
                  </div>
                </td>
              </tr>
              <tr *ngIf="customers.length === 0">
                <td colspan="7">
                  <div class="empty-state">
                    <i class="bi bi-people"></i>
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
                      class="btn btn-sm btn-primary rounded-pill"
                    >
                      Add First Customer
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
  styles: [
    `
      :host { display: block; }
      .customer-kpi { min-height: 128px; }
      .avatar-circle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        width: 2.5rem;
        height: 2.5rem;
        border-radius: 50%;
        font-weight: 700;
        font-size: 0.85rem;
        letter-spacing: 0.02em;
        color: #4c3a8a;
        background: linear-gradient(135deg, #e6defc 0%, #f7d9e8 100%);
        border: 1px solid rgba(255, 255, 255, 0.75);
        box-shadow: 0 4px 10px rgba(124, 92, 255, 0.16);
      }
      .avatar-sm { width: 2.1rem; height: 2.1rem; font-size: 0.75rem; }
      .customer-name { font-weight: 600; color: #2b2350; text-decoration: none; }
      .customer-name:hover { color: #6d4bc4; text-decoration: underline; }
      .code-pill {
        display: inline-block;
        padding: 0.2rem 0.6rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid rgba(146, 128, 224, 0.3);
        color: #4b3a86;
        white-space: nowrap;
      }
      .pill-active { background: rgba(190, 242, 219, 0.78); color: #16624a; }
      .pill-muted { background: rgba(226, 232, 240, 0.7); color: #64748b; }
      .search-shell {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.35rem 0.9rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.78);
        border: 1px solid rgba(160, 174, 208, 0.45);
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .search-shell:focus-within {
        border-color: #8b7cf6;
        box-shadow: 0 0 0 0.2rem rgba(139, 124, 246, 0.18);
      }
      .search-icon { color: #8b93b5; font-size: 0.9rem; }
      .search-pill {
        flex: 1 1 auto;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        font-size: 0.875rem;
        color: #2b2350;
        padding: 0.25rem 0;
      }
      .search-pill::placeholder { color: #98a2c0; }
      .action-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        padding: 0.28rem 0.7rem;
        border-radius: 999px;
        font-size: 0.78rem;
        font-weight: 600;
        line-height: 1.3;
        text-decoration: none;
        cursor: pointer;
        border: 1px solid transparent;
        background: rgba(255, 255, 255, 0.75);
        transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
      }
      .action-pill:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 10px rgba(76, 58, 138, 0.14);
      }
      .pill-view { color: #3f4a7a; border-color: rgba(148, 160, 200, 0.45); }
      .pill-edit { color: #6d4bc4; border-color: rgba(167, 139, 250, 0.5); }
      .pill-delete { color: #c04a6b; border-color: rgba(244, 167, 190, 0.65); }
      .pill-delete:hover { background: rgba(255, 228, 236, 0.9); }
    `,
  ],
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

  getInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return '?';
    }
    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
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
