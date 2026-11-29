import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-severity-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="severity-badge" [ngClass]="severityClass">{{ normalizedSeverity }}</span>
  `,
  styles: [
    `
      .severity-badge {
        display: inline-flex;
        align-items: center;
        min-height: 26px;
        border-radius: 999px;
        padding: 0.28rem 0.7rem;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      .severity-badge.critical { background: rgba(248, 113, 113, 0.12); color: #fca5a5; }
      .severity-badge.high { background: rgba(251, 146, 60, 0.12); color: #fdba74; }
      .severity-badge.medium { background: rgba(250, 204, 21, 0.12); color: #fde68a; }
      .severity-badge.low { background: rgba(96, 165, 250, 0.12); color: #93c5fd; }
      .severity-badge.info { background: rgba(203, 213, 225, 0.12); color: #e2e8f0; }
    `,
  ],
})
export class SeverityBadgeComponent {
  @Input() severity = 'Info';

  get normalizedSeverity(): string {
    return this.severity || 'Info';
  }

  get severityClass(): string {
    return (this.normalizedSeverity || 'Info').toLowerCase();
  }
}
