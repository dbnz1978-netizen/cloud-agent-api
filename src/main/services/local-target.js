const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function checkLocalFolder(folder) {
  const target = String(folder || '').trim();
  if (!target) return { ok: false, message: 'Выберите локальную папку.' };
  try {
    const resolved = path.resolve(target);
    const stat = fs.statSync(resolved);
    if (!stat.isDirectory()) return { ok: false, message: 'Выбранный путь не является папкой.' };
    fs.accessSync(resolved, fs.constants.R_OK | fs.constants.W_OK);
    const probe = path.join(resolved, `.cloud-agent-check-${process.pid}-${crypto.randomBytes(5).toString('hex')}`);
    fs.writeFileSync(probe, 'ok', { flag: 'wx' });
    fs.unlinkSync(probe);
    return { ok: true, message: 'Папка доступна для чтения и записи.', path: resolved };
  } catch (error) {
    return { ok: false, message: error.code === 'ENOENT' ? 'Папка не найдена.' : error.message };
  }
}

module.exports = { checkLocalFolder };
