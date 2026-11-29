import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="topbar">
      <div>
        <div class="eyebrow">Security Operations</div>
        <h1>{{ pageTitle }}</h1>
      </div>

      <div class="topbar-actions">
        <div class="global-search">Search findings, assets, CVEs</div>
        <button class="ghost-button" type="button" (click)="onRefresh?.()">Refresh</button>
        <div class="notification-pill">3</div>
        <div class="profile-pill">SOC</div>
      </div>
    </header>
  `,
  styles: [
    `
      .topbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        padding: 1rem 1.2rem 1.4rem;
        border-bottom: 1px solid rgba(148, 163, 184, 0.2);
        background: rgba(15, 23, 42, 0.7);
      }

      .eyebrow {
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #93a3bd;
        font-size: 0.7rem;
      }

      h1 {
        margin: 0.2rem 0 0;
        font-size: clamp(1.4rem, 2vw, 2rem);
        color: #f8fafc;
        font-weight: 700;
      }

      .topbar-actions {
        display: flex;
        align-items: center;
        gap: 0.9rem;
      }

      .global-search {
        min-width: 260px;
        padding: 0.7rem 0.9rem;
        color: #94a3b8;
        background: rgba(15, 23, 42, 0.9);
        border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 12px;
      }

      .ghost-button, .profile-pill, .notification-pill {
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.18);
        background: rgba(15, 23, 42, 0.9);
        color: #dfe7f3;
        padding: 0.7rem 0.9rem;
      }

      .notification-pill {
        background: rgba(239, 68, 68, 0.1);
        color: #fca5a5;
        min-width: 30px;
        text-align: center;
      }

      .profile-pill {
        font-weight: 700;
      }
    `,
  ],
})
export class TopbarComponent {
  @Input() pageTitle = 'Overview';
  @Input() onRefresh: (() => void) | null = null;
}
