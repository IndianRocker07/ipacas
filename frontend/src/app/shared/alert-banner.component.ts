import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (message) {
      <div
        class="pastel-alert fade show d-flex align-items-center gap-3 mb-3"
        [ngClass]="alertClass"
        role="alert"
      >
        <span class="alert-icon-pill flex-shrink-0" aria-hidden="true">
          <i class="bi" [ngClass]="iconClass"></i>
        </span>
        <div class="flex-grow-1 alert-message">{{ message }}</div>
        <button
          type="button"
          class="alert-dismiss-btn flex-shrink-0"
          (click)="dismissed.emit()"
          aria-label="Dismiss alert"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>
    }
  `,
  styles: [
    `
      .pastel-alert {
        padding: 0.85rem 1rem;
        border-radius: 18px;
        border: 1px solid transparent;
        backdrop-filter: blur(16px) saturate(160%);
        -webkit-backdrop-filter: blur(16px) saturate(160%);
        box-shadow: 0 10px 26px -14px rgba(29, 27, 75, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.85);
      }

      .alert-icon-pill {
        width: 32px;
        height: 32px;
        border-radius: 11px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.98rem;
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.85);
      }

      .alert-message {
        font-size: 0.86rem;
        font-weight: 600;
        line-height: 1.4;
      }

      .alert-dismiss-btn {
        width: 30px;
        height: 30px;
        border-radius: 10px;
        border: 0;
        background: rgba(255, 255, 255, 0.45);
        color: currentColor;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.78rem;
        cursor: pointer;
        opacity: 0.78;
        transition: opacity 0.15s ease, background-color 0.15s ease;
      }

      .alert-dismiss-btn:hover {
        opacity: 1;
        background: rgba(255, 255, 255, 0.82);
      }

      .alert-success {
        background: linear-gradient(135deg, rgba(212, 245, 235, 0.84) 0%, rgba(240, 252, 248, 0.78) 100%);
        border-color: var(--ipacas-mint-border);
        color: var(--ipacas-mint-ink);
      }

      .alert-danger {
        background: linear-gradient(135deg, rgba(255, 224, 214, 0.86) 0%, rgba(255, 244, 239, 0.80) 100%);
        border-color: var(--ipacas-coral-border);
        color: var(--ipacas-coral-ink);
      }

      .alert-warning {
        background: linear-gradient(135deg, rgba(255, 241, 202, 0.86) 0%, rgba(255, 250, 235, 0.80) 100%);
        border-color: var(--ipacas-butter-border);
        color: var(--ipacas-butter-ink);
      }

      .alert-info {
        background: linear-gradient(135deg, rgba(234, 226, 255, 0.84) 0%, rgba(247, 244, 255, 0.78) 100%);
        border-color: var(--ipacas-lavender-border);
        color: var(--ipacas-lavender-ink);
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
