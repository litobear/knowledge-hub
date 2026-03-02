function log(level, message, extra = {}) {
  const row = {
    ts: new Date().toISOString(),
    level,
    message,
    ...extra
  };
  console.log(JSON.stringify(row));
}

module.exports = {
  info: (msg, extra) => log('info', msg, extra),
  warn: (msg, extra) => log('warn', msg, extra),
  error: (msg, extra) => log('error', msg, extra)
};
