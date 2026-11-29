export interface RiskDistributionItem {
  label: string;
  value: number;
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
