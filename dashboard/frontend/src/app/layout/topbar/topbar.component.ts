import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ROLE_LABEL, TeamMember } from '../../core/models/ticket.model';
import { DashboardApiService } from '../../core/services/dashboard-api.service';
import { SessionService } from '../../core/services/session.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <header class="topbar">
      <div>
        <div class="eyebrow">VOC · Security Operations</div>
        <h1>{{ pageTitle }}</h1>
      </div>
      <div class="topbar-actions">
        <label class="acting-as" title="Lab only: choose who you act as in the ticket workflow (no login yet)">
          <span>Acting as</span>
          <select [ngModel]="session.user?.id || ''" (ngModelChange)="choose($event)">
            <option value="">Viewer (read only)</option>
            <option *ngFor="let m of team" [value]="m.id">{{ m.name }} · {{ roleLabel(m) }}</option>
          </select>
        </label>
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
      .acting-as { display: flex; align-items: center; gap: 0.45rem; font-size: 0.8rem; color: var(--text-muted); }
      .acting-as select { padding: 0.4rem 0.5rem; border-radius: 8px; font-size: 0.85rem; max-width: 290px; }
      .ghost-button {
        border-radius: 8px; border: 1px solid var(--primary); background: var(--surface);
        color: var(--primary); padding: 0.5rem 0.9rem; font-weight: 600; cursor: pointer;
      }
      .ghost-button:hover { background: var(--hover); }
    `,
  ],
})
export class TopbarComponent implements OnInit {
  team: TeamMember[] = [];

  constructor(
    readonly session: SessionService,
    private readonly api: DashboardApiService,
  ) {}

  ngOnInit(): void {
    this.api.team().subscribe({ next: (r) => (this.team = r.team), error: () => (this.team = []) });
  }

  choose(id: string): void {
    this.session.setUser(this.team.find((m) => m.id === id) || null);
  }

  roleLabel(member: TeamMember): string {
    return ROLE_LABEL[member.role] || member.role;
  }

  @Input() pageTitle = 'Overview';
  @Input() onRefresh: (() => void) | null = null;
  readonly today = new Date();
}
