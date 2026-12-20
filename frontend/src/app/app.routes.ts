import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
  },
  {
    path: 'customers',
    loadComponent: () =>
      import('./features/customers/customer-list.component').then((m) => m.CustomerListComponent)
  },
  {
    path: 'customers/new',
    loadComponent: () =>
      import('./features/customers/customer-form.component').then((m) => m.CustomerFormComponent)
  },
  {
    path: 'customers/:id',
    loadComponent: () =>
      import('./features/customers/customer-detail.component').then((m) => m.CustomerDetailComponent)
  },
  {
    path: 'customers/:id/edit',
    loadComponent: () =>
      import('./features/customers/customer-form.component').then((m) => m.CustomerFormComponent)
  },
  {
    path: 'products',
    loadComponent: () =>
      import('./features/products/product-list.component').then((m) => m.ProductListComponent)
  },
  {
    path: 'products/new',
    loadComponent: () =>
      import('./features/products/product-form.component').then((m) => m.ProductFormComponent)
  },
  {
    path: 'products/:id',
    loadComponent: () =>
      import('./features/products/product-detail.component').then((m) => m.ProductDetailComponent)
  },
  {
    path: 'products/:id/edit',
    loadComponent: () =>
      import('./features/products/product-form.component').then((m) => m.ProductFormComponent)
  },
  {
    path: 'policies',
    loadComponent: () =>
      import('./features/policies/policy-list.component').then((m) => m.PolicyListComponent)
  },
  {
    path: 'policies/new',
    loadComponent: () =>
      import('./features/policies/policy-form.component').then((m) => m.PolicyFormComponent)
  },
  {
    path: 'policies/:id',
    loadComponent: () =>
      import('./features/policies/policy-detail.component').then((m) => m.PolicyDetailComponent)
  },
  {
    path: 'policies/:id/edit',
    loadComponent: () =>
      import('./features/policies/policy-form.component').then((m) => m.PolicyFormComponent)
  },
  {
    path: 'claims',
    loadComponent: () =>
      import('./features/claims/claim-list.component').then((m) => m.ClaimListComponent)
  },
  {
    path: 'claims/new',
    loadComponent: () =>
      import('./features/claims/claim-form.component').then((m) => m.ClaimFormComponent)
  },
  {
    path: 'claims/:id',
    loadComponent: () =>
      import('./features/claims/claim-detail.component').then((m) => m.ClaimDetailComponent)
  },
  {
    path: 'claims/:id/edit',
    loadComponent: () =>
      import('./features/claims/claim-form.component').then((m) => m.ClaimFormComponent)
  },
  {
    path: 'documents',
    loadComponent: () =>
      import('./features/documents/document-list.component').then((m) => m.DocumentListComponent)
  },
  {
    path: 'documents/new',
    loadComponent: () =>
      import('./features/documents/document-form.component').then((m) => m.DocumentFormComponent)
  },
  {
    path: 'documents/:id/edit',
    loadComponent: () =>
      import('./features/documents/document-form.component').then((m) => m.DocumentFormComponent)
  },
  { path: '**', redirectTo: 'dashboard' }
];
