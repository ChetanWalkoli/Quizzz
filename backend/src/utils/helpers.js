/**
 * Generate a formatted terminal-style timestamp
 */
function terminalTimestamp() {
  return new Date().toISOString().replace('T', ' ').split('.')[0];
}

/**
 * Log with terminal styling
 */
function terminalLog(prefix, message) {
  const timestamp = terminalTimestamp();
  console.log(`\x1b[90m[${timestamp}]\x1b[0m \x1b[32m[${prefix}]\x1b[0m ${message}`);
}

/**
 * Generate ASCII progress bar
 */
function asciiProgressBar(current, total, width = 20) {
  const percentage = Math.round((current / total) * 100);
  const filled = Math.round((current / total) * width);
  const empty = width - filled;
  return `[${'|'.repeat(filled)}${'.'.repeat(empty)}] ${percentage}%`;
}

module.exports = {
  terminalTimestamp,
  terminalLog,
  asciiProgressBar,
};
