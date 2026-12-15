const fs = require('node:fs');
const path = require('node:path');
const archiver = require('archiver');

const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'handlers', 'source');
const outputPath = path.join(root, 'handlers', 'cloud-agent-handlers.zip');
const required = ['handler.php', 'handler_security.php', 'updater.php'];
const missing = required.filter((name) => !fs.existsSync(path.join(sourceDir, name)));

if (missing.length) {
  console.warn('[handlers] ZIP not generated. Missing verified source files: ' + missing.join(', '));
  process.exit(0);
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
const output = fs.createWriteStream(outputPath);
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => {
  console.log(`[handlers] Created ${outputPath} (${archive.pointer()} bytes)`);
});
archive.on('warning', (error) => {
  if (error.code === 'ENOENT') console.warn(error);
  else throw error;
});
archive.on('error', (error) => { throw error; });
archive.pipe(output);
for (const name of required) archive.file(path.join(sourceDir, name), { name });
archive.finalize();
