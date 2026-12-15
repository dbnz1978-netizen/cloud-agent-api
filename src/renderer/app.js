const $ = (id) => document.getElementById(id);
let currentSettings = {};
let activityUnsubscribe;

function setState(id, state, text) {
  const node = $(id);
  node.className = 'state ' + (state === 'ok' ? 'ok' : state === 'bad' ? 'bad' : 'neutral');
  node.textContent = text;
}

function renderActivity(rows) {
  const list = $('activity-list');
  const safeRows = Array.isArray(rows) ? rows.slice(0, 10) : [];
  if (!safeRows.length) {
    list.innerHTML = '<p class="empty">Ожидание событий…</p>';
    return;
  }
  list.replaceChildren(...safeRows.map((row) => {
    const line = document.createElement('div');
    line.className = 'activity-row';
    const time = document.createElement('span');
    time.className = 'activity-time';
    time.textContent = new Date(row.at).toLocaleTimeString('ru-RU');
    const message = document.createElement('span');
    message.className = 'activity-message';
    message.textContent = row.message || '';
    const type = document.createElement('span');
    type.className = 'activity-type ' + (row.type || 'info');
    type.textContent = row.type === 'success' ? 'Готово' : row.type === 'error' ? 'Ошибка' : row.type === 'warning' ? 'Внимание' : 'Событие';
    line.append(time, message, type);
    return line;
  }));
}

function updateOverall() {
  const githubOk = $('github-status').classList.contains('ok');
  const mode = document.querySelector('input[name="mode"]:checked')?.value || currentSettings.mode || 'hosting';
  const destinationOk = mode === 'local'
    ? $('folder-status').classList.contains('ok')
    : $('host-status').classList.contains('ok');
  const allOk = githubOk && destinationOk;
  $('overall-dot').className = 'dot ' + (allOk ? 'ok' : 'neutral');
  $('overall-status').textContent = allOk ? 'Подключено' : 'Требуется настройка';
  $('overall-detail').textContent = allOk ? 'Готово к синхронизации' : 'Проверьте настройки и подключения';
}

function applySettings(settings) {
  currentSettings = settings || {};
  $('repository').value = settings.repository || '';
  $('handler-url').value = settings.handlerUrl || '';
  $('local-folder').value = settings.localFolder || '';
  $('voice-enabled').checked = settings.voiceEnabled !== false;
  document.querySelector(`input[name="mode"][value="${settings.mode || 'hosting'}"]`).checked = true;
  $('hosting-fields').classList.toggle('hidden', settings.mode === 'local');
  $('local-fields').classList.toggle('hidden', settings.mode !== 'local');
  setState('github-status', 'neutral', settings.githubTokenSaved ? 'Требует проверки' : 'Не настроен');
  setState('host-status', 'neutral', settings.handlerKeySaved ? 'Требует проверки' : 'Не настроен');
  setState('folder-status', settings.localFolder ? 'neutral' : 'neutral', settings.localFolder ? 'Требует проверки' : 'Не выбрана');
  updateOverall();
}

async function saveSettings() {
  const input = {
    repository: $('repository').value,
    githubToken: $('github-token').value,
    handlerUrl: $('handler-url').value,
    handlerKey: $('handler-key').value,
    localFolder: $('local-folder').value,
    mode: document.querySelector('input[name="mode"]:checked').value,
    voiceEnabled: $('voice-enabled').checked
  };
  try {
    const saved = await window.cloudAgent.saveSettings(input);
    applySettings(saved);
    $('github-token').value = '';
    $('handler-key').value = '';
    $('save-message').textContent = 'Настройки сохранены.';
  } catch (error) {
    $('save-message').textContent = error.message;
  }
}

$('minimize').addEventListener('click', () => window.cloudAgent.minimize());
$('close').addEventListener('click', () => window.cloudAgent.close());
$('open-settings').addEventListener('click', () => $('settings-panel').classList.remove('hidden'));
$('close-settings').addEventListener('click', () => $('settings-panel').classList.add('hidden'));
$('save-settings').addEventListener('click', saveSettings);
$('choose-folder').addEventListener('click', async () => {
  const folder = await window.cloudAgent.chooseFolder();
  if (folder) {
    $('local-folder').value = folder;
    setState('folder-status', 'ok', 'Выбрана');
  }
});
document.querySelectorAll('input[name="mode"]').forEach((radio) => radio.addEventListener('change', () => {
  const local = radio.value === 'local' && radio.checked;
  $('hosting-fields').classList.toggle('hidden', local);
  $('local-fields').classList.toggle('hidden', !local);
  updateOverall();
}));

$('check-github').addEventListener('click', async () => {
  setState('github-status', 'neutral', 'Проверка…');
  const result = await window.cloudAgent.checkGitHub();
  setState('github-status', result.ok ? 'ok' : 'bad', result.ok ? 'Подключён' : result.message);
  $('last-check').textContent = 'Последняя проверка: ' + new Date().toLocaleTimeString('ru-RU');
  updateOverall();
  if (result.ok) $('sync-status').textContent = 'GitHub доступен · ' + result.defaultBranch;
});

$('check-host').addEventListener('click', async () => {
  if (document.querySelector('input[name="mode"]:checked').value === 'local') {
    setState('host-status', 'neutral', 'Не используется');
    updateOverall();
    return;
  }
  setState('host-status', 'neutral', 'Проверка…');
  const result = await window.cloudAgent.checkHandler();
  setState('host-status', result.ok ? 'ok' : 'bad', result.ok ? 'Доступен' : result.message);
  $('last-check').textContent = 'Последняя проверка: ' + new Date().toLocaleTimeString('ru-RU');
  updateOverall();
});

$('check-local').addEventListener('click', async () => {
  setState('folder-status', 'neutral', 'Проверка…');
  const result = await window.cloudAgent.checkLocalFolder();
  setState('folder-status', result.ok ? 'ok' : 'bad', result.ok ? 'Доступна' : result.message);
  $('last-check').textContent = 'Последняя проверка: ' + new Date().toLocaleTimeString('ru-RU');
  updateOverall();
});

$('download-handlers').addEventListener('click', async () => {
  const result = await window.cloudAgent.downloadHandlers();
  if (!result.ok && !result.canceled) {
    $('sync-status').textContent = result.message;
    renderActivity([{ at: new Date().toISOString(), type: 'warning', message: result.message }]);
  }
});

$('test-voice').addEventListener('click', async () => {
  const result = await window.cloudAgent.testVoice();
  $('save-message').textContent = result.ok ? 'Голос работает.' : result.message;
});

$('open-guide').addEventListener('click', () => $('guide-panel').classList.remove('hidden'));
$('close-guide').addEventListener('click', () => $('guide-panel').classList.add('hidden'));

(async () => {
  const state = await window.cloudAgent.getState();
  applySettings(state.settings);
  renderActivity(state.activity);
  activityUnsubscribe = window.cloudAgent.onActivity(renderActivity);
})();
