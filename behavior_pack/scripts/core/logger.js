const TAG = 'MOMONPXL';

function stringify(value) {
  if (value === undefined) return undefined;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function log(level, message, meta) {
  const suffix = meta === undefined ? '' : ` ${stringify(meta) ?? String(meta)}`;
  console.log(`[${TAG}] ${level} ${message}${suffix}`);
}

export const logInfo = (message, meta) => log('INFO', message, meta);
export const logWarn = (message, meta) => log('WARN', message, meta);
export const logError = (message, meta) => log('ERROR', message, meta);
