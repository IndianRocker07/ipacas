import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (visible) {
      <div class="modal-backdrop fade show" (click)="onBackdropClick()"></div>
      <div
        class="modal fade show d-block"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'confirm-dialog-title'"
        (click)="onBackdropClick()"
      >
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content glass-modal">
            <div class="modal-header glass-modal-header">
              <div class="d-flex align-items-center gap-3">
                <span class="bento-icon-chip modal-variant-chip" [ngClass]="chipClass" aria-hidden="true">
                  <i class="bi" [ngClass]="iconClass"></i>
                </span>
                <h5 class="modal-title mb-0" id="confirm-dialog-title">
                  {{ title }}
                </h5>
              </div>
              <button
                type="button"
                class="modal-close-btn"
                [disabled]="loading"
                (click)="onCancel()"
                aria-label="Close"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
            <div class="modal-body glass-modal-body">
              <p class="mb-0 modal-message">{{ message }}</p>
            </div>
            <div class="modal-footer glass-modal-footer">
              <button
                type="button"
                class="btn btn-outline-secondary"
                [disabled]="loading"
                (click)="onCancel()"
              >
                Cancel
              </button>
              <button
                type="button"
                class="btn"
                [ngClass]="confirmButtonClass"
                [disabled]="loading"
                (click)="onConfirm()"
              >
                @if (loading) {
                  <span
                    class="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  ></span>
                }
                <span>{{ confirmLabel }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .modal-backdrop {
        background-color: rgba(29, 27, 75, 0.32);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
      }

      .glass-modal {
        border-radius: 26px;
        background: rgba(255, 255, 255, 0.90);
        backdrop-filter: blur(24px) saturate(170%);
        -webkit-backdrop-filter: blur(24px) saturate(170%);
        border: 1px solid rgba(255, 255, 255, 0.95);
        box-shadow:
          0 28px 60px -18px rgba(29, 27, 75, 0.28),
          inset 0 1px 0 rgba(255, 255, 255, 0.98);
        overflow: hidden;
      }

      .glass-modal-header {
        padding: 1.25rem 1.4rem 1rem;
        border-bottom: 1px solid rgba(29, 27, 75, 0.07);
        background: transparent;
      }

      .modal-variant-chip {
        width: 40px;
        height: 40px;
        border-radius: 14px;
        font-size: 1.1rem;
      }

      .modal-title {
        font-size: 1.02rem;
        font-weight: 800;
        color: var(--ipacas-ink);
        letter-spacing: -0.015em;
      }

      .modal-close-btn {
        width: 34px;
        height: 34px;
        border-radius: 12px;
        border: 1px solid rgba(29, 27, 75, 0.08);
        background: rgba(250, 247, 242, 0.85);
        color: var(--ipacas-text-secondary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.82rem;
        cursor: pointer;
        transition: background-color 0.15s ease, color 0.15s ease;
      }

      .modal-close-btn:hover:not(:disabled) {
        background: #FFFFFF;
        color: var(--ipacas-ink);
      }

      .glass-modal-body {
        padding: 1.2rem 1.4rem;
      }

      .modal-message {
        font-size: 0.92rem;
        line-height: 1.6;
        color: var(--ipacas-text-secondary);
      }

      .glass-modal-footer {
        padding: 0.95rem 1.4rem 1.25rem;
        background: rgba(250, 247, 242, 0.64);
        border-top: 1px solid rgba(29, 27, 75, 0.07);
        gap: 0.5rem;
      }
    `
  ]
})
export class ConfirmDialogComponent {
  @Input() visible = false;
  @Input() title = 'Confirm Action';
  @Input() message = '';
  @Input() confirmLabel = 'Confirm';
  @Input() confirmVariant: 'danger' | 'primary' | 'warning' = 'danger';
  @Input() loading = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  get confirmButtonClass(): string {
    switch (this.confirmVariant) {
      case 'primary':
        return 'btn-primary';
      case 'warning':
        return 'btn-warning';
      case 'danger':
      default:
        return 'btn-danger';
    }
  }

  get chipClass(): string {
    switch (this.confirmVariant) {
      case 'primary':
        return 'chip-indigo';
      case 'warning':
        return 'chip-butter';
      case 'danger':
      default:
        return 'chip-coral';
    }
  }

  get iconClass(): string {
    switch (this.confirmVariant) {
      case 'primary':
        return 'bi-question-circle-fill';
      case 'warning':
        return 'bi-exclamation-triangle-fill';
      case 'danger':
      default:
        return 'bi-exclamation-octagon-fill';
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.visible && !this.loading) {
      this.onCancel();
    }
  }

  onBackdropClick(): void {
    if (!this.loading) {
      this.onCancel();
    }
  }

  onConfirm(): void {
    if (!this.loading) {
      this.confirmed.emit();
    }
  }

  onCancel(): void {
    if (!this.loading) {
      this.cancelled.emit();
    }
  }
}
