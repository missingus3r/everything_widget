// Deja el último AI Usage de Claude en ~/.claude/rate-limits.json para otros programas
// (el LCD de uno-lab lo lee de ahí). Así la consulta a `claude /usage` se hace una sola vez:
// cada refresco del widget actualiza el archivo. Best-effort: si falla, el widget sigue igual.

const fs = require('fs');
const os = require('os');
const path = require('path');

const USAGE_FILE = path.join(os.homedir(), '.claude', 'rate-limits.json');

function saveClaudeUsage(claude, { file = USAGE_FILE, now = Date.now() } = {}) {
  if (!claude) return false;
  try {
    const temp = `${file}.tmp`;
    fs.writeFileSync(temp, JSON.stringify({ fetchedAt: new Date(now).toISOString(), source: 'system_dashboard_widget', claude }, null, 2));
    // Se escribe aparte y se renombra: quien lee nunca ve un JSON a medias.
    fs.renameSync(temp, file);
    return true;
  } catch {
    return false;
  }
}

module.exports = { saveClaudeUsage, USAGE_FILE };
