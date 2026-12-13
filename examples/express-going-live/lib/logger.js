const pino = require("pino");

// One logger for the whole app: JSON lines with a level, read by the hosting.
const logger = pino({ level: process.env.LOG_LEVEL || "info" });

module.exports = { logger };
