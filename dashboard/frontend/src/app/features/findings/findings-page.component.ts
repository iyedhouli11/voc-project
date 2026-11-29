import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, catchError, of } from 'rxjs';

import { DashboardOverview } from '../../core/models/dashboard-metrics.model';
import { Finding } from '../../core/models/finding.model';
import { DashboardApiService } from '../../core/services/dashboard-api.service';

interface FindingsListResponse {
  count: number;
  results: Finding[];
  next: string | null;
  previous: string | null;
}

@Component({
  selector: 'app-findings-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DatePipe],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Findings</p>
        <h2>Vulnerability inventory and AI-assisted risk prioritization.</h2>
      </div>
    </section>

    <div class="summary-grid" *ngIf="overview as summary; else placeholderSummary">
      <div class="summary-box">
        <span>Total findings</span>
        <strong>{{ summary.totalFindings }}</strong>
      </div>
      <div class="summary-box critical">
        <span>Critical</span>
        <strong>{{ summary.critical }}</strong>
      </div>
      <div class="summary-box high">
        <span>High</span>
        <strong>{{ summary.high }}</strong>
      </div>
      <div class="summary-box medium">
        <span>Medium</span>
        <strong>{{ summary.medium }}</strong>
      </div>
      <div class="summary-box low">
        <span>Low</span>
        <strong>{{ summary.low }}</strong>
      </div>
      <div class="summary-box info">
        <span>AI analyzed</span>
        <strong>{{ summary.aiAnalyzed }}</strong>
      </div>
    </div>

    <div class="toolbar" *ngIf="!loading && !errorMessage">
      <label class="search-field">
        <span>Search</span>
        <input [(ngModel)]="searchTerm" (ngModelChange)="onSearchChange()" type="text" placeholder="Title, CVE, CWE, IP, port, ID" />
      </label>

      <select [(ngModel)]="severityFilter" (ngModelChange)="applyFilters()">
        <option value="">Severity</option>
        <option value="Critical">Critical</option>
        <option value="High">High</option>
        <option value="Medium">Medium</option>
        <option value="Low">Low</option>
        <option value="Info">Info</option>
      </select>

      <select [(ngModel)]="riskFilter" (ngModelChange)="applyFilters()">
        <option value="">AI Risk</option>
        <option value="CRITICAL">CRITICAL</option>
        <option value="HIGH">HIGH</option>
        <option value="MEDIUM">MEDIUM</option>
        <option value="LOW">LOW</option>
      </select>

      <select [(ngModel)]="statusFilter" (ngModelChange)="applyFilters()">
        <option value="">Status</option>
        <option value="Active">Active</option>
        <option value="Inactive">Inactive</option>
        <option value="Verified">Verified</option>
      </select>

      <select [(ngModel)]="verifiedFilter" (ngModelChange)="applyFilters()">
        <option value="">Verified</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>

      <select [(ngModel)]="activeFilter" (ngModelChange)="applyFilters()">
        <option value="">Active</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>

      <button type="button" class="action-button" (click)="applyFilters()">Apply</button>
      <button type="button" class="secondary-button" (click)="clearFilters()">Clear filters</button>
    </div>

    <div class="panel" *ngIf="loading; else resultsTemplate">
      <div class="loading-box">Loading vulnerabilities...</div>
    </div>

    <ng-template #resultsTemplate>
      <div class="error-box" *ngIf="errorMessage; else tableTemplate">
        <p>{{ errorMessage }}</p>
        <button type="button" class="action-button" (click)="refresh()">Retry</button>
      </div>

      <ng-template #tableTemplate>
        <div class="table-wrapper" *ngIf="filteredResults.length; else emptyState">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Finding</th>
                <th>Asset</th>
                <th>Port</th>
                <th>Severity</th>
                <th>AI Score</th>
                <th>AI Level</th>
                <th>Status</th>
                <th>Verified</th>
                <th>Last Updated</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let finding of filteredResults; trackBy: trackByFindingId" [routerLink]="['/findings', finding.id]" class="clickable-row" tabindex="0" (keydown.enter)="openFinding(finding.id)" (keydown.space)="openFinding(finding.id)">
                <td class="mono">#{{ finding.id }}</td>
                <td class="title-cell">
                  <div class="title-text">{{ finding.title }}</div>
                  <small *ngIf="finding.cve || finding.cwe">{{ finding.cve || 'CWE-' + finding.cwe }}</small>
                </td>
                <td>{{ finding.asset?.hostname || finding.asset?.host || finding.product || 'N/A' }}</td>
                <td class="mono">{{ finding.asset?.port ?? 'N/A' }}</td>
                <td><span class="badge" [ngClass]="(finding.severity || 'Info').toLowerCase()">{{ finding.severity || 'Info' }}</span></td>
                <td class="mono">{{ formatAiScore(finding.aiAnalysis?.aiRiskScore) }}</td>
                <td><span class="risk-pill" [ngClass]="riskClass(finding.aiAnalysis?.riskLevel)">{{ finding.aiAnalysis?.riskLevel || 'N/A' }}</span></td>
                <td>{{ finding.display_status || finding.status || 'Active' }}</td>
                <td>{{ finding.verified ? 'Yes' : 'No' }}</td>
                <td>{{ (finding.last_updated || finding.created || '') | date:'mediumDate' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-template>
    </ng-template>

    <div class="pagination" *ngIf="!loading && !errorMessage && pageData">
      <button type="button" [disabled]="currentPage === 1" (click)="previousPage()">Previous</button>
      <span>Page {{ currentPage }} of {{ totalPages }}</span>
      <button type="button" [disabled]="currentPage >= totalPages" (click)="nextPage()">Next</button>
      <label>
        <span>Page size</span>
        <select [(ngModel)]="pageSize" (ngModelChange)="changePageSize($event)">
          <option [ngValue]="10">10</option>
          <option [ngValue]="20">20</option>
          <option [ngValue]="50">50</option>
        </select>
      </label>
    </div>

    <ng-template #emptyState>
      <div class="empty-state">No vulnerabilities found.</div>
    </ng-template>

    <ng-template #placeholderSummary>
      <div class="summary-grid compact">
        <div class="summary-box"><span>Total findings</span><strong>0</strong></div>
      </div>
    </ng-template>
  `,
  styles: [
    `
      .page-header { margin-bottom: 1rem; }
      .eyebrow { text-transform: uppercase; letter-spacing: 0.08em; color: #93a3bd; font-size: 0.72rem; }
      h2 { margin: 0.2rem 0 0; }

      .summary-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.75rem; margin-bottom: 1rem;
      }
      .summary-box {
        background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 14px; padding: 0.8rem 0.9rem; display:flex; flex-direction:column; gap:0.3rem;
      }
      .summary-box span { color:#93a3bd; font-size:0.72rem; text-transform: uppercase; letter-spacing: 0.08em; }
      .summary-box strong { font-size:1.35rem; }
      .summary-box.critical { border-color: rgba(248, 113, 113, 0.25); }
      .summary-box.high { border-color: rgba(251, 146, 60, 0.25); }
      .summary-box.medium { border-color: rgba(250, 204, 21, 0.25); }
      .summary-box.low { border-color: rgba(96, 165, 250, 0.25); }
      .summary-box.info { border-color: rgba(203, 213, 225, 0.25); }

      .toolbar {
        display:flex; flex-wrap:wrap; gap:0.75rem; align-items:flex-end; margin-bottom:1rem; padding:0.9rem; border:1px solid rgba(148,163,184,0.18); border-radius:14px; background: rgba(15,23,42,0.66);
      }
      .search-field { display:flex; flex-direction:column; gap:0.35rem; min-width: 260px; flex:1 1 240px; }
      .search-field span { font-size:0.72rem; color:#93a3bd; text-transform: uppercase; letter-spacing:0.08em; }
      input, select, button {
        background: rgba(15, 23, 42, 0.85); color: #e2e8f0; border: 1px solid rgba(148,163,184,0.2); border-radius: 10px; padding: 0.7rem 0.8rem; font: inherit;
      }
      input::placeholder { color:#94a3b8; }
      button { cursor:pointer; }
      .action-button { background: rgba(37, 99, 235, 0.18); border-color: rgba(96,165,250,0.25); }
      .secondary-button { background: rgba(15, 23, 42, 0.7); }

      .panel, .table-wrapper { background: rgba(15, 23, 42, 0.72); border:1px solid rgba(148,163,184,0.18); border-radius:16px; }
      .loading-box, .empty-state, .error-box { padding:1rem; color:#cbd5e1; }
      .error-box { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
      .table-wrapper { overflow:auto; }
      table { width:100%; border-collapse:collapse; min-width: 1200px; }
      th, td { padding:0.8rem 0.9rem; border-bottom:1px solid rgba(148,163,184,0.12); text-align:left; }
      th { color:#93a3bd; background: rgba(2,6,23,0.5); text-transform: uppercase; letter-spacing:0.08em; font-size:0.7rem; }
      tbody tr.clickable-row { cursor:pointer; transition: background 0.15s ease; }
      tbody tr.clickable-row:hover { background: rgba(30,41,59,0.8); }
      tbody tr.clickable-row:focus-visible { outline:1px solid #60a5fa; }
      .title-cell { max-width: 320px; }
      .title-text { font-weight:600; }
      small { color:#93a3bd; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
      .badge, .risk-pill { display:inline-flex; align-items:center; border-radius:999px; padding:0.3rem 0.6rem; font-size:0.72rem; font-weight:700; }
      .badge.critical, .risk-pill.critical { background: rgba(248, 113, 113, 0.12); color:#fca5a5; }
      .badge.high, .risk-pill.high { background: rgba(251, 146, 60, 0.12); color:#fdba74; }
      .badge.medium, .risk-pill.medium { background: rgba(250, 204, 21, 0.12); color:#fde68a; }
      .badge.low, .risk-pill.low { background: rgba(96, 165, 250, 0.12); color:#93c5fd; }
      .badge.info, .risk-pill.info { background: rgba(203, 213, 225, 0.12); color:#e2e8f0; }
      .pagination { display:flex; align-items:center; justify-content:flex-end; gap:0.75rem; margin-top:1rem; color:#cbd5e1; }
      .pagination button { padding: 0.55rem 0.8rem; }
      .pagination button:disabled { opacity:0.45; cursor:not-allowed; }
      .pagination label { display: inline-flex; align-items:center; gap:0.4rem; }
      @media (max-width: 900px) { .toolbar { flex-direction:column; align-items: stretch; } .search-field { min-width:0; } }
    `,
  ],
  providers: [],
})
export class FindingsPageComponent implements OnInit {
  loading = true;
  errorMessage = '';
  overview: DashboardOverview | null = null;
  pageData: FindingsListResponse | null = null;

  currentPage = 1;
  pageSize = 20;
  searchTerm = '';
  severityFilter = '';
  riskFilter = '';
  statusFilter = '';
  verifiedFilter = '';
  activeFilter = '';
  assetFilter = '';
  portFilter = '';
  sourceFilter = '';

  constructor(
    private readonly api: DashboardApiService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loadOverview();
    this.loadPage();
  }

  get totalPages(): number {
    if (!this.pageData) return 1;
    return Math.max(1, Math.ceil((this.pageData.count || 0) / this.pageSize));
  }

  get filteredResults(): Finding[] {
    const source = this.pageData?.results || [];
    const term = this.searchTerm.trim().toLowerCase();

    return source.filter((finding) => {
      const combinedText = [
        finding.title,
        finding.cve,
        finding.cwe,
        finding.asset?.host,
        finding.asset?.hostname,
        String(finding.asset?.port ?? ''),
        String(finding.id),
        finding.source,
        finding.scanner,
      ].filter(Boolean).join(' ').toLowerCase();

      if (term && !combinedText.includes(term)) {
        return false;
      }
      if (this.severityFilter && finding.severity !== this.severityFilter) {
        return false;
      }
      if (this.riskFilter && (finding.aiAnalysis?.riskLevel || '').toUpperCase() !== this.riskFilter) {
        return false;
      }
      if (this.statusFilter && (finding.display_status || finding.status || '').toLowerCase() !== this.statusFilter.toLowerCase()) {
        return false;
      }
      if (this.verifiedFilter && String(Boolean(finding.verified)) !== this.verifiedFilter) {
        return false;
      }
      if (this.activeFilter && String(Boolean(finding.active)) !== this.activeFilter) {
        return false;
      }
      if (this.assetFilter) {
        const assetText = [finding.asset?.host, finding.asset?.hostname, finding.product].filter(Boolean).join(' ').toLowerCase();
        if (!assetText.includes(this.assetFilter.toLowerCase())) {
          return false;
        }
      }
      if (this.portFilter) {
        const portText = String(finding.asset?.port ?? '').toLowerCase();
        if (!portText.includes(this.portFilter.toLowerCase())) {
          return false;
        }
      }
      if (this.sourceFilter) {
        const sourceText = [finding.scanner, finding.source].filter(Boolean).join(' ').toLowerCase();
        if (!sourceText.includes(this.sourceFilter.toLowerCase())) {
          return false;
        }
      }
      return true;
    });
  }

  private loadOverview(): void {
    this.api.overview().pipe(
      catchError(() => of(null)),
    ).subscribe((overview) => {
      this.overview = overview;
    });
  }

  loadPage(): void {
    this.loading = true;
    this.errorMessage = '';

    const offset = (this.currentPage - 1) * this.pageSize;
    const filters = {
      search: this.searchTerm || undefined,
      severity: this.severityFilter || undefined,
      status: this.statusFilter || undefined,
      verified: this.verifiedFilter || undefined,
      ordering: '-last_updated',
    };

    this.api.findings(this.pageSize, offset, filters).pipe(
      catchError(() => {
        this.errorMessage = 'DefectDojo is currently unavailable.';
        this.loading = false;
        return of({ count: 0, results: [], next: null, previous: null });
      }),
    ).subscribe((response) => {
      this.pageData = response;
      this.loading = false;
    });
  }

  refresh(): void {
    this.loadOverview();
    this.loadPage();
  }

  onSearchChange(): void {
    this.currentPage = 1;
    this.loadPage();
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadPage();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.severityFilter = '';
    this.riskFilter = '';
    this.statusFilter = '';
    this.verifiedFilter = '';
    this.activeFilter = '';
    this.assetFilter = '';
    this.portFilter = '';
    this.sourceFilter = '';
    this.currentPage = 1;
    this.loadPage();
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage -= 1;
      this.loadPage();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage += 1;
      this.loadPage();
    }
  }

  changePageSize(value: number): void {
    this.pageSize = value;
    this.currentPage = 1;
    this.loadPage();
  }

  openFinding(id: number): void {
    this.router.navigate(['/findings', id]);
  }

  trackByFindingId(index: number, finding: Finding): number {
    return finding.id;
  }

  formatAiScore(score: number | null | undefined): string {
    return typeof score === 'number' ? score.toFixed(2) : 'N/A';
  }

  riskClass(value: string | null | undefined): string {
    return (value || 'info').toLowerCase();
  }
}
