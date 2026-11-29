import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="state-panel">
      <div class="state-icon">!</div>
      <h3>{{ title }}</h3>
      <p>{{ message }}</p>
      <button type="button" (click)="retry.emit()">{{ retryLabel }}</button>
    </div>
  `,
  styles: [
    `
      .state-panel {
        display: grid;
        place-items: center;
        min-height: 220px;
        text-align: center;
        border: 1px solid rgba(248, 113, 113, 0.25);
        border-radius: 16px;
        background: rgba(15, 23, 42, 0.8);
        color: #dfe7f3;
        padding: 2rem;
      }

      .state-icon {
        display: grid;
        place-items: center;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: rgba(248, 113, 113, 0.12);
        color: #fca5a5;
        font-size: 1.4rem;
        font-weight: 700;
        margin-bottom: 1rem;
      }

      h3 {
        margin: 0 0 0.5rem;
        font-size: 1.1rem;
      }

      p {
        margin: 0 0 1rem;
        color: #cbd5e1;
      }

      button {
        background: #1d4ed8;
        color: white;
        border: 0;
        border-radius: 10px;
        padding: 0.7rem 1rem;
        font-weight: 600;
        cursor: pointer;
      }
    `,
  ],
})
export class ErrorStateComponent {
  @Input() title = 'DefectDojo is currently unavailable.';
  @Input() message = 'The dashboard cannot access the current security data.';
  @Input() retryLabel = 'Retry';
  @Output() retry = new EventEmitter<void>();
}
