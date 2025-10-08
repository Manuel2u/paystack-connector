import winston from 'winston';
import { join } from 'path';
import winstonDaily from 'winston-daily-rotate-file';

const logDir: string = join(__dirname, '../../logs');

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss',
  }),
  winston.format.printf((info) => {
    const { timestamp, level, message, service, ...rest } = info;

    let log = `${timestamp} ${level} [${service}]:`;

    if (typeof message === 'object') {
      log += '\n' + JSON.stringify(message, null, 2);
    } else {
      log += ` ${message}`;
    }

    if (Object.keys(rest).length > 0) {
      log += '\n' + JSON.stringify(rest, null, 2);
    }

    return log;
  }),
);

const fileFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss',
  }),
  winston.format.printf((info) => {
    const { timestamp, level, message, service, ...rest } = info;

    let log = `${timestamp} ${level} [${service}]:`;

    if (typeof message === 'object') {
      log += '\n' + JSON.stringify(message, null, 2);
    } else {
      log += ` ${message}`;
    }

    if (Object.keys(rest).length > 0) {
      log += '\n' + JSON.stringify(rest, null, 2);
    }

    return log;
  }),
);

const logger = winston.createLogger({
  level: 'info',
  defaultMeta: { service: 'paystack-engine' },
  transports: [
    new winstonDaily({
      level: 'debug',
      datePattern: 'YYYY-MM-DD',
      dirname: logDir + '/debug',
      filename: `%DATE%.log`,
      maxFiles: 30,
      json: false,
      zippedArchive: true,
      format: fileFormat,
    }),

    new winstonDaily({
      level: 'error',
      datePattern: 'YYYY-MM-DD',
      dirname: logDir + '/error',
      filename: `%DATE%.log`,
      maxFiles: 30,
      handleExceptions: true,
      json: false,
      zippedArchive: true,
      format: fileFormat,
    }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: consoleFormat,
    }),
  );
}

const stream = {
  write: (message: string) => {
    logger.info(message.trim());
  },
};

export { logger, stream };
