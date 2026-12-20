import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge rounded-pill status-pill" [ngClass]="badgeClass">
      <span class="status-indicator" aria-hidden="true"></span>
      {{ formattedLabel }}
    </span>
  `,
  styles: [
    `
      .status-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        padding: 0.35em 0.7em;
        font-size: 0.75rem;
        font-weight: 600;
        letter-spacing: 0.025em;
        line-height: 1.1;
        white-space: nowrap;
      }

      .status-indicator {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background-color: currentColor;
        opacity: 0.85;
      }
    `
  ]
})
export class StatusBadgeComponent {
  @Input() status = '';

  get formattedLabel(): string {
    if (!this.status) {
      return 'Unknown';
    }
    return this.status
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  get badgeClass(): string {
    const normalized = (this.status || '').trim().toUpperCase();
    switch (normalized) {
      case 'ACTIVE':
      case 'APPROVED':
      case 'VERIFIED':
        return 'badge-soft-success';
      case 'RENEWED':
      case 'SUBMITTED':
        return 'badge-soft-primary';
      case 'UNDER_REVIEW':
      case 'RECEIVED':
        return 'badge-soft-info';
      case 'PENDING_DOCUMENTS':
      case 'PENDING':
      case 'EXPIRING_SOON':
        return 'badge-soft-warning';
      case 'CANCELLED':
      case 'REJECTED':
      case 'INACTIVE':
        return 'badge-soft-danger';
      case 'DRAFT':
      case 'EXPIRED':
      case 'CLOSED':
      default:
        return 'badge-soft-secondary';
    }
  }
}
