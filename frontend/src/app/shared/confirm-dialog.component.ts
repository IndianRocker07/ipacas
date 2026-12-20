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
          <div class="modal-content border-0 shadow-lg">
            <div class="modal-header border-bottom">
              <h5 class="modal-title d-flex align-items-center gap-2 fs-6 fw-semibold" id="confirm-dialog-title">
                <i class="bi" [ngClass]="iconClass" aria-hidden="true"></i>
                <span>{{ title }}</span>
              </h5>
              <button
                type="button"
                class="btn-close"
                [disabled]="loading"
                (click)="onCancel()"
                aria-label="Close"
              ></button>
            </div>
            <div class="modal-body py-3">
              <p class="mb-0 text-secondary">{{ message }}</p>
            </div>
            <div class="modal-footer bg-light border-top">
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
        background-color: rgba(15, 23, 42, 0.55);
      }

      .modal-content {
        border-radius: 0.75rem;
        overflow: hidden;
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

  get iconClass(): string {
    switch (this.confirmVariant) {
      case 'primary':
        return 'bi-question-circle-fill text-primary';
      case 'warning':
        return 'bi-exclamation-triangle-fill text-warning';
      case 'danger':
      default:
        return 'bi-exclamation-octagon-fill text-danger';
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
