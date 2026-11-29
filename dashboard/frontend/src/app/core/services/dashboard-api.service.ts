import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AssetSummary, EndpointAsset } from '../models/asset.model';
import { DashboardOverview } from '../models/dashboard-metrics.model';
import { Finding } from '../models/finding.model';
import { ScanRun } from '../models/scan.model';
import { SystemHealth } from '../models/system-health.model';

export interface DashboardReport {
  generated_at: string;
  summary: {
    totalFindings: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
    aiAnalyzed: number;
    totalProducts: number;
    totalTests: number;
    activeEndpoints: number;
  };
  severityDistribution: Array<{ label: string; value: number; percent: number }>;
  affectedAssets: Array<{ label: string; value: number }>;
  criticalHighFindings: Array<{ id: number; title: string; severity: string; asset: string; port: string | number; created: string }>;
  aiRiskSummary: { analyzed: number; available: boolean; averageRiskScore: number | null };
  source: { products: number; tests: number; endpoints: number };
}

@Injectable({ providedIn: 'root' })
export class DashboardApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  overview(): Observable<DashboardOverview> {
    return this.http.get<DashboardOverview>(`${this.baseUrl}/dashboard/overview`);
  }

  findings(
    limit = 20,
    offset = 0,
    filters?: {
      search?: string;
      severity?: string;
      status?: string;
      verified?: string;
      ordering?: string;
    },
  ): Observable<{ count: number; results: Finding[]; next: string | null; previous: string | null; items?: Finding[] }> {
    let params = new HttpParams().set('limit', limit).set('offset', offset);

    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.severity) params = params.set('severity', filters.severity);
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.verified) params = params.set('verified', filters.verified);
    if (filters?.ordering) params = params.set('ordering', filters.ordering);

    return this.http.get<{ count: number; results: Finding[]; next: string | null; previous: string | null; items?: Finding[] }>(`${this.baseUrl}/findings`, { params });
  }

  finding(id: number): Observable<Finding> {
    return this.http.get<Finding>(`${this.baseUrl}/findings/${id}`);
  }

  findingAiAnalysis(id: number): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.baseUrl}/findings/${id}/ai-analysis`);
  }

  assets(): Observable<{ products: AssetSummary[]; endpoints: EndpointAsset[] }> {
    return this.http.get<{ products: AssetSummary[]; endpoints: EndpointAsset[] }>(`${this.baseUrl}/assets`);
  }

  scans(): Observable<{ count: number; results: ScanRun[] }> {
    return this.http.get<{ count: number; results: ScanRun[] }>(`${this.baseUrl}/scans`);
  }

  scan(id: string | number): Observable<ScanRun> {
    return this.http.get<ScanRun>(`${this.baseUrl}/scans/${id}`);
  }

  reports(): Observable<DashboardReport> {
    return this.http.get<DashboardReport>(`${this.baseUrl}/reports`);
  }

  createScan(payload: { scanner?: 'nmap' | 'openvas'; scan_type?: 'nmap' | 'openvas'; target: string; ports?: string }): Observable<ScanRun> {
    const body = {
      ...payload,
      scanner: payload.scanner || payload.scan_type || 'nmap',
    };
    return this.http.post<ScanRun>(`${this.baseUrl}/scans`, body);
  }

  cancelScan(jobId: string): Observable<{ job_id: string; status: string; message: string }> {
    return this.http.post<{ job_id: string; status: string; message: string }>(`${this.baseUrl}/scans/${jobId}/cancel`, {});
  }

  systemHealth(): Observable<SystemHealth> {
    return this.http.get<SystemHealth>(`${this.baseUrl}/system-health`);
  }
}
