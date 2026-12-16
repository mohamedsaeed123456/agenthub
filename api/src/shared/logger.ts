import { pino, type LoggerOptions } from 'pino';

export function createLogger(level: LoggerOptions['level'] = 'info') {
  return pino({
    level,
    redact: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-csrf-token"]',
      'res.headers["set-cookie"]',
    ],
  });
}

export type Logger = ReturnType<typeof createLogger>;
