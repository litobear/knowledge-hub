const { AppError } = require('../utils/errors');

function validateQueryRequest(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError('BAD_REQUEST', 'Request body must be a JSON object', 400);
  }

  const { provider, action, params } = body;

  if (!provider || typeof provider !== 'string') {
    throw new AppError('BAD_REQUEST', 'provider is required and must be string', 400);
  }

  if (!action || typeof action !== 'string') {
    throw new AppError('BAD_REQUEST', 'action is required and must be string', 400);
  }

  if (params && typeof params !== 'object') {
    throw new AppError('BAD_REQUEST', 'params must be an object when provided', 400);
  }

  return { provider, action, params: params || {} };
}

module.exports = { validateQueryRequest };
