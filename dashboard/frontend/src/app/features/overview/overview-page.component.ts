import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { DashboardOverview } from '../../core/models/dashboard-metrics.model';
import { DashboardApiService } from '../../core/services/dashboard-api.service';
import { DashboardRefreshService } from '../../core/services/dashboard-refresh.service';
import { HealthStatusComponent } from '../../shared/components/health-status/health-status.component';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { MetricCardComponent } from '../../shared/components/metric-card/metric-card.component';
import { SeverityBadgeComponent } from '../../shared/components/severity-badge/severity-badge.component';

@Component({
  selector: 'app-overview-page',
  standalone: true,
  imports: [CommonModule, RouterLink, MetricCardComponent, LoadingStateComponent, DatePipe, SeverityBadgeComponent, HealthStatusComponent],
  template: `
    <ng-container *ngIf="overview$ | async as overview; else loadingTemplate">
      <section class="page-header">
        <div>
          <p class="eyebrow">Security Overview</p>
          <h2>Continuous vulnerability monitoring and AI-assisted risk prioritization.</h2>
        </div>
        <button type="button" class="refresh-button" (click)="refresh()">Refresh</button>
      </section>

      <div class="subline">
        <span>Last synchronized: {{ (lastSynchronized$ | async) | date:'medium' }}</span>
      </div>

      <ng-container *ngIf="overview.kpis as k">
        <div class="alert-banner" [class.critical]="k.alert.active" [class.ok]="!k.alert.active" role="alert">
          <strong>{{ k.alert.active ? 'CRITICAL ALERT' : 'No critical alert' }}</strong>
          <span>{{ k.alert.message }}</span>
          <span class="alert-links" *ngIf="k.alert.findings.length">
            <a *ngFor="let f of k.alert.findings" [routerLink]="['/findings', f.id]">#{{ f.id }} {{ f.title }} ({{ f.riskScore }})</a>
          </span>
        </div>

        <div class="metrics-grid">
          <app-metric-card title="Open findings" [value]="k.openFindings" [meta]="'P1 ' + (k.priorityCounts['P1'] || 0) + ' · P2 ' + (k.priorityCounts['P2'] || 0) + ' · P3 ' + (k.priorityCounts['P3'] || 0)" accent="default"></app-metric-card>
          <app-metric-card title="Remediation rate" [value]="k.remediationRate === null ? 'N/A' : k.remediationRate + '%'" [meta]="k.mitigatedFindings + ' mitigated / ' + (k.mitigatedFindings + k.openFindings)" accent="low"></app-metric-card>
          <app-metric-card title="MTTR" [value]="k.mttrDays === null ? 'N/A' : k.mttrDays + ' days'" meta="Mean time to remediate" accent="medium"></app-metric-card>
          <app-metric-card title="SLA overdue" [value]="k.slaOverdue" meta="P1 > 7 d · P2 > 30 d · P3 > 90 d" accent="high"></app-metric-card>
          <app-metric-card title="AI coverage" [value]="k.aiCoveragePercent === null ? 'N/A' : k.aiCoveragePercent + '%'" [meta]="k.aiAnalysedOpen + ' open findings analysed'" accent="info"></app-metric-card>
          <app-metric-card title="Max risk score" [value]="k.maxRiskScore ?? 'N/A'" meta="Highest open AI score" accent="critical"></app-metric-card>
        </div>

        <div class="content-grid lower-grid">
          <section class="panel">
            <div class="panel-header">
              <h3>Top 10 vulnerabilities (AI risk score)</h3>
            </div>
            <div class="table-wrap" *ngIf="k.top10.length; else noData">
              <table>
                <thead>
                  <tr><th>#</th><th>Finding</th><th>Asset</th><th>Severity</th><th>Score</th><th>Priority</th><th>Age</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of k.top10; let i = index" [routerLink]="['/findings', item.id]" class="clickable-row">
                    <td>{{ i + 1 }}</td>
                    <td>{{ item.title }}</td>
                    <td>{{ item.asset }}{{ item.port ? ':' + item.port : '' }}</td>
                    <td><app-severity-badge [severity]="item.severity"></app-severity-badge></td>
                    <td>{{ item.riskScore }}<span class="estimated" *ngIf="item.estimated" title="No AI analysis yet: estimated from severity"> (est.)</span></td>
                    <td>{{ item.priority }}</td>
                    <td>{{ item.ageDays }} d</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="panel">
            <div class="panel-header">
              <h3>Risk score per asset</h3>
            </div>
            <div class="table-wrap" *ngIf="k.scorePerAsset.length; else noData">
              <table>
                <thead>
                  <tr><th>Asset</th><th>Open</th><th>Max</th><th>Avg</th><th>P1/P2</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let a of k.scorePerAsset">
                    <td>{{ a.asset }}</td>
                    <td>{{ a.openFindings }}</td>
                    <td [ngClass]="(a.riskLevel || '').toLowerCase()">{{ a.maxScore }}</td>
                    <td>{{ a.avgScore }}</td>
                    <td>{{ a.p1 }} / {{ a.p2 }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </ng-container>

      <div class="metrics-grid">
        <app-metric-card title="Total Findings" [value]="overview.totalFindings" meta="Current DefectDojo inventory" accent="default"></app-metric-card>
        <app-metric-card title="Critical" [value]="overview.critical" meta="Urgent remediation" accent="critical"></app-metric-card>
        <app-metric-card title="High" [value]="overview.high" meta="Priority review" accent="high"></app-metric-card>
        <app-metric-card title="Medium" [value]="overview.medium" meta="Monitor closely" accent="medium"></app-metric-card>
        <app-metric-card title="Low" [value]="overview.low" meta="Lower urgency" accent="low"></app-metric-card>
        <app-metric-card title="AI Analyzed" [value]="overview.aiAnalyzed" meta="Findings with AI summary" accent="info"></app-metric-card>
      </div>

      <section class="panel command-panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Security Command Center</p>
            <h3>Security posture snapshot</h3>
          </div>
          <app-health-status [status]="systemHealthStatus(overview)"></app-health-status>
        </div>

        <div class="command-grid">
          <div class="command-metric accent">
            <span>Overall Risk Score</span>
            <strong>{{ overallRiskScore(overview) ?? 'Insufficient AI data' }}</strong>
          </div>
          <div class="command-metric">
            <span>Overall Risk Level</span>
            <strong>{{ overallRiskLevel(overview) }}</strong>
          </div>
          <div class="command-metric critical">
            <span>Critical Findings</span>
            <strong>{{ overview.critical }}</strong>
          </div>
          <div class="command-metric high">
            <span>High Findings</span>
            <strong>{{ overview.high }}</strong>
          </div>
          <div class="command-metric medium">
            <span>Medium Findings</span>
            <strong>{{ overview.medium }}</strong>
          </div>
          <div class="command-metric low">
            <span>Low Findings</span>
            <strong>{{ overview.low }}</strong>
          </div>
          <div class="command-metric info">
            <span>AI Coverage</span>
            <strong>{{ aiCoverage(overview) }}%</strong>
          </div>
          <div class="command-metric system">
            <span>System Health</span>
            <strong>{{ systemHealthStatus(overview) }}</strong>
          </div>
        </div>
      </section>

      <div class="content-grid">
        <section class="panel">
          <div class="panel-header">
            <h3>Risk Distribution</h3>
          </div>
          <div class="donut-wrap" *ngIf="overview.riskDistribution.length; else noData">
            <div class="donut-chart" [style.background]="donutGradient(overview)">
              <div class="donut-center">
                <span class="small">Total</span>
                <strong>{{ overview.totalFindings }}</strong>
              </div>
            </div>
            <div class="legend">
              <div class="legend-item" *ngFor="let item of overview.riskDistribution">
                <span class="swatch" [ngClass]="item.label.toLowerCase()"></span>
                <span>{{ item.label }}</span>
                <strong>{{ item.value }}</strong>
              </div>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h3>AI Risk Score Distribution</h3>
          </div>
          <div class="score-buckets" *ngIf="aiRiskBuckets(overview).length; else noData">
            <div class="bucket-row" *ngFor="let bucket of aiRiskBuckets(overview)">
              <span>{{ bucket.label }}</span>
              <div class="bucket-bar"><i [style.width.%]="bucket.percent"></i></div>
              <strong>{{ bucket.value }}</strong>
            </div>
          </div>
        </section>
      </div>

      <div class="content-grid lower-grid">
        <section class="panel">
          <div class="panel-header">
            <h3>Top Security Risks</h3>
          </div>
          <div class="table-wrap" *ngIf="topRisks(overview).length; else noData">
            <table>
              <thead>
                <tr>
                  <th>Finding</th>
                  <th>Asset</th>
                  <th>Port</th>
                  <th>Severity</th>
                  <th>AI Score</th>
                  <th>AI Level</th>
                  <th>Status</th>
                  <th>Last Seen</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of topRisks(overview)" [routerLink]="['/findings', item.id]" class="clickable-row">
                  <td>{{ item.title }}</td>
                  <td>{{ item.asset || 'N/A' }}</td>
                  <td>{{ item.port || 'N/A' }}</td>
                  <td><app-severity-badge [severity]="item.severity"></app-severity-badge></td>
                  <td>{{ item.aiScore ?? 'N/A' }}</td>
                  <td>{{ item.aiLevel || 'N/A' }}</td>
                  <td>{{ item.status || 'Active' }}</td>
                  <td>{{ item.lastSeen | date:'shortDate' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h3>AI Security Insights</h3>
          </div>
          <div class="insight-list" *ngIf="aiInsights(overview).length; else noData">
            <div class="insight-item" *ngFor="let insight of aiInsights(overview)">
              <div class="insight-label">{{ insight.label }}</div>
              <div class="insight-title">{{ insight.title }}</div>
              <div class="insight-metric">{{ insight.value }} / 10</div>
            </div>
          </div>
        </section>
      </div>

      <section class="panel">
        <div class="panel-header">
          <h3>Recent Findings</h3>
          <a routerLink="/findings">View all</a>
        </div>
        <div class="recent-list" *ngIf="overview.recentFindings.length; else noData">
          <a class="recent-item" *ngFor="let item of overview.recentFindings" [routerLink]="['/findings', item.id]">
            <span class="severity-dot" [ngClass]="item.severity.toLowerCase()"></span>
            <div class="recent-body">
              <div class="recent-title">{{ item.title }}</div>
              <div class="recent-meta">{{ item.asset || 'Asset unavailable' }} • {{ item.created | date:'shortDate' }}</div>
            </div>
            <div class="recent-meta-right">
              <div class="small-score">{{ item.aiAnalysis ? (item.aiAnalysis.aiRiskScore ?? 'N/A') : 'N/A' }}</div>
              <div>{{ item.status || 'Active' }}</div>
            </div>
          </a>
        </div>
      </section>
    </ng-container>

    <ng-template #loadingTemplate>
      <app-loading-state></app-loading-state>
    </ng-template>

    <ng-template #noData>
      <div class="empty-state">No vulnerabilities detected.</div>
    </ng-template>
  `,
  styles: [
    `
      .alert-banner {
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem 1rem;
        align-items: center;
        border-radius: 14px;
        padding: 0.9rem 1.1rem;
        margin-bottom: 1rem;
        border: 1px solid rgba(148, 163, 184, 0.2);
      }
      .alert-banner.critical { background: rgba(220, 38, 38, 0.16); border-color: rgba(248, 113, 113, 0.5); color: #fecaca; }
      .alert-banner.ok { background: rgba(21, 128, 61, 0.12); color: #bbf7d0; }
      .alert-links { display: flex; flex-wrap: wrap; gap: 0.5rem; }
      .alert-links a { color: #fca5a5; }
      .estimated { color: #93a3bd; font-size: 0.75rem; }
      td.critical { color: #fca5a5; }
      td.high { color: #fdba74; }
      td.medium { color: #fde68a; }
      td.low { color: #93c5fd; }
      .page-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        margin-bottom: 1rem;
      }
      .eyebrow {
        color: #93a3bd;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        font-size: 0.7rem;
      }
      h2 {
        margin: 0.25rem 0 0;
        font-size: clamp(1.5rem, 2vw, 2.2rem);
      }
      .subline {
        color: #93a3bd;
        margin-bottom: 1.5rem;
      }
      .refresh-button {
        background: rgba(37, 99, 235, 0.12);
        border: 1px solid rgba(96, 165, 250, 0.25);
        border-radius: 10px;
        color: #dbeafe;
        padding: 0.8rem 1rem;
        cursor: pointer;
      }
      .metrics-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 1rem;
        margin-bottom: 1.5rem;
      }
      .panel {
        background: rgba(15, 23, 42, 0.75);
        border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 18px;
        padding: 1rem 1.1rem;
        margin-bottom: 1rem;
      }
      .panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
      }
      .panel-header h3 {
        margin: 0;
      }
      .panel-header a {
        color: #93c5fd;
        text-decoration: none;
      }
      .status-pill {
        border-radius: 999px;
        border: 1px solid rgba(148, 163, 184, 0.2);
        padding: 0.3rem 0.7rem;
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      .status-pill.online { background: rgba(21, 128, 61, 0.15); color: #86efac; }
      .status-pill.degraded { background: rgba(234, 88, 12, 0.15); color: #fdba74; }
      .status-pill.offline { background: rgba(220, 38, 38, 0.15); color: #fca5a5; }
      .status-pill.unknown { background: rgba(148, 163, 184, 0.15); color: #cbd5e1; }
      .command-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 0.9rem;
      }
      .command-metric {
        background: rgba(15, 23, 42, 0.6);
        border: 1px solid rgba(148, 163, 184, 0.12);
        border-radius: 14px;
        padding: 0.95rem;
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }
      .command-metric span {
        color: #93a3bd;
        font-size: 0.72rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      .command-metric strong {
        font-size: 1.3rem;
      }
      .command-metric.accent strong { color: #f8fafc; }
      .command-metric.critical strong { color: #fca5a5; }
      .command-metric.high strong { color: #fdba74; }
      .command-metric.medium strong { color: #fde68a; }
      .command-metric.low strong { color: #93c5fd; }
      .command-metric.info strong { color: #cbd5e1; }
      .command-metric.system strong { color: #86efac; }
      .content-grid {
        display: grid;
        grid-template-columns: 1.1fr 0.9fr;
        gap: 1rem;
      }
      .lower-grid {
        grid-template-columns: 1.2fr 0.8fr;
      }
      .donut-wrap {
        display: grid;
        grid-template-columns: 200px 1fr;
        gap: 1rem;
        align-items: center;
      }
      .donut-chart {
        width: 180px;
        height: 180px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        margin: 0 auto;
      }
      .donut-center {
        width: 96px;
        height: 96px;
        background: rgba(2, 6, 23, 0.95);
        border-radius: 50%;
        border: 1px solid rgba(148, 163, 184, 0.2);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }
      .donut-center .small {
        color: #93a3bd;
        font-size: 0.7rem;
        text-transform: uppercase;
      }
      .donut-center strong {
        font-size: 1.8rem;
      }
      .legend {
        display: grid;
        gap: 0.7rem;
      }
      .legend-item {
        display: grid;
        grid-template-columns: 12px 1fr auto;
        gap: 0.6rem;
        align-items: center;
        color: #dbeafe;
      }
      .swatch {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        display: inline-block;
      }
      .swatch.critical { background: #f87171; }
      .swatch.high { background: #fb923c; }
      .swatch.medium { background: #facc15; }
      .swatch.low { background: #60a5fa; }
      .swatch.info { background: #cbd5e1; }
      .score-buckets {
        display: grid;
        gap: 0.8rem;
      }
      .bucket-row {
        display: grid;
        grid-template-columns: 52px 1fr 30px;
        gap: 0.7rem;
        align-items: center;
        color: #dbeafe;
      }
      .bucket-bar {
        height: 10px;
        background: rgba(148, 163, 184, 0.12);
        border-radius: 999px;
        overflow: hidden;
      }
      .bucket-bar i {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: linear-gradient(90deg, #60a5fa, #facc15, #fb923c, #f87171);
      }
      .table-wrap {
        overflow: auto;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th, td {
        padding: 0.7rem 0.5rem;
        border-bottom: 1px solid rgba(148, 163, 184, 0.12);
        text-align: left;
        vertical-align: top;
      }
      th {
        color: #93a3bd;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        font-size: 0.68rem;
      }
      .clickable-row {
        cursor: pointer;
      }
      .badge {
        display: inline-block;
        border-radius: 999px;
        padding: 0.25rem 0.5rem;
        font-size: 0.68rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        font-weight: 700;
      }
      .badge.critical { background: rgba(248, 113, 113, 0.12); color: #fca5a5; }
      .badge.high { background: rgba(251, 146, 60, 0.12); color: #fdba74; }
      .badge.medium { background: rgba(250, 204, 21, 0.12); color: #fde68a; }
      .badge.low { background: rgba(96, 165, 250, 0.12); color: #93c5fd; }
      .badge.info { background: rgba(203, 213, 225, 0.12); color: #e2e8f0; }
      .insight-list {
        display: grid;
        gap: 0.8rem;
      }
      .insight-item {
        padding: 0.9rem;
        border: 1px solid rgba(148, 163, 184, 0.12);
        border-radius: 12px;
        background: rgba(15, 23, 42, 0.6);
      }
      .insight-label {
        color: #93a3bd;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        font-size: 0.68rem;
      }
      .insight-title {
        margin: 0.35rem 0;
        font-weight: 600;
      }
      .insight-metric {
        color: #f8fafc;
        font-size: 1.2rem;
      }
      .recent-list {
        display: grid;
        gap: 0.75rem;
      }
      .recent-item {
        display: grid;
        grid-template-columns: 10px 1fr auto;
        gap: 0.8rem;
        align-items: center;
        text-decoration: none;
        color: #e2e8f0;
        background: rgba(15, 23, 42, 0.6);
        border: 1px solid rgba(148, 163, 184, 0.12);
        border-radius: 12px;
        padding: 0.75rem 0.9rem;
      }
      .severity-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        display: inline-block;
      }
      .severity-dot.critical { background: #f87171; }
      .severity-dot.high { background: #fb923c; }
      .severity-dot.medium { background: #facc15; }
      .severity-dot.low { background: #60a5fa; }
      .severity-dot.info { background: #cbd5e1; }
      .recent-body {
        min-width: 0;
      }
      .recent-title {
        font-weight: 600;
      }
      .recent-meta, .recent-meta-right {
        color: #93a3bd;
        font-size: 0.75rem;
      }
      .small-score {
        color: #f8fafc;
        margin-bottom: 0.2rem;
      }
      .empty-state {
        padding: 1rem;
        border-radius: 12px;
        border: 1px dashed rgba(148, 163, 184, 0.2);
        color: #cbd5e1;
      }
      @media (max-width: 960px) {
        .content-grid, .lower-grid, .donut-wrap { grid-template-columns: 1fr; }
        .page-header { flex-direction: column; align-items: flex-start; }
      }
    `,
  ],
})
export class OverviewPageComponent implements OnInit {
  overview$?: Observable<DashboardOverview>;
  lastSynchronized$: Observable<Date | null>;

  constructor(
    private readonly api: DashboardApiService,
    private readonly refreshService: DashboardRefreshService,
  ) {
    this.lastSynchronized$ = this.refreshService.lastSynchronized$;
  }

  ngOnInit(): void {
    this.overview$ = this.refreshService.poll('overview', () => this.api.overview());
  }

  refresh(): void {
    this.refreshService.refreshAll();
  }

  aiCoverage(overview: DashboardOverview): number {
    if (!overview.totalFindings) {
      return 0;
    }
    return Math.round((overview.aiAnalyzed / overview.totalFindings) * 100);
  }

  overallRiskScore(overview: DashboardOverview): number | null {
    if (overview.overallRiskScore !== undefined) {
      return overview.overallRiskScore;
    }
    const values = overview.recentFindings
      .map((finding) => finding.aiAnalysis?.aiRiskScore)
      .filter((value): value is number => typeof value === 'number');

    if (!values.length) {
      return null;
    }

    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    return Number(average.toFixed(2));
  }

  overallRiskLevel(overview: DashboardOverview): string {
    const score = this.overallRiskScore(overview);
    if (score === null) {
      return 'Insufficient AI data';
    }
    if (score >= 9) return 'CRITICAL';
    if (score >= 7) return 'HIGH';
    if (score >= 4) return 'MEDIUM';
    return 'LOW';
  }

  getHealthClass(): string {
    return 'online';
  }

  getHealthText(): string {
    return 'Operational';
  }

  systemHealthStatus(overview: DashboardOverview): string {
    return (overview.totalFindingsAllStatuses ?? overview.totalFindings) > 0 ? 'Operational' : 'Unknown';
  }

  donutGradient(overview: DashboardOverview): string {
    const total = Math.max(overview.totalFindings, 1);
    const critical = overview.critical / total * 100;
    const high = overview.high / total * 100;
    const medium = overview.medium / total * 100;
    const low = overview.low / total * 100;
    const info = overview.info / total * 100;
    return `conic-gradient(#f87171 0 ${critical}%, #fb923c ${critical}% ${critical + high}%, #facc15 ${critical + high}% ${critical + high + medium}%, #60a5fa ${critical + high + medium}% ${critical + high + medium + low}%, #cbd5e1 ${critical + high + medium + low}% 100%)`;
  }

  aiRiskBuckets(overview: DashboardOverview): Array<{ label: string; value: number; percent: number }> {
    const scores = overview.aiScores ?? overview.recentFindings
      .map((item) => item.aiAnalysis?.aiRiskScore)
      .filter((value): value is number => typeof value === 'number');

    if (!scores.length) {
      return [];
    }

    const buckets = [
      { label: '0-2', min: 0, max: 2, value: 0 },
      { label: '2-4', min: 2, max: 4, value: 0 },
      { label: '4-6', min: 4, max: 6, value: 0 },
      { label: '6-8', min: 6, max: 8, value: 0 },
      { label: '8-10', min: 8, max: 10, value: 0 },
    ];

    scores.forEach((score) => {
      const bucket = buckets.find((item) => score >= item.min && score <= item.max) ?? buckets[buckets.length - 1];
      bucket.value += 1;
    });

    const maxValue = Math.max(...buckets.map((bucket) => bucket.value), 1);
    return buckets.map((bucket) => ({
      label: bucket.label,
      value: bucket.value,
      percent: Math.max((bucket.value / maxValue) * 100, bucket.value ? 12 : 0),
    }));
  }

  topRisks(overview: DashboardOverview): Array<{ id: number; title: string; severity: string; aiScore: number | null; aiLevel: string | null; port: string | number | null; asset: string | null; status: string; lastSeen: string }> {
    if (overview.topRisks) {
      return overview.topRisks.slice(0, 6).map((item) => ({
        id: item.id,
        title: item.title,
        asset: item.asset,
        port: item.port ?? 'N/A',
        severity: item.severity || 'Info',
        aiScore: item.estimated ? null : item.riskScore,
        aiLevel: item.estimated ? null : item.riskLevel,
        status: 'Active',
        lastSeen: new Date(Date.now() - item.ageDays * 86400000).toISOString(),
      }));
    }
    return [...overview.recentFindings]
      .sort((left, right) => {
        const leftScore = left.aiAnalysis?.aiRiskScore ?? -1;
        const rightScore = right.aiAnalysis?.aiRiskScore ?? -1;
        return rightScore - leftScore || this.severityWeight(right.severity) - this.severityWeight(left.severity);
      })
      .slice(0, 6)
      .map((item) => ({
        id: item.id,
        title: item.title,
        asset: item.asset || 'N/A',
        port: item.port || 'N/A',
        severity: item.severity || 'Info',
        aiScore: item.aiAnalysis?.aiRiskScore ?? null,
        aiLevel: item.aiAnalysis?.riskLevel || null,
        status: item.status || 'Active',
        lastSeen: item.created || new Date().toISOString(),
      }));
  }

  aiInsights(overview: DashboardOverview): Array<{ label: string; title: string; value: number | null }> {
    const items = overview.recentFindings
      .filter((item) => item.aiAnalysis?.available)
      .map((item) => ({
        ...item,
        value: item.aiAnalysis?.aiRiskScore ?? null,
      }))
      .sort((left, right) => (right.value ?? 0) - (left.value ?? 0));

    if (!items.length) {
      return [];
    }

    return [
      { label: 'Highest AI Risk', title: items[0].title, value: items[0].value },
      { label: 'Most Exploitable', title: items.slice().sort((a, b) => (b.aiAnalysis?.exploitabilityScore ?? 0) - (a.aiAnalysis?.exploitabilityScore ?? 0))[0].title, value: items.slice().sort((a, b) => (b.aiAnalysis?.exploitabilityScore ?? 0) - (a.aiAnalysis?.exploitabilityScore ?? 0))[0].aiAnalysis?.exploitabilityScore ?? null },
      { label: 'Most Critical Asset', title: items.slice().sort((a, b) => (b.aiAnalysis?.businessImpactScore ?? 0) - (a.aiAnalysis?.businessImpactScore ?? 0))[0].title, value: items.slice().sort((a, b) => (b.aiAnalysis?.businessImpactScore ?? 0) - (a.aiAnalysis?.businessImpactScore ?? 0))[0].aiAnalysis?.businessImpactScore ?? null },
      { label: 'Most Exposed', title: items.slice().sort((a, b) => (b.aiAnalysis?.urgencyScore ?? 0) - (a.aiAnalysis?.urgencyScore ?? 0))[0].title, value: items.slice().sort((a, b) => (b.aiAnalysis?.urgencyScore ?? 0) - (a.aiAnalysis?.urgencyScore ?? 0))[0].aiAnalysis?.urgencyScore ?? null },
    ];
  }

  private severityWeight(severity: string): number {
    switch ((severity || 'Info').toLowerCase()) {
      case 'critical': return 5;
      case 'high': return 4;
      case 'medium': return 3;
      case 'low': return 2;
      default: return 1;
    }
  }
}
