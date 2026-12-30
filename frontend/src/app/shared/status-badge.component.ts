import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge rounded-pill status-pill" [ngClass]="badgeClass">
      <span class="status-indicator" aria-hidden="true"></span>
      <span>{{ formattedLabel }}</span>
    </span>
  `,
  styles: [
    `
      .status-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.36rem 0.72rem;
        font-size: 0.74rem;
        font-weight: 700;
        letter-spacing: 0.02em;
        line-height: 1.1;
        white-space: nowrap;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
      }

      .status-indicator {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background-color: currentColor;
        box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 18%, transparent);
        flex-shrink: 0;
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
