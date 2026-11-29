import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-health-status',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-pill" [ngClass]="statusClass">{{ statusText }}</span>
  `,
  styles: [
    `
      .status-pill {
        display: inline-flex;
        align-items: center;
        padding: 0.3rem 0.7rem;
        border-radius: 999px;
        border: 1px solid rgba(148, 163, 184, 0.2);
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      .status-pill.online, .status-pill.operational { background: rgba(34, 197, 94, 0.12); color: #86efac; border-color: rgba(34, 197, 94, 0.2); }
      .status-pill.degraded { background: rgba(251, 146, 60, 0.12); color: #fdba74; border-color: rgba(251, 146, 60, 0.2); }
      .status-pill.offline { background: rgba(248, 113, 113, 0.12); color: #fca5a5; border-color: rgba(248, 113, 113, 0.2); }
      .status-pill.unknown { background: rgba(148, 163, 184, 0.12); color: #cbd5e1; border-color: rgba(148, 163, 184, 0.2); }
    `,
  ],
})
export class HealthStatusComponent {
  @Input() status: 'online' | 'degraded' | 'offline' | 'unknown' | 'Operational' | 'Degraded' | 'Offline' | 'Unknown' | string = 'unknown';

  get statusClass(): string {
    const normalized = String(this.status || 'unknown').toLowerCase();
    if (normalized.includes('operational') || normalized === 'online') return 'online';
    if (normalized.includes('degraded')) return 'degraded';
    if (normalized.includes('offline')) return 'offline';
    return 'unknown';
  }

  get statusText(): string {
    const value = String(this.status || 'Unknown');
    if (value.toLowerCase() === 'online' || value.toLowerCase() === 'operational') return 'Operational';
    if (value.toLowerCase() === 'degraded') return 'Degraded';
    if (value.toLowerCase() === 'offline') return 'Offline';
    return 'Unknown';
  }
}
