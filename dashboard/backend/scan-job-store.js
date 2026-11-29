const crypto = require('node:crypto');

const SCAN_STATUS = Object.freeze({
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  IMPORTING: 'IMPORTING',
  AI_ANALYSIS: 'AI_ANALYSIS',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
});

const jobs = new Map();
const MAX_CONCURRENT_JOBS = 2;

function isoNow() {
  return new Date().toISOString();
}

function createJob({ scan_type, scanner, target, target_ports }) {
  const normalizedScanner = String(scanner || scan_type || 'nmap').toLowerCase();
  const now = isoNow();
  const job = {
    job_id: crypto.randomUUID(),
    scan_type: normalizedScanner,
    scanner: normalizedScanner,
    target,
    target_ports: target_ports || null,
    status: SCAN_STATUS.PENDING,
    started_at: null,
    completed_at: null,
    error: null,
    finding_count: null,
    dojo_test_id: null,
    dojo_engagement_id: null,
    ai_analysis: null,
    created_at: now,
    createdAt: now,
    updated_at: now,
    updatedAt: now,
  };

  jobs.set(job.job_id, job);
  return job;
}

function getJob(jobId) {
  return jobs.get(jobId) || null;
}

function listJobs() {
  return [...jobs.values()].sort((left, right) => new Date(right.created_at) - new Date(left.created_at));
}

function updateJob(jobId, patch) {
  const current = jobs.get(jobId);
  if (!current) return null;

  const next = {
    ...current,
    ...patch,
    updated_at: isoNow(),
    updatedAt: isoNow(),
  };
  jobs.set(jobId, next);
  return next;
}

function setStatus(jobId, status, extra = {}) {
  const current = getJob(jobId);
  if (!current) return null;

  const patch = {
    status,
    ...(status === SCAN_STATUS.RUNNING && !current.started_at ? { started_at: isoNow() } : {}),
    ...(status === SCAN_STATUS.COMPLETED || status === SCAN_STATUS.FAILED || status === SCAN_STATUS.CANCELLED ? { completed_at: isoNow() } : {}),
    ...extra,
  };

  return updateJob(jobId, patch);
}

function activeJobs() {
  return listJobs().filter((job) => [SCAN_STATUS.PENDING, SCAN_STATUS.RUNNING, SCAN_STATUS.IMPORTING, SCAN_STATUS.AI_ANALYSIS].includes(job.status)).length;
}

module.exports = {
  SCAN_STATUS,
  MAX_CONCURRENT_JOBS,
  createJob,
  getJob,
  listJobs,
  updateJob,
  setStatus,
  activeJobs,
};
