const express = require('express');
const healthRoute = require('./routes/health');
const queryRoute = require('./routes/query');
const { AppError } = require('./utils/errors');
const logger = require('./utils/logger');

const app = express();
const port = Number(process.env.PORT || 3400);

app.use(express.json({ limit: '1mb' }));

app.use('/health', healthRoute);
app.use('/v1/query', queryRoute);

app.use((req, _res, next) => {
  next(new AppError('NOT_FOUND', `Route not found: ${req.method} ${req.path}`, 404));
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';

  logger.error('request_failed', {
    code,
    status,
    message: err.message
  });

  res.status(status).json({
    success: false,
    code,
    error: err.message || 'Unexpected error',
    details: err.details,
    meta: {
      timestamp: new Date().toISOString()
    }
  });
});

app.listen(port, '0.0.0.0', () => {
  logger.info('service_started', { port });
});
