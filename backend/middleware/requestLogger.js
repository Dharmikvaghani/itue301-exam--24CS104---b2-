// Global request logger middleware: logs [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
const requestLogger = (req, res, next) => {
  const startTime = Date.now();

  // Listen for 'finish' event so we capture the final HTTP status code
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${duration} ms]`);
  });

  next();
};

module.exports = requestLogger;
