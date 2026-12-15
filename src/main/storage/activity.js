const fs = require('node:fs');
const path = require('node:path');

function activityPath(profileDir) {
  return path.join(profileDir, 'activity.jsonl');
}

function appendActivity(profileDir, entry) {
  fs.mkdirSync(profileDir, { recursive: true });
  const row = {
    at: new Date().toISOString(),
    type: ['success', 'error', 'warning', 'info'].includes(entry.type) ? entry.type : 'info',
    message: String(entry.message || '').slice(0, 500)
  };
  fs.appendFileSync(activityPath(profileDir), JSON.stringify(row) + '\n', 'utf8');
}

function readActivity(profileDir, limit = 10) {
  const file = activityPath(profileDir);
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
  return lines.slice(-Math.max(1, Math.min(10, limit))).reverse().flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
}

module.exports = { appendActivity, readActivity };
