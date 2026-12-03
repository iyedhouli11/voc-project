export interface RiskDistributionItem {
  label: string;
  value: number;
}

export interface KpiTopItem {
  id: number;
  title: string;
  severity: string;
  asset: string;
  port: number | string | null;
  riskScore: number;
  riskLevel: string | null;
  priority: string | null;
  estimated: boolean;
  ageDays: number;
}

export interface KpiAsset {
  asset: string;
  openFindings: number;
  maxScore: number;
  avgScore: number | null;
  riskLevel: string | null;
  p1: number;
  p2: number;
}

export interface DashboardKpis {
  generatedAt: string;
  openFindings: number;
  mitigatedFindings: number;
  aiAnalysedOpen: number;
  aiActionableOpen: number;
  aiCoveragePercent: number | null;
  overallRiskScore: number | null;
  maxRiskScore: number | null;
  priorityCounts: Record<string, number>;
  top10: KpiTopItem[];
  scorePerAsset: KpiAsset[];
  mttrDays: number | null;
  mttrBySeverity: Record<string, number | null>;
  remediationRate: number | null;
  slaOverdue: number;
  slaDays: Record<string, number | null>;
  alert: {
    active: boolean;
    level: string;
    count: number;
    newLast24h: number;
    message: string;
    findings: Array<{ id: number; title: string; riskScore: number }>;
  };
}

export interface DashboardOverview {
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
  lastSynchronized: string;
  riskDistribution: RiskDistributionItem[];
  totalFindingsAllStatuses?: number;
  overallRiskScore?: number | null;
  aiScores?: number[];
  topRisks?: KpiTopItem[];
  kpis?: DashboardKpis;
  recentFindings: Array<{
    id: number;
    title: string;
    severity: string;
    status: string;
    created: string;
    asset?: string | null;
    port?: number | string | null;
    aiAnalysis: {
      available: boolean;
      riskLevel: string | null;
      aiRiskScore: number | null;
      exploitabilityScore?: number | null;
      businessImpactScore?: number | null;
      urgencyScore?: number | null;
    };
  }>;
}
