const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function queueFile(profileDir) {
  return path.join(profileDir, 'sync-queue.json');
}

function loadQueue(profileDir) {
  const file = queueFile(profileDir);
  if (!fs.existsSync(file)) return { version: 1, jobs: [] };
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (data?.version === 1 && Array.isArray(data.jobs)) return data;
  } catch {}
  return { version: 1, jobs: [] };
}

function saveQueue(profileDir, queue) {
  fs.mkdirSync(profileDir, { recursive: true });
  const file = queueFile(profileDir);
  const temp = file + '.' + process.pid + '.tmp';
  const handle = fs.openSync(temp, 'w', 0o600);
  try {
    fs.writeFileSync(handle, JSON.stringify(queue, null, 2), 'utf8');
    fs.fsyncSync(handle);
  } finally {
    fs.closeSync(handle);
  }
  fs.renameSync(temp, file);
}

function createJob(profileDir, input) {
  const queue = loadQueue(profileDir);
  const job = {
    id: crypto.randomUUID(),
    repository: String(input.repository || ''),
    fromSha: input.fromSha || null,
    toSha: String(input.toSha || ''),
    status: 'queued',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    files: (input.files || []).map((file) => ({
      path: String(file.path),
      action: file.action === 'delete' ? 'delete' : 'write',
      sha256: file.sha256 || null,
      size: Number.isFinite(file.size) ? file.size : null,
      status: 'pending',
      attempts: 0,
      uploadId: null,
      offset: 0,
      error: null
    }))
  };
  queue.jobs.push(job);
  saveQueue(profileDir, queue);
  return job;
}

function updateFile(profileDir, jobId, filePath, patch) {
  const queue = loadQueue(profileDir);
  const job = queue.jobs.find((item) => item.id === jobId);
  if (!job) throw new Error('Задание синхронизации не найдено.');
  const file = job.files.find((item) => item.path === filePath);
  if (!file) throw new Error('Файл задания не найден.');
  Object.assign(file, patch, { updatedAt: new Date().toISOString() });
  job.updatedAt = new Date().toISOString();
  saveQueue(profileDir, queue);
  return file;
}

function updateJob(profileDir, jobId, patch) {
  const queue = loadQueue(profileDir);
  const job = queue.jobs.find((item) => item.id === jobId);
  if (!job) throw new Error('Задание синхронизации не найдено.');
  Object.assign(job, patch, { updatedAt: new Date().toISOString() });
  saveQueue(profileDir, queue);
  return job;
}

function getRecoverableJobs(profileDir) {
  return loadQueue(profileDir).jobs.filter((job) => !['completed', 'cancelled'].includes(job.status));
}

module.exports = { loadQueue, saveQueue, createJob, updateFile, updateJob, getRecoverableJobs };
