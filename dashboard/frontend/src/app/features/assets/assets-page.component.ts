import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';

import { Finding } from '../../core/models/finding.model';
import { DashboardApiService } from '../../core/services/dashboard-api.service';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';

interface AssetSummaryRow {
  ip: string;
  hostname: string;
  ports: string[];
  services: string[];
  totalFindings: number;
  critical: number;
  high: number;
  aiRiskScore: number | null;
}

@Component({
  selector: 'app-assets-page',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingStateComponent],
  template: `
    <ng-container *ngIf="assets$ | async as assets; else loadingTemplate">
      <section class="page-header">
        <div>
          <p class="eyebrow">Assets & Endpoints</p>
          <h2>Monitored network assets derived from DefectDojo findings</h2>
        </div>
      </section>

      <div class="table-wrapper" *ngIf="assets.length; else emptyState">
        <table>
          <thead>
            <tr>
              <th>IP</th>
              <th>Hostname</th>
              <th>Open Ports</th>
              <th>Services</th>
              <th>Total Findings</th>
              <th>Critical</th>
              <th>High</th>
              <th>Risk Score</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let asset of assets" [routerLink]="['/findings']" class="clickable-row">
              <td class="mono">{{ asset.ip || 'Not available' }}</td>
              <td>{{ asset.hostname || 'Not available' }}</td>
              <td class="mono">{{ asset.ports.length ? asset.ports.join(', ') : 'Not available' }}</td>
              <td>{{ asset.services.length ? asset.services.join(', ') : 'Data unavailable from current DefectDojo API' }}</td>
              <td>{{ asset.totalFindings }}</td>
              <td>{{ asset.critical }}</td>
              <td>{{ asset.high }}</td>
              <td>{{ asset.aiRiskScore !== null ? asset.aiRiskScore.toFixed(2) : 'N/A' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </ng-container>

    <ng-template #loadingTemplate>
      <div class="empty-state" *ngIf="errorMessage; else spinner">{{ errorMessage }}</div>
      <ng-template #spinner><app-loading-state></app-loading-state></ng-template>
    </ng-template>

    <ng-template #emptyState>
      <div class="empty-state">Data unavailable from current DefectDojo API</div>
    </ng-template>
  `,
  styles: [
    `
      .page-header { margin-bottom: 1rem; }
      .eyebrow { text-transform: uppercase; letter-spacing: 0.08em; color: #93a3bd; font-size: 0.72rem; }
      h2 { margin: 0.2rem 0 0; }
      .table-wrapper { background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 16px; overflow:auto; }
      table { width: 100%; min-width: 1100px; border-collapse: collapse; }
      th, td { padding: 0.9rem 1rem; border-bottom: 1px solid rgba(148, 163, 184, 0.12); text-align: left; }
      th { color: #93a3bd; background: rgba(2, 6, 23, 0.5); text-transform: uppercase; letter-spacing: 0.08em; font-size: 0.7rem; }
      tbody tr.clickable-row { cursor: pointer; }
      tbody tr.clickable-row:hover { background: rgba(30,41,59,0.8); }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
      .empty-state { padding: 1rem; border-radius: 12px; border: 1px dashed rgba(148,163,184,0.2); color: #cbd5e1; }
    `,
  ],
})
export class AssetsPageComponent implements OnInit {
  assets$?: Observable<AssetSummaryRow[] | null>;

  errorMessage = '';

  constructor(private readonly api: DashboardApiService) {}

  ngOnInit(): void {
    this.assets$ = this.api.findings(200, 0).pipe(
      map((response) => this.buildAssetRows(response.results || [])),
      catchError((error) => {
        this.errorMessage = `Could not load findings from the backend: ${error?.error?.message || error?.message || 'unknown error'}`;
        return of(null);
      }),
    );
  }

  private buildAssetRows(findings: Finding[]): AssetSummaryRow[] {
    const map = new Map<string, AssetSummaryRow>();

    findings.forEach((finding) => {
      const assetMeta = finding.asset || {};
      const key = (assetMeta.host || assetMeta.hostname || 'unknown').toString();
      const current = map.get(key) || {
        ip: assetMeta.host || 'Not available',
        hostname: assetMeta.hostname || 'Not available',
        ports: [],
        services: [],
        totalFindings: 0,
        critical: 0,
        high: 0,
        aiRiskScore: null,
      };

      current.totalFindings += 1;
      if ((finding.severity || 'Info').toLowerCase() === 'critical') current.critical += 1;
      if ((finding.severity || 'Info').toLowerCase() === 'high') current.high += 1;

      if (assetMeta.port) {
        current.ports.push(String(assetMeta.port));
      }
      if (assetMeta.service) {
        current.services.push(String(assetMeta.service));
      }

      const score = finding.aiAnalysis?.aiRiskScore;
      if (typeof score === 'number') {
        current.aiRiskScore = current.aiRiskScore === null ? score : (current.aiRiskScore + score) / 2;
      }

      map.set(key, current);
    });

    const rows = Array.from(map.values()).map((row) => ({
      ...row,
      ports: Array.from(new Set(row.ports)).slice(0, 8),
      services: Array.from(new Set(row.services)).slice(0, 8),
    }));

    return rows.sort((left, right) => right.totalFindings - left.totalFindings);
  }
}
