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
  method?: string | null;
  llmSource?: string | null;
  llmSeconds?: number | null;
  analysedAt?: string | null;
}

// VOC AI engine (rules-v2): score = CVSS x 0.40 + exploitability x 0.25 + asset criticality x 0.20 + exposure x 0.15
// The existing field names are kept for compatibility: severityScore = CVSS, businessImpactScore = asset criticality,
// urgencyScore = network exposure.
export const AI_SCORING_WEIGHTS = [
  { label: 'CVSS', percent: 40, key: 'severityScore' },
  { label: 'Exploitability', percent: 25, key: 'exploitabilityScore' },
  { label: 'Asset criticality', percent: 20, key: 'businessImpactScore' },
  { label: 'Network exposure', percent: 15, key: 'urgencyScore' },
] as const;

export const AI_RISK_THRESHOLDS = [
  { threshold: 9, label: 'CRITICAL' },
  { threshold: 7, label: 'HIGH' },
  { threshold: 4, label: 'MEDIUM' },
  { threshold: 0, label: 'LOW' },
] as const;
