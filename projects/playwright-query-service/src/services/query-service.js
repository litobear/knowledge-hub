const { AppError } = require('../utils/errors');
const { yahooTopHeadlines } = require('../adapters/yahoo-news.adapter');

async function runQuery({ provider, action, params, timeoutMs, headless }) {
  if (provider === 'yahoo-news' && action === 'top_headlines') {
    return yahooTopHeadlines({
      limit: params.limit || 10,
      timeoutMs,
      headless
    });
  }

  throw new AppError('UNSUPPORTED_QUERY', `Unsupported provider/action: ${provider}/${action}`, 400);
}

module.exports = { runQuery };
