import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-metric-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="metric-card" [ngClass]="accentClass">
      <div class="metric-label">{{ title }}</div>
      <div class="metric-value">{{ value }}</div>
      <div class="metric-meta">{{ meta }}</div>
    </div>
  `,
  styles: [
    `
      .metric-card {
        background: rgba(15, 23, 42, 0.8);
        border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 16px;
        padding: 1.1rem 1.2rem;
        min-height: 120px;
      }

      .metric-label {
        color: #a5b4cf;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        font-size: 0.72rem;
        margin-bottom: 0.7rem;
      }

      .metric-value {
        font-size: clamp(1.8rem, 2vw, 2.6rem);
        font-weight: 700;
        line-height: 1;
        letter-spacing: -0.06em;
        margin-bottom: 0.5rem;
      }

      .metric-meta {
        color: #93a3bd;
        font-size: 0.8rem;
      }

      .metric-card.critical .metric-value { color: #f87171; }
      .metric-card.high .metric-value { color: #fb923c; }
      .metric-card.medium .metric-value { color: #facc15; }
      .metric-card.low .metric-value { color: #60a5fa; }
      .metric-card.info .metric-value { color: #cbd5e1; }
      .metric-card.default .metric-value { color: #e2e8f0; }
    `,
  ],
})
export class MetricCardComponent {
  @Input() title = 'Metric';
  @Input() value: string | number = 0;
  @Input() meta = 'Current';
  @Input() accent: 'critical' | 'high' | 'medium' | 'low' | 'info' | 'default' = 'default';

  get accentClass(): string {
    return this.accent;
  }
}
