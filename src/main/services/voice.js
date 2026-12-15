const { spawn } = require('node:child_process');

function speakWindows(message) {
  if (process.platform !== 'win32') return Promise.resolve({ ok: false, message: 'Голосовые уведомления доступны в Windows.' });
  const text = String(message || '').slice(0, 500);
  if (!text) return Promise.resolve({ ok: false, message: 'Пустое голосовое сообщение.' });

  const textBase64 = Buffer.from(text, 'utf8').toString('base64');
  const ps = [
    "Add-Type -AssemblyName System.Speech;",
    "$bytes=[Convert]::FromBase64String('" + textBase64 + "');",
    "$message=[Text.Encoding]::UTF8.GetString($bytes);",
    "$speaker=New-Object System.Speech.Synthesis.SpeechSynthesizer;",
    "$ru=$speaker.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'ru*' } | Select-Object -First 1;",
    "if ($ru) { $speaker.SelectVoice($ru.VoiceInfo.Name) };",
    "$speaker.Speak($message);",
    "$speaker.Dispose();"
  ].join(' ');
  const encoded = Buffer.from(ps, 'utf16le').toString('base64');

  return new Promise((resolve) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
      windowsHide: true,
      stdio: 'ignore'
    });
    child.once('error', (error) => resolve({ ok: false, message: error.message }));
    child.once('close', (code) => resolve(code === 0
      ? { ok: true }
      : { ok: false, message: 'Windows не смог выполнить синтез речи.' }));
  });
}

module.exports = { speakWindows };
