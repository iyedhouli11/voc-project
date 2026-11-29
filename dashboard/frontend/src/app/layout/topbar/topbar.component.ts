import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="topbar">
      <div>
        <div class="eyebrow">VOC · Security Operations</div>
        <h1>{{ pageTitle }}</h1>
      </div>
      <div class="topbar-actions">
        <span class="env-pill">Lab environment</span>
        <span class="date">{{ today | date:'EEEE d MMMM y' }}</span>
        <button class="ghost-button" type="button" (click)="onRefresh?.()">Refresh</button>
      </div>
    </header>
  `,
  styles: [
    `
      .topbar {
        display: flex; justify-content: space-between; align-items: center; gap: 1rem;
        padding: 1rem 1.75rem;
        background: var(--surface);
        border-bottom: 1px solid var(--border);
        border-top: 4px solid var(--primary);
      }
      .eyebrow { text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-muted); font-size: 0.7rem; }
      h1 { margin: 0.15rem 0 0; font-size: 1.5rem; color: var(--primary-dark); font-weight: 700; }
      .topbar-actions { display: flex; align-items: center; gap: 0.9rem; }
      .date { color: var(--text-2); font-size: 0.88rem; text-transform: capitalize; }
      .env-pill {
        font-size: 0.75rem; font-weight: 600; color: var(--primary);
        background: rgba(0, 82, 155, 0.08); border: 1px solid rgba(0, 82, 155, 0.2);
        padding: 0.3rem 0.6rem; border-radius: 999px;
      }
      .ghost-button {
        border-radius: 8px; border: 1px solid var(--primary); background: var(--surface);
        color: var(--primary); padding: 0.5rem 0.9rem; font-weight: 600; cursor: pointer;
      }
      .ghost-button:hover { background: var(--hover); }
    `,
  ],
})
export class TopbarComponent {
  @Input() pageTitle = 'Overview';
  @Input() onRefresh: (() => void) | null = null;
  readonly today = new Date();
}
