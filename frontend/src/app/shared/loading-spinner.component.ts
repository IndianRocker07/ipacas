import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="loading-container d-flex flex-column align-items-center justify-content-center py-5" role="status" aria-live="polite">
      <div class="loading-pill">
        <span class="pastel-ring" aria-hidden="true"></span>
        <p class="loading-message mb-0">{{ message }}</p>
      </div>
    </div>
  `,
  styles: [
    `
      .loading-pill {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        gap: 0.85rem;
        padding: 1.5rem 2.25rem;
        border-radius: 24px;
        background: rgba(255, 255, 255, 0.72);
        backdrop-filter: blur(18px) saturate(160%);
        -webkit-backdrop-filter: blur(18px) saturate(160%);
        border: 1px solid rgba(255, 255, 255, 0.90);
        box-shadow: 0 14px 34px -16px rgba(29, 27, 75, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.95);
      }

      .pastel-ring {
        width: 2.35rem;
        height: 2.35rem;
        border-radius: 50%;
        border: 3px solid rgba(234, 226, 255, 0.95);
        border-top-color: var(--ipacas-accent);
        border-right-color: #2FB59E;
        animation: ipacas-spin 0.85s cubic-bezier(0.55, 0.25, 0.45, 0.75) infinite;
      }

      .loading-message {
        font-size: 0.84rem;
        font-weight: 600;
        color: var(--ipacas-text-secondary);
        letter-spacing: 0.01em;
      }

      @keyframes ipacas-spin {
        to {
          transform: rotate(360deg);
        }
      }
    `
  ]
})
export class LoadingSpinnerComponent {
  @Input() message = 'Loading data...';
}
