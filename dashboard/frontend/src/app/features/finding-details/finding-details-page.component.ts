import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, switchMap } from 'rxjs';

import { AI_RISK_THRESHOLDS, AI_SCORING_WEIGHTS } from '../../core/models/ai-analysis.model';
import { Finding } from '../../core/models/finding.model';
import { DashboardApiService } from '../../core/services/dashboard-api.service';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';

@Component({
  selector: 'app-finding-details-page',
  standalone: true,
  imports: [CommonModule, LoadingStateComponent, DatePipe],
  template: `
    <ng-container *ngIf="finding$ | async as finding; else loadingTemplate">
      <section class="page-header">
        <div>
          <p class="eyebrow">Finding Details</p>
          <h2>{{ finding.title }}</h2>
          <div class="header-meta">
            <span class="meta-id">Finding ID: #{{ finding.id }}</span>
            <span class="meta-severity badge" [ngClass]="(finding.severity || 'Info').toLowerCase()">{{ finding.severity || 'Info' }}</span>
            <span class="meta-risk risk-pill" [ngClass]="riskClass(finding.aiAnalysis?.riskLevel)">{{ finding.aiAnalysis?.riskLevel || 'AI unavailable' }}</span>
            <span class="meta-status">{{ finding.display_status || finding.status || 'Active' }}</span>
          </div>
        </div>
      </section>

      <div class="meta-grid">
        <div class="meta-card"><span>ID</span><strong class="mono">#{{ finding.id }}</strong></div>
        <div class="meta-card"><span>Severity</span><strong>{{ finding.severity || 'Info' }}</strong></div>
        <div class="meta-card"><span>Status</span><strong>{{ finding.display_status || finding.status || 'Active' }}</strong></div>
        <div class="meta-card"><span>Verified</span><strong>{{ finding.verified ? 'Yes' : 'No' }}</strong></div>
        <div class="meta-card"><span>Active</span><strong>{{ finding.active ? 'Yes' : 'No' }}</strong></div>
        <div class="meta-card"><span>Created</span><strong>{{ finding.created | date:'mediumDate' }}</strong></div>
      </div>

      <div class="content-grid">
        <section class="panel">
          <h3>Technical metadata</h3>
          <dl>
            <div *ngIf="finding.numerical_severity !== null && finding.numerical_severity !== undefined"><dt>Numerical severity</dt><dd class="mono">{{ finding.numerical_severity }}</dd></div>
            <div *ngIf="finding.cve"><dt>CVE</dt><dd class="mono">{{ finding.cve }}</dd></div>
            <div *ngIf="finding.cwe !== null && finding.cwe !== undefined"><dt>CWE</dt><dd class="mono">CWE-{{ finding.cwe }}</dd></div>
            <div *ngIf="finding.cvss !== null && finding.cvss !== undefined"><dt>CVSS</dt><dd class="mono">{{ finding.cvss }}</dd></div>
            <div *ngIf="finding.product"><dt>Product</dt><dd>{{ finding.product }}</dd></div>
            <div *ngIf="finding.engagement"><dt>Engagement</dt><dd>{{ finding.engagement }}</dd></div>
            <div *ngIf="finding.endpoint"><dt>Endpoint</dt><dd>{{ finding.endpoint }}</dd></div>
            <div *ngIf="finding.test"><dt>Test</dt><dd>{{ finding.test }}</dd></div>
            <div *ngIf="finding.scanner"><dt>Scanner</dt><dd>{{ finding.scanner }}</dd></div>
            <div *ngIf="finding.source"><dt>Source</dt><dd>{{ finding.source }}</dd></div>
            <div *ngIf="finding.last_updated || finding.created"><dt>Last Updated</dt><dd>{{ (finding.last_updated || finding.created) | date:'medium' }}</dd></div>
          </dl>
        </section>

        <section class="panel">
          <h3>Asset / network information</h3>
          <dl>
            <div><dt>IP</dt><dd class="mono">{{ finding.asset?.host || 'Not available' }}</dd></div>
            <div><dt>Hostname</dt><dd class="mono">{{ finding.asset?.hostname || 'Not available' }}</dd></div>
            <div><dt>Port</dt><dd class="mono">{{ finding.asset?.port ?? 'Not available' }}</dd></div>
            <div><dt>Protocol</dt><dd class="mono">{{ finding.asset?.protocol || 'Not available' }}</dd></div>
            <div><dt>Service</dt><dd>{{ finding.asset?.service || 'Not available' }}</dd></div>
          </dl>
        </section>
      </div>

      <section class="panel full-width">
        <h3>Original Finding Description</h3>
        <div class="rich-text" [innerHTML]="formatDescription(stripAiAnalysisBlock(finding.description))"></div>
      </section>

      <section class="panel full-width" *ngIf="finding.aiAnalysis?.available; else aiUnavailable">
        <div class="analysis-header">
          <h3>AI Security Analysis</h3>
          <div class="score-badge">{{ finding.aiAnalysis?.aiRiskScore?.toFixed(2) ?? '0.00' }} / 10</div>
        </div>

        <div class="ai-score-panel">
          <div class="score-block emphasis">
            <span>Final Risk Score</span>
            <strong>{{ finding.aiAnalysis?.finalRiskScore?.toFixed(2) ?? '0.00' }} / 10</strong>
          </div>
          <div class="score-block">
            <span>Risk Level</span>
            <strong>{{ finding.aiAnalysis?.finalRiskLevel || 'LOW' }}</strong>
          </div>
        </div>

        <div class="metric-grid">
          <div class="metric-card">
            <div class="metric-label">CVSS (40%)</div>
            <div class="metric-value">{{ formatMetric(finding.aiAnalysis?.severityScore) }}</div>
            <div class="progress"><span [style.width.%]="toPercent(finding.aiAnalysis?.severityScore)"></span></div>
          </div>
          <div class="metric-card">
            <div class="metric-label">Exploitability (25%)</div>
            <div class="metric-value">{{ formatMetric(finding.aiAnalysis?.exploitabilityScore) }}</div>
            <div class="progress"><span [style.width.%]="toPercent(finding.aiAnalysis?.exploitabilityScore)"></span></div>
          </div>
          <div class="metric-card">
            <div class="metric-label">Asset criticality (20%)</div>
            <div class="metric-value">{{ formatMetric(finding.aiAnalysis?.businessImpactScore) }}</div>
            <div class="progress"><span [style.width.%]="toPercent(finding.aiAnalysis?.businessImpactScore)"></span></div>
          </div>
          <div class="metric-card">
            <div class="metric-label">Network exposure (15%)</div>
            <div class="metric-value">{{ formatMetric(finding.aiAnalysis?.urgencyScore) }}</div>
            <div class="progress"><span [style.width.%]="toPercent(finding.aiAnalysis?.urgencyScore)"></span></div>
          </div>
        </div>

        <div class="subsection">
          <h4>Risk Summary</h4>
          <p>{{ finding.aiAnalysis?.riskSummary || 'Risk summary not available.' }}</p>
        </div>

        <div class="subsection" *ngIf="attackScenarios(finding.aiAnalysis?.attackScenarios).length">
          <h4>Attack Scenarios</h4>
          <ol>
            <li *ngFor="let scenario of attackScenarios(finding.aiAnalysis?.attackScenarios)">{{ scenario }}</li>
          </ol>
        </div>

        <div class="subsection">
          <h4>Recommended Remediation</h4>
          <div class="remediation" [innerHTML]="formatRemediation(finding.aiAnalysis?.remediation)"></div>
        </div>

        <div class="subsection" *ngIf="finding.aiAnalysis?.priority">
          <h4>Priority</h4>
          <p>{{ finding.aiAnalysis?.priority }}</p>
          <p class="formula-note" *ngIf="finding.aiAnalysis?.llmSource">
            Scoring method: {{ finding.aiAnalysis?.method || 'n/a' }} · Remediation by {{ finding.aiAnalysis?.llmSource }}
            ({{ finding.aiAnalysis?.llmSeconds }} s) · AI suggestion, to be validated by an analyst.
          </p>
        </div>
      </section>

      <section class="panel full-width">
        <h3>How was this score calculated?</h3>
        <div class="score-formula">
          <div class="formula-row" *ngFor="let weight of aiWeights">
            <span>{{ weight.label }}</span>
            <strong>{{ weight.percent }}%</strong>
          </div>
        </div>
        <p class="formula-note">Risk score = CVSS × 0.40 + Exploitability × 0.25 + Asset criticality × 0.20 + Network exposure × 0.15 (rules-v2 adds SSVC escalations for exposed services without authentication)</p>
        <div class="thresholds">
          <div class="threshold-row" *ngFor="let threshold of riskThresholds">
            <span>{{ threshold.label }}</span>
            <strong>{{ threshold.threshold === 0 ? '< 4' : threshold.threshold === 4 ? '>= 4' : '>= ' + threshold.threshold }}</strong>
          </div>
        </div>
      </section>
    </ng-container>

    <ng-template #loadingTemplate>
      <app-loading-state></app-loading-state>
    </ng-template>

    <ng-template #aiUnavailable>
      <section class="panel full-width">
        <h3>AI Security Analysis</h3>
        <p>AI analysis is not available for this finding yet.</p>
      </section>
    </ng-template>
  `,
  styles: [
    `
      .page-header { margin-bottom: 1rem; }
      .eyebrow { text-transform: uppercase; letter-spacing: 0.08em; color: #93a3bd; font-size: 0.72rem; }
      h2 { margin: 0.25rem 0 0; }
      .header-meta { display:flex; flex-wrap:wrap; align-items:center; gap:0.75rem; margin-top:0.75rem; color:#cbd5e1; }
      .meta-id, .meta-status { color: #cbd5e1; }
      .meta-grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:1rem; margin-bottom:1rem; }
      .meta-card, .panel { background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(148, 163, 184, 0.18); border-radius:16px; padding:1rem; }
      .meta-card { display:flex; flex-direction:column; gap:0.35rem; }
      .meta-card span { color:#93a3bd; text-transform: uppercase; letter-spacing: 0.08em; font-size:0.72rem; }
      .content-grid { display:grid; grid-template-columns: 1fr 1fr; gap:1rem; margin-bottom:1rem; }
      .full-width { margin-bottom: 1rem; }
      h3 { margin-top:0; }
      dl { display:grid; gap:0.8rem; }
      dl > div { display:flex; justify-content:space-between; gap:1rem; padding-bottom:0.5rem; border-bottom:1px solid rgba(148,163,184,0.12); }
      dt { color:#93a3bd; }
      dd { margin:0; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
      .badge, .risk-pill, .score-badge { display:inline-flex; align-items:center; border-radius:999px; padding:0.35rem 0.7rem; font-size:0.72rem; font-weight:700; }
      .badge.critical { background: rgba(248,113,113,0.12); color:#fca5a5; }
      .badge.high { background: rgba(251,146,60,0.12); color:#fdba74; }
      .badge.medium { background: rgba(250,204,21,0.12); color:#fde68a; }
      .badge.low { background: rgba(96,165,250,0.12); color:#93c5fd; }
      .badge.info { background: rgba(203,213,225,0.12); color:#e2e8f0; }
      .risk-pill.critical { background: rgba(248,113,113,0.12); color:#fca5a5; }
      .risk-pill.high { background: rgba(251,146,60,0.12); color:#fdba74; }
      .risk-pill.medium { background: rgba(250,204,21,0.12); color:#fde68a; }
      .risk-pill.low { background: rgba(96,165,250,0.12); color:#93c5fd; }
      .risk-pill.info { background: rgba(203,213,225,0.12); color:#e2e8f0; }
      .score-badge { background: rgba(37,99,235,0.12); color:#bfdbfe; }
      .analysis-header { display:flex; justify-content:space-between; align-items:center; gap:1rem; }
      .ai-score-panel { display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:1rem; margin:1rem 0; }
      .score-block { background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(148,163,184,0.12); border-radius:12px; padding:0.9rem; display:flex; flex-direction:column; gap:0.4rem; }
      .score-block.emphasis { border-color: rgba(96,165,250,0.3); }
      .score-block span { color:#93a3bd; text-transform:uppercase; letter-spacing:0.06em; font-size:0.68rem; }
      .score-block strong { font-size:1.4rem; }
      .metric-grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:1rem; margin-top:1rem; }
      .metric-card { background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(148,163,184,0.12); border-radius:12px; padding:0.9rem; }
      .metric-label { color:#93a3bd; font-size:0.72rem; text-transform:uppercase; letter-spacing:0.08em; }
      .metric-value { margin:0.5rem 0; font-size:1.2rem; }
      .progress { height:8px; border-radius:999px; background: rgba(148,163,184,0.12); overflow:hidden; }
      .progress span { display:block; height:100%; background: linear-gradient(90deg, #60a5fa, #c084fc); border-radius:999px; }
      .subsection { margin-top:1.25rem; }
      .subsection h4 { margin:0 0 0.5rem; }
      .rich-text, .remediation { line-height:1.6; color: #e2e8f0; }
      .rich-text { white-space: pre-wrap; }
      .formula-note { margin-top:0.75rem; }
      .score-formula { display:grid; gap:0.5rem; }
      .formula-row, .threshold-row { display:flex; justify-content:space-between; gap:1rem; padding:0.6rem 0; border-bottom:1px solid rgba(148,163,184,0.12); }
      .thresholds { margin-top:0.75rem; }
      @media (max-width: 900px) { .content-grid { grid-template-columns:1fr; } }
    `,
  ],
})
export class FindingDetailsPageComponent implements OnInit {
  readonly aiWeights = AI_SCORING_WEIGHTS;
  readonly riskThresholds = AI_RISK_THRESHOLDS;
  finding$?: Observable<Finding>;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: DashboardApiService,
  ) {}

  ngOnInit(): void {
    this.finding$ = this.route.paramMap.pipe(
      switchMap((params) => this.api.finding(Number(params.get('id')))),
    );
  }

  stripAiAnalysisBlock(description?: string | null): string {
    if (!description) {
      return '';
    }

    return description
      .replace(/================ AI SECURITY ANALYSIS ================([\s\S]*?)======================================================/gi, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  formatDescription(value: string): string {
    return value
      .replace(/\n/g, '<br />')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  }

  formatRemediation(value?: string | null): string {
    if (!value) {
      return 'Remediation guidance is not available.';
    }
    return value.replace(/\n/g, '<br />');
  }

  attackScenarios(value?: string | null): string[] {
    if (!value) {
      return [];
    }

    return value
      .split(/\n\s*(?:\d+[\.)]\s*|[-*]\s*)/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  riskClass(value?: string | null): string {
    return (value || 'info').toLowerCase();
  }

  formatMetric(value: number | null | undefined): string {
    return typeof value === 'number' ? `${value.toFixed(2)} / 10` : 'N/A';
  }

  toPercent(value: number | null | undefined): number {
    if (typeof value !== 'number') {
      return 0;
    }
    return Math.min(100, Math.max(0, (value / 10) * 100));
  }
}
