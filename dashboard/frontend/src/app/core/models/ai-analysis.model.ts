export interface AiAnalysis {
  available: boolean;
  findingId?: number | null;
  aiRiskScore: number | null;
  finalRiskScore?: number | null;
  riskLevel: string | null;
  finalRiskLevel?: string | null;
  severityScore: number | null;
  exploitabilityScore: number | null;
  businessImpactScore: number | null;
  urgencyScore: number | null;
  riskSummary: string | null;
  attackScenarios?: string | null;
  remediation: string | null;
  priority?: string | null;
  formula: string;
  source?: string;
}

export const AI_SCORING_WEIGHTS = [
  { label: 'Severity', percent: 30, key: 'severityScore' },
  { label: 'Exploitability', percent: 30, key: 'exploitabilityScore' },
  { label: 'Business Impact', percent: 25, key: 'businessImpactScore' },
  { label: 'Urgency', percent: 15, key: 'urgencyScore' },
] as const;

export const AI_RISK_THRESHOLDS = [
  { threshold: 9, label: 'CRITICAL' },
  { threshold: 7, label: 'HIGH' },
  { threshold: 4, label: 'MEDIUM' },
  { threshold: 0, label: 'LOW' },
] as const;
