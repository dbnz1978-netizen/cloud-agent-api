const fs = require('node:fs');
const path = require('node:path');
const { safeStorage } = require('electron');

function settingsPath(profileDir) {
  return path.join(profileDir, 'settings.json');
}

function loadSettings(profileDir) {
  const file = settingsPath(profileDir);
  if (!fs.existsSync(file)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveSettings(profileDir, settings) {
  fs.mkdirSync(profileDir, { recursive: true });
  const target = settingsPath(profileDir);
  const temp = target + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(settings, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(temp, target);
}

function protectSecret(value) {
  if (!value) return '';
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows secure storage is unavailable. Secrets were not saved.');
  }
  return 'dpapi:' + safeStorage.encryptString(String(value)).toString('base64');
}

function revealSecret(value) {
  if (!value) return '';
  if (!String(value).startsWith('dpapi:')) return '';
  if (!safeStorage.isEncryptionAvailable()) return '';
  return safeStorage.decryptString(Buffer.from(String(value).slice(6), 'base64'));
}

module.exports = { loadSettings, saveSettings, protectSecret, revealSecret };
