import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="loading-container d-flex flex-column align-items-center justify-content-center py-5" role="status" aria-live="polite">
      <div class="spinner-border text-primary mb-3" style="width: 2.25rem; height: 2.25rem;" aria-hidden="true"></div>
      <p class="text-muted small fw-medium mb-0">{{ message }}</p>
    </div>
  `
})
export class LoadingSpinnerComponent {
  @Input() message = 'Loading data...';
}
