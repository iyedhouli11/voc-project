import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

import { SystemHealth } from '../../core/models/system-health.model';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar">
      <div class="brand-block">
        <!-- Organisation logo: drop the official file at public/brand/logo.png (git-ignored, not published). -->
        <img *ngIf="showLogo" class="brand-logo" src="brand/logo.png" alt="Logo" (error)="showLogo = false" />
        <div *ngIf="!showLogo" class="brand-mark">VOC</div>
        <div>
          <div class="brand-name">Vulnerability Operations</div>
          <div class="brand-subtitle">Centre de pilotage des vulnérabilités</div>
        </div>
      </div>

      <nav class="nav-section">
        <div class="nav-group">Pilotage</div>
        <a routerLink="/overview" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Overview</a>
        <a routerLink="/findings" routerLinkActive="active">Findings</a>
        <a routerLink="/tickets" routerLinkActive="active">Tickets</a>
        <a routerLink="/assets" routerLinkActive="active">Assets</a>
        <a routerLink="/ai-analysis" routerLinkActive="active">AI Security</a>
        <div class="nav-group">Opérations</div>
        <a routerLink="/scans" routerLinkActive="active">Scans</a>
        <a routerLink="/analytics" routerLinkActive="active">Analytics</a>
        <a routerLink="/reports" routerLinkActive="active">Reports</a>
        <a routerLink="/settings" routerLinkActive="active">Settings</a>
      </nav>

      <div class="system-status-panel">
        <div class="section-label">System health</div>
        <ng-container *ngIf="health; else healthLoading">
          <div class="status-item" *ngFor="let item of healthItems()" [title]="item.message || ''">
            <span class="dot" [ngClass]="item.status"></span>{{ item.label }}
            <span class="status-text">{{ item.status }}</span>
          </div>
        </ng-container>
        <ng-template #healthLoading><div class="status-item muted">Checking services...</div></ng-template>
      </div>
    </aside>
  `,
  styles: [
    `
      .sidebar {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 100vh;
        width: 250px;
        background: var(--primary-dark);
        color: #fff;
        padding: 1rem 0.75rem;
        position: sticky;
        top: 0;
      }
      .brand-block {
        display: flex;
        align-items: center;
        gap: 0.8rem;
        padding: 0.5rem 0.5rem 1.1rem;
        border-bottom: 1px solid rgba(255, 255, 255, 0.14);
      }
      .brand-mark {
        width: 44px; height: 44px;
        display: grid; place-items: center;
        border-radius: 10px;
        background: #fff;
        color: var(--primary-dark);
        font-weight: 800;
        letter-spacing: 0.04em;
      }
      .brand-logo { width: 44px; height: 44px; object-fit: contain; background: #fff; border-radius: 10px; padding: 4px; }
      .brand-name { font-weight: 700; font-size: 0.95rem; }
      .brand-subtitle { font-size: 0.7rem; color: rgba(255, 255, 255, 0.7); }
      .nav-section { display: grid; gap: 0.15rem; padding: 0.8rem 0.2rem; }
      .nav-group {
        margin: 0.8rem 0.6rem 0.3rem;
        font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.1em;
        color: rgba(255, 255, 255, 0.55);
      }
      .nav-section a {
        text-decoration: none;
        color: rgba(255, 255, 255, 0.88);
        padding: 0.6rem 0.75rem;
        border-radius: 8px;
        border-left: 3px solid transparent;
        transition: background 0.15s ease;
      }
      .nav-section a:hover { background: rgba(255, 255, 255, 0.08); }
      .nav-section a.active {
        background: rgba(255, 255, 255, 0.14);
        border-left-color: var(--accent);
        color: #fff;
        font-weight: 600;
      }
      .system-status-panel { margin-top: auto; border-top: 1px solid rgba(255, 255, 255, 0.14); padding-top: 0.9rem; }
      .section-label {
        color: rgba(255, 255, 255, 0.55);
        text-transform: uppercase; letter-spacing: 0.1em; font-size: 0.68rem;
        margin: 0 0.4rem 0.5rem;
      }
      .status-item { display: flex; align-items: center; gap: 0.55rem; padding: 0.35rem 0.4rem; font-size: 0.86rem; }
      .status-item.muted { color: rgba(255, 255, 255, 0.6); }
      .status-text { margin-left: auto; font-size: 0.7rem; color: rgba(255, 255, 255, 0.6); text-transform: capitalize; }
      .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; background: #98a2b3; }
      .dot.online { background: #32d583; }
      .dot.degraded { background: #fdb022; }
      .dot.offline { background: #f97066; }
    `,
  ],
})
export class SidebarComponent {
  @Input() health: SystemHealth | null = null;
  showLogo = true;

  healthItems(): { label: string; status: string; message?: string }[] {
    const h = this.health;
    if (!h) return [];
    return [
      { label: 'DefectDojo', ...h.defectdojo },
      { label: 'OpenVAS', ...h.openvas },
      { label: 'AI Engine', ...h.aiEngine },
      { label: 'Database', ...h.database },
    ].map((item) => ({ label: item.label, status: item.status || 'unknown', message: item.message }));
  }
}
