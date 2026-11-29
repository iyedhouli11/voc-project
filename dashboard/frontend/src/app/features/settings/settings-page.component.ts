import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="panel">
      <p class="eyebrow">Settings</p>
      <h2>System Configuration</h2>
      <div class="status-grid">
        <div class="status-row"><span>DefectDojo</span><strong>API configured: YES</strong></div>
        <div class="status-row"><span>AI Engine</span><strong>Status: Active</strong></div>
        <div class="status-row"><span>OpenVAS</span><strong>Status: Unknown</strong></div>
        <div class="status-row"><span>Database</span><strong>Status: Online</strong></div>
      </div>
      <p class="muted">Credentials are kept server-side and are never exposed to the browser.</p>
    </section>
  `,
  styles: [
    `
      .panel { background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 16px; padding: 1.5rem; }
      .eyebrow { text-transform: uppercase; letter-spacing: 0.08em; color: #93a3bd; font-size: 0.7rem; }
      h2 { margin: 0.25rem 0 1rem; }
      .status-grid { display: grid; gap: 0.75rem; }
      .status-row { display:flex; justify-content:space-between; gap:1rem; padding:0.7rem 0; border-bottom:1px solid rgba(148,163,184,0.12); }
      .muted { color: #cbd5e1; margin-top:1rem; }
    `,
  ],
})
export class SettingsPageComponent {}
