import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar">
      <div class="brand-block">
        <div class="brand-mark">VOC</div>
        <div>
          <div class="brand-name">Security Ops</div>
          <div class="brand-subtitle">Vulnerability Command</div>
        </div>
      </div>

      <nav class="nav-section">
        <a routerLink="/overview" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Overview</a>
        <a routerLink="/findings" routerLinkActive="active">Findings</a>
        <a routerLink="/scans" routerLinkActive="active">Scans</a>
        <a routerLink="/ai-analysis" routerLinkActive="active">AI Security</a>
        <a routerLink="/assets" routerLinkActive="active">Assets</a>
        <a routerLink="/analytics" routerLinkActive="active">Analytics</a>
        <a routerLink="/reports" routerLinkActive="active">Reports</a>
        <a routerLink="/settings" routerLinkActive="active">Settings</a>
      </nav>

      <div class="system-status-panel">
        <div class="section-label">System Health</div>
        <div class="status-item"><span class="dot online"></span>DefectDojo</div>
        <div class="status-item"><span class="dot unknown"></span>OpenVAS</div>
        <div class="status-item"><span class="dot online"></span>AI Engine</div>
        <div class="status-item"><span class="dot online"></span>Database</div>
      </div>
    </aside>
  `,
  styles: [
    `
      .sidebar {
        display: flex;
        flex-direction: column;
        height: 100%;
        width: 260px;
        background: rgba(15, 23, 42, 0.88);
        border-right: 1px solid rgba(148, 163, 184, 0.18);
        padding: 1.15rem 0.8rem;
      }

      .brand-block {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        padding: 0.7rem 0.7rem 1.1rem;
        border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      }

      .brand-mark {
        width: 42px;
        height: 42px;
        display: grid;
        place-items: center;
        border-radius: 12px;
        background: linear-gradient(135deg, #0f172a, #1e3a8a);
        border: 1px solid rgba(96, 165, 250, 0.4);
        font-weight: 700;
        letter-spacing: 0.08em;
        color: #dbeafe;
      }

      .brand-name {
        font-weight: 700;
      }

      .brand-subtitle {
        font-size: 0.72rem;
        color: #93a3bd;
      }

      .nav-section {
        display: grid;
        gap: 0.35rem;
        padding: 1rem 0.35rem;
      }

      .nav-section a {
        text-decoration: none;
        color: #dfe7f3;
        padding: 0.75rem 0.8rem;
        border-radius: 10px;
        transition: background 0.2s ease;
        border: 1px solid transparent;
      }

      .nav-section a.active,
      .nav-section a:hover {
        background: rgba(30, 41, 59, 0.9);
        border-color: rgba(96, 165, 250, 0.2);
      }

      .system-status-panel {
        margin-top: auto;
        border-top: 1px solid rgba(148, 163, 184, 0.12);
        padding-top: 1rem;
      }

      .section-label {
        color: #93a3bd;
        text-transform: uppercase;
        letter-spacing: 0.09em;
        font-size: 0.7rem;
        margin-bottom: 0.7rem;
      }

      .status-item {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        color: #dfe7f3;
        padding: 0.45rem 0.25rem;
      }

      .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        display: inline-block;
      }

      .dot.online { background: #4ade80; }
      .dot.unknown { background: #fbbf24; }
    `,
  ],
})
export class SidebarComponent {}
