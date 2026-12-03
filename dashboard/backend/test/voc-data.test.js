const test = require('node:test');
const assert = require('node:assert');
const { parseAiNote, buildAiIndex, computeKpis, aiAnalysisFromNote, hostFromFinding } = require('../voc-data');

const NOTE = [
  '[VOC-AI] Risk score 7.6/10 - HIGH - Priority P1 (Immediate (< 7 days))',
  '',
  'Method: rules-v2 (rules priority P1)',
  'Factors:',
  '- CVSS 7.5 x 0.4 (openvas_severity)',
  '',
  'Remediation (ollama:phi3:mini, 21.76 s):',
  '1. Set requirepass',
  '2. Bind 127.0.0.1',
  '',
  'VOC-AI-DATA: {"finding_id":273,"risk_score":7.6,"risk_level":"HIGH","priority":"P1","method":"rules-v2","host":"10.0.2.15","port":6379,"factors":{"cvss":7.5,"exploitability":9.0,"asset_criticality":5.0,"exposure":9.0},"llm_source":"ollama:phi3:mini","llm_seconds":21.76}',
].join('\n');

test('parses a [VOC-AI] note', () => {
  const ai = parseAiNote(NOTE);
  assert.strictEqual(ai.findingId, 273);
  assert.strictEqual(ai.riskScore, 7.6);
  assert.strictEqual(ai.priority, 'P1');
  assert.strictEqual(ai.host, '10.0.2.15');
  assert.match(ai.remediation, /requirepass/);
  assert.strictEqual(parseAiNote('ordinary note'), null);
});

test('keeps the newest AI note per finding', () => {
  const older = NOTE.replace('"risk_score":7.6', '"risk_score":6.0');
  const index = buildAiIndex([{ id: 5, entry: older }, { id: 9, entry: NOTE }, { id: 7, entry: 'hello' }]);
  assert.strictEqual(index.size, 1);
  assert.strictEqual(index.get(273).riskScore, 7.6);
  assert.strictEqual(index.get(273).noteId, 9);
});

test('host fallback from OpenVAS title', () => {
  assert.strictEqual(hostFromFinding({ title: 'TCP Timestamps_10.0.2.15_general/tcp' }), '10.0.2.15');
});

test('KPIs: top 10, per asset, MTTR, remediation rate, alert', () => {
  const now = new Date('2026-11-29T12:00:00Z');
  const findings = [
    { id: 273, title: 'Redis No Password', severity: 'High', active: true, date: '2026-11-10', created: '2026-11-10T00:00:00Z' },
    { id: 2, title: 'ICMP_10.0.2.15_x', severity: 'Low', active: true, date: '2026-11-28', created: '2026-11-28T00:00:00Z' },
    { id: 3, title: 'Old bug_10.0.2.20_x', severity: 'Medium', active: false, is_mitigated: true, date: '2026-11-01', mitigated: '2026-11-11T00:00:00Z' },
    { id: 4, title: 'dup', severity: 'Critical', active: true, duplicate: true, date: '2026-11-01' },
  ];
  const k = computeKpis(findings, buildAiIndex([{ id: 1, entry: NOTE }]), now);
  assert.strictEqual(k.openFindings, 2);
  assert.strictEqual(k.top10[0].id, 273);
  assert.strictEqual(k.top10[0].estimated, false);
  assert.strictEqual(k.top10[1].estimated, true);
  assert.strictEqual(k.scorePerAsset[0].asset, '10.0.2.15');
  assert.strictEqual(k.scorePerAsset[0].openFindings, 2);
  assert.strictEqual(k.mttrDays, 10);
  assert.strictEqual(k.remediationRate, 33.3);
  assert.strictEqual(k.alert.active, true);
  assert.strictEqual(k.alert.count, 1);
  assert.strictEqual(k.slaOverdue, 1); // P1 open 19 days > 7
  assert.strictEqual(k.aiCoveragePercent, 50);
});

test('backward-compatible AiAnalysis object', () => {
  const a = aiAnalysisFromNote(parseAiNote(NOTE), 273);
  assert.strictEqual(a.available, true);
  assert.strictEqual(a.aiRiskScore, 7.6);
  assert.strictEqual(a.exploitabilityScore, 9.0);
  assert.strictEqual(a.source, 'DefectDojo note [VOC-AI]');
});
