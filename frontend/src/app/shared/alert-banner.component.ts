import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (message) {
      <div
        class="alert alert-dismissible fade show d-flex align-items-start gap-2 shadow-sm mb-3"
        [ngClass]="alertClass"
        role="alert"
      >
        <i class="bi mt-1 flex-shrink-0" [ngClass]="iconClass" aria-hidden="true"></i>
        <div class="flex-grow-1 small fw-medium">{{ message }}</div>
        <button
          type="button"
          class="btn-close"
          (click)="dismissed.emit()"
          aria-label="Dismiss alert"
        ></button>
      </div>
    }
  `,
  styles: [
    `
      .alert {
        border-radius: 0.5rem;
      }
    `
  ]
})
export class AlertBannerComponent {
  @Input() type: 'success' | 'danger' | 'warning' | 'info' = 'info';
  @Input() message: string | null = null;
  @Output() dismissed = new EventEmitter<void>();

  get alertClass(): string {
    return `alert-${this.type}`;
  }

  get iconClass(): string {
    switch (this.type) {
      case 'success':
        return 'bi-check-circle-fill';
      case 'danger':
        return 'bi-exclamation-octagon-fill';
      case 'warning':
        return 'bi-exclamation-triangle-fill';
      case 'info':
      default:
        return 'bi-info-circle-fill';
    }
  }
}
