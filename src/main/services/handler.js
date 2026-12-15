async function handlerRequest(handlerUrl, apiKey, payload) {
  const endpoint = String(handlerUrl || '').trim();
  if (!/^https:\/\//i.test(endpoint)) throw new Error('Укажите HTTPS-адрес handler.php.');
  if (!apiKey) throw new Error('Не указан ключ PHP-обработчика.');

  const body = new URLSearchParams({
    dch_action: 'site_files_v1',
    payload: JSON.stringify(payload)
  });
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-API-Key': apiKey
    },
    body,
    signal: AbortSignal.timeout(20000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    throw new Error(data.message || `Обработчик вернул HTTP ${response.status}`);
  }
  return data;
}

async function checkHandler(handlerUrl, apiKey) {
  try {
    const data = await handlerRequest(handlerUrl, apiKey, { op: 'ping' });
    return {
      ok: true,
      message: 'PHP-обработчик доступен.',
      api: data.data?.fs?.api || data.fs?.api || 'Site Files API'
    };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

module.exports = { handlerRequest, checkHandler };
