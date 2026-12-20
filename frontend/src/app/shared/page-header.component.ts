import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-header d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
      <div class="d-flex align-items-start gap-3">
        @if (backRoute) {
          <a
            [routerLink]="backRoute"
            class="btn btn-outline-secondary btn-sm mt-1 flex-shrink-0"
            aria-label="Go back"
            title="Back"
          >
            <i class="bi bi-arrow-left"></i>
          </a>
        }
        <div>
          <h1 class="h4 fw-bold text-dark mb-1">{{ title }}</h1>
          @if (subtitle) {
            <p class="text-muted small mb-0">{{ subtitle }}</p>
          }
        </div>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class PageHeaderComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() backRoute?: string | any[];
}
