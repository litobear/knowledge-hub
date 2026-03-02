const { AppError } = require('../utils/errors');
const { yahooTopHeadlines } = require('../adapters/yahoo-news.adapter');
const { checkBeaconValidators } = require('../adapters/beaconchain.adapter');

function parseDefaultBeaconUrlsFromEnv() {
  const raw = process.env.BEACON_VALIDATOR_URLS || '';
  return raw
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

async function runQuery({ provider, action, params, timeoutMs, headless }) {
  if (provider === 'yahoo-news' && action === 'top_headlines') {
    return yahooTopHeadlines({
      limit: params.limit || 10,
      timeoutMs,
      headless
    });
  }

  if (provider === 'beaconcha.in' && action === 'validators_health') {
    const threshold = Number(params.threshold ?? process.env.CONSENSUS_INCOME_THRESHOLD ?? 0.0019);
    const urls = Array.isArray(params.urls) && params.urls.length > 0 ? params.urls : parseDefaultBeaconUrlsFromEnv();

    return checkBeaconValidators({
      urls,
      threshold,
      timeoutMs,
      headless
    });
  }

  throw new AppError('UNSUPPORTED_QUERY', `Unsupported provider/action: ${provider}/${action}`, 400);
}

module.exports = { runQuery };