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
            class="back-pill-btn flex-shrink-0"
            aria-label="Go back"
            title="Back"
          >
            <i class="bi bi-arrow-left"></i>
          </a>
        }
        <div>
          <h1 class="page-header-title mb-1">{{ title }}</h1>
          @if (subtitle) {
            <p class="page-header-subtitle mb-0">{{ subtitle }}</p>
          }
        </div>
      </div>

      <div class="page-header-actions d-flex flex-wrap align-items-center gap-2">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [
    `
      .page-header {
        padding: 0.15rem 0.1rem;
      }

      .back-pill-btn {
        width: 40px;
        height: 40px;
        border-radius: 14px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--ipacas-ink);
        background: rgba(255, 255, 255, 0.76);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid rgba(255, 255, 255, 0.92);
        box-shadow: 0 8px 20px -10px rgba(29, 27, 75, 0.16);
        text-decoration: none;
        margin-top: 0.15rem;
        transition: transform 0.16s ease, box-shadow 0.16s ease, color 0.16s ease, background-color 0.16s ease;
      }

      .back-pill-btn:hover {
        color: var(--ipacas-accent);
        background: rgba(255, 255, 255, 0.96);
        transform: translateY(-1px);
        box-shadow: 0 12px 24px -10px rgba(91, 75, 231, 0.28);
      }

      .page-header-title {
        font-size: clamp(1.35rem, 2vw, 1.65rem);
        font-weight: 800;
        letter-spacing: -0.025em;
        line-height: 1.2;
        color: var(--ipacas-ink);
      }

      .page-header-subtitle {
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--ipacas-text-secondary);
        line-height: 1.45;
      }
    `
  ]
})
export class PageHeaderComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() backRoute?: string | any[];
}
